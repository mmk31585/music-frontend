import { ref } from 'vue'

import { useUserAuthStore } from '@/stores/user-auth'

const WS_URL = import.meta.env.VITE_WS_URL || undefined

type MessageHandler = (data: any) => void

// Derive WebSocket origin from VITE_API_BASE_URL when VITE_WS_URL is not set,
// so the WS endpoint matches the API domain (not the frontend domain) on
// production deployments where frontend and API live on different origins.
function wsOrigin(): string {
  const apiBase = import.meta.env.VITE_API_BASE_URL || ''
  const m = apiBase.match(/^https?:\/\/[^/]+/)
  if (m) return m[0]
  const proto = location.protocol === 'https:' ? 'wss' : 'ws'
  return `${proto}://${location.host}`
}

let socket: null | WebSocket = null
let reconnectTimer: null | ReturnType<typeof setTimeout> = null
let pingTimer: null | ReturnType<typeof setInterval> = null
let messageQueue: { payload?: any; type: string }[] = []
let intentionalClose = false
let reconnectAttempts = 0
const maxReconnectAttempts = 20

const handlers = new Map<string, Set<MessageHandler>>()
const globalHandlers = new Set<MessageHandler>()
const subscriptions = new Set<string>()

const isConnected = ref(false)
let unsubscribeTokenWatch: (() => void) | null = null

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

  try {
    const base = WS_URL || `${wsOrigin()}/api/v1/ws`
    socket = new WebSocket(`${base}?token=${encodeURIComponent(token)}`)
  } catch {
    scheduleReconnect()
    return
  }

  socket.onopen = () => {
    isConnected.value = true
    reconnectAttempts = 0
    resubscribeAll()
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

function getToken(): null | string {
  const auth = useUserAuthStore()
  return auth.token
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
    console.log(`[WS] Replaying ${eventBuffer.length} buffered events`)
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
  if (reconnectTimer || reconnectAttempts >= maxReconnectAttempts) return
  reconnectAttempts++
  const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000)
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    connectInner()
  }, delay)
}

function startPing() {
  stopPing()
  pingTimer = setInterval(() => {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'ping' }))
    }
  }, 25000)
}

function stopPing() {
  if (pingTimer) {
    clearInterval(pingTimer)
    pingTimer = null
  }
}

export const wsClient = {
  clearEventBuffer() {
    eventBuffer.length = 0
  },

  connect() {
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
    socket?.close()
    socket = null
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

  reconnect() {
    this.disconnect()
    this.connect()
  },

  send(type: string, payload?: any) {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ payload, type }))
    } else {
      messageQueue.push({ payload, type })
    }
  },

  setupTokenWatch() {
    if (unsubscribeTokenWatch) return
    const auth = useUserAuthStore()
    let prev = auth.token
    unsubscribeTokenWatch = auth.$subscribe(() => {
      if (auth.token && auth.token !== prev) {
        prev = auth.token
        if (intentionalClose) return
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
