import { ref } from 'vue'

import { useAuthApi } from '@/services/api/auth'
import { useUserAuthStore } from '@/stores/user-auth'

const WS_URL = import.meta.env.VITE_WS_URL || undefined

type MessageHandler = (data: any) => void

// Vercel serverless deployments do not support persistent WebSocket upgrades.
// When VITE_WS_URL is not explicitly configured for a dedicated WS server,
// fall back cleanly to REST polling without spamming console errors.
function isServerlessWsHost(wsUrl: string): boolean {
  if (WS_URL) return false
  try {
    const parsed = new URL(wsUrl)
    return parsed.hostname.endsWith('.vercel.app')
  } catch {
    return false
  }
}

// Derive WebSocket origin from VITE_API_BASE_URL when VITE_WS_URL is not set,
// so the WS endpoint matches the API domain (not the frontend domain) on
// production deployments where frontend and API live on different origins.
function wsOrigin(): string {
  const apiBase = import.meta.env.VITE_API_BASE_URL || ''
  const m = apiBase.match(/^(https?):\/\/([^/]+)/)
  if (m) {
    const wsProto = m[1] === 'https' ? 'wss' : 'ws'
    return `${wsProto}://${m[2]}`
  }
  const proto = location.protocol === 'https:' ? 'wss' : 'ws'
  return `${proto}://${location.host}`
}

let socket: null | WebSocket = null
let reconnectTimer: null | ReturnType<typeof setTimeout> = null
let pingTimer: null | ReturnType<typeof setInterval> = null
let pollTimer: null | ReturnType<typeof setInterval> = null
let messageQueue: { payload?: any; type: string }[] = []
let intentionalClose = false
let reconnectAttempts = 0
let hasEverOpened = false
const maxReconnectAttempts = 20
const maxNeverOpenedAttempts = 2
// Base reconnect delay with jitter: 1s * 2^attempts, clamped to 30s, plus jitter.
const baseReconnectDelay = 1000
const maxReconnectDelay = 30000
const HEARTBEAT_INTERVAL = 20000
const POLL_INTERVAL = 1500 // 1.5s REST polling fallback for Vercel serverless

const handlers = new Map<string, Set<MessageHandler>>()
const globalHandlers = new Set<MessageHandler>()
const pollHandlers = new Set<() => void>()
const subscriptions = new Set<string>()

const isConnected = ref(false)
const isPolling = ref(false)
let unsubscribeTokenWatch: (() => void) | null = null
let currentTicket: null | string = null
let heartbeatDeviceId: null | string = null

function usesRealtimeEndpoint(): boolean {
  if (!WS_URL) return true
  return WS_URL.includes('/realtime/ws')
}

// ── Event replay buffer ──
const MAX_BUFFER_SIZE = 50
const eventBuffer: { payload?: unknown; type: string }[] = []

function connectInner() {
  if (
    socket &&
    (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
  ) {
    return
  }

  intentionalClose = false
  const token = getToken()
  if (!token) return

  // Resolve WS URL: if VITE_WS_URL is set use it directly (it already
  // includes the full path, e.g. ws://host/api/v1/ws). Otherwise derive
  // from API base URL and append /realtime/ws for ticket-based endpoint
  // (matches backend route registered under /realtime group).
  const base = WS_URL || `${wsOrigin()}/api/v1/realtime/ws`
  if (isServerlessWsHost(base)) {
    isConnected.value = false
    startPolling()
    return
  }

  const wsUrl = WS_URL
    ? `${WS_URL}?ticket=${encodeURIComponent(currentTicket ?? '')}`
    : `${base}?ticket=${encodeURIComponent(currentTicket ?? '')}`

  try {
    socket = new WebSocket(wsUrl)
  } catch {
    scheduleReconnect()
    startPolling()
    return
  }

  socket.onopen = () => {
    hasEverOpened = true
    isConnected.value = true
    isPolling.value = false
    stopPolling()
    reconnectAttempts = 0
    resubscribeAll()
    sendHeartbeat()
    flushQueue()
    // Replay buffered events so recently-registered handlers catch up
    replayBuffer()
    startPing()
  }

  socket.onmessage = (event) => {
    try {
      const raw = JSON.parse(event.data)
      // Validate message structure: must be an object with a string `type`
      if (!raw || typeof raw !== 'object' || typeof raw.type !== 'string') {
        if (import.meta.env.DEV) {
          console.warn('[WS] Ignoring malformed message:', raw)
        }
        return
      }
      const msg = raw as { payload?: unknown; type: string }
      // Buffer for replay on reconnect
      pushToBuffer(msg)
      const typeHandlers = handlers.get(msg.type)
      if (typeHandlers) {
        typeHandlers.forEach((h) => h(msg))
      }
      globalHandlers.forEach((h) => h(msg))
    } catch {
      if (import.meta.env.DEV) {
        console.warn('[WS] Failed to parse message:', event.data)
      }
    }
  }

  socket.onclose = () => {
    isConnected.value = false
    stopPing()
    if (!intentionalClose) {
      scheduleReconnect()
      startPolling()
    }
  }

  socket.onerror = () => {
    socket?.close()
  }
}

function flushQueue() {
  if (messageQueue.length === 0) return
  const batch = messageQueue.splice(0)
  batch.forEach((m) => rawSend(m.type, m.payload))
}

async function getFreshTicket(): Promise<null | string> {
  try {
    const authApi = useAuthApi()
    // Backend /realtime/ws strictly validates tickets stored under realtime:ticket:*
    // issued by POST /realtime/ticket (bound to userID|sessionID).
    const resp = usesRealtimeEndpoint()
      ? await authApi.getRealtimeTicket()
      : await authApi.getWsTicket()
    return resp.ticket ?? null
  } catch {
    return null
  }
}

function getToken(): null | string {
  const auth = useUserAuthStore()
  return auth.token
}

function jitteredDelay(attempt: number): number {
  const exp = Math.min(baseReconnectDelay * Math.pow(2, attempt), maxReconnectDelay)
  // Jitter: random 0-50% of the delay to prevent thundering herd
  return exp + Math.floor(Math.random() * (exp * 0.5))
}

function pushToBuffer(msg: { payload?: unknown; type: string }) {
  eventBuffer.push(msg)
  if (eventBuffer.length > MAX_BUFFER_SIZE) {
    eventBuffer.splice(0, eventBuffer.length - MAX_BUFFER_SIZE)
  }
}

function rawSend(type: string, payload?: any) {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ payload, type }))
  }
}

function replayBuffer() {
  if (eventBuffer.length === 0) return
  if (import.meta.env.DEV) {
    if (import.meta.env.DEV) {
      console.log(`[WS] Replaying ${eventBuffer.length} buffered events`)
    }
  }
  for (const msg of eventBuffer) {
    const typeHandlers = handlers.get(msg.type)
    if (typeHandlers) {
      typeHandlers.forEach((h) => h(msg))
    }
    globalHandlers.forEach((h) => h(msg))
  }
}

function resubscribeAll() {
  if (subscriptions.size === 0) return
  const batch = Array.from(subscriptions)
  subscriptions.clear()
  batch.forEach((ch) => {
    subscriptions.add(ch)
    rawSend('subscribe', ch)
  })
}

function scheduleReconnect() {
  const cap = hasEverOpened ? maxReconnectAttempts : maxNeverOpenedAttempts
  if (reconnectTimer || reconnectAttempts >= cap) return
  reconnectAttempts++
  const delay = jitteredDelay(reconnectAttempts)
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    // Fetch a fresh ticket before reconnecting (tickets are single-use)
    getFreshTicket().then((ticket) => {
      if (ticket) {
        currentTicket = ticket
        connectInner()
      } else {
        // No ticket available — stop trying
        reconnectAttempts = maxReconnectAttempts
        startPolling()
      }
    })
  }, delay)
}

function sendHeartbeat() {
  if (socket?.readyState !== WebSocket.OPEN) return
  if (heartbeatDeviceId) {
    socket.send(JSON.stringify({ payload: { deviceId: heartbeatDeviceId }, type: 'heartbeat' }))
  } else {
    socket.send(JSON.stringify({ type: 'ping' }))
  }
}

function startPing() {
  stopPing()
  pingTimer = setInterval(() => {
    sendHeartbeat()
  }, HEARTBEAT_INTERVAL)
}

function startPolling() {
  if (pollTimer || isConnected.value) return
  isPolling.value = true
  const runTick = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
    if (pollHandlers.size > 0) {
      pollHandlers.forEach((fn) => {
        try {
          fn()
        } catch {
          // Ignore individual poll listener errors
        }
      })
      return
    }
    const authApi = useAuthApi()
    authApi.listDevices().catch(() => {
      // Silently fail — polling is best-effort
    })
  }
  runTick()
  pollTimer = setInterval(runTick, POLL_INTERVAL)
}

function stopPing() {
  if (pingTimer) {
    clearInterval(pingTimer)
    pingTimer = null
  }
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  isPolling.value = false
}

export const wsClient = {
  clearEventBuffer() {
    eventBuffer.length = 0
  },

  async connect() {
    if (
      socket &&
      (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
    ) {
      return
    }
    const token = getToken()
    if (!token) return
    const base = WS_URL || `${wsOrigin()}/api/v1/realtime/ws`
    if (isServerlessWsHost(base)) {
      isConnected.value = false
      startPolling()
      this.setupTokenWatch()
      return
    }
    // Obtain a fresh single-use ticket before connecting
    const ticket = await getFreshTicket()
    if (!ticket) {
      if (import.meta.env.DEV) {
        console.warn('[WS] No ticket available — cannot connect')
      }
      startPolling()
      this.setupTokenWatch()
      return
    }
    currentTicket = ticket
    connectInner()
    this.setupTokenWatch()
  },

  get connected() {
    return isConnected.value
  },

  connectedRef: isConnected,

  disconnect() {
    intentionalClose = true
    stopPing()
    stopPolling()
    eventBuffer.length = 0
    if (reconnectTimer) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
    if (unsubscribeTokenWatch) {
      unsubscribeTokenWatch()
      unsubscribeTokenWatch = null
    }
    messageQueue = []
    subscriptions.clear()
    handlers.clear()
    globalHandlers.clear()
    pollHandlers.clear()
    socket?.close()
    socket = null
    currentTicket = null
    heartbeatDeviceId = null
    isConnected.value = false
  },

  getEventBuffer() {
    return eventBuffer
  },

  on(type: string, handler: MessageHandler) {
    if (!handlers.has(type)) {
      handlers.set(type, new Set())
    }
    handlers.get(type)!.add(handler)
    return () => {
      handlers.get(type)?.delete(handler)
    }
  },

  onAny(handler: MessageHandler) {
    globalHandlers.add(handler)
    return () => {
      globalHandlers.delete(handler)
    }
  },

  onPoll(handler: () => void) {
    pollHandlers.add(handler)
    return () => {
      pollHandlers.delete(handler)
    }
  },

  get polling() {
    return isPolling.value
  },

  pollingRef: isPolling,

  async reconnect() {
    this.disconnect()
    await this.connect()
  },

  send(type: string, payload?: any) {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ payload, type }))
    } else {
      messageQueue.push({ payload, type })
    }
  },

  setHeartbeatDeviceId(deviceId: null | string) {
    heartbeatDeviceId = deviceId
    if (deviceId && socket?.readyState === WebSocket.OPEN) {
      sendHeartbeat()
    }
  },

  setupTokenWatch() {
    if (unsubscribeTokenWatch) return
    const auth = useUserAuthStore()
    let prev = auth.token
    unsubscribeTokenWatch = auth.$subscribe(() => {
      if (!auth.token && auth.token !== prev) {
        // Token cleared (logout) — disconnect
        prev = auth.token
        this.disconnect()
      } else if (auth.token && auth.token !== prev) {
        // Token changed (refresh) — reconnect with new ticket
        prev = auth.token
        this.reconnect()
      }
    })
  },

  subscribe(channel: string) {
    subscriptions.add(channel)
    this.send('subscribe', channel)
  },

  unsubscribe(channel: string) {
    subscriptions.delete(channel)
    this.send('unsubscribe', channel)
  },
}
