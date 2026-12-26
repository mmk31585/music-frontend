import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

import type { DeviceRegisterRequest } from '@/services/api/auth/types'

import { useRequest } from '@/composables/useRequest'
import { useAuthApi } from '@/services/api/auth'
import { wsClient } from '@/services/socket'

import { useUserAuthStore } from './user-auth'

const CHANNEL_NAME = 'muse-device-channel'

let channel: BroadcastChannel | null = null

export interface PlaybackSnapshot {
  activeDeviceId?: null | string
  artist?: null | string
  coverUrl?: null | string
  durationMs?: number
  isPlaying: boolean
  positionMs: number
  queueTrackIds?: string[]
  repeatMode?: string
  shuffle?: boolean
  shuffleMode?: 'catalog' | 'off' | 'queue' | 'similar'
  title?: null | string
  trackId: null | string
  updatedAt?: number
  version?: number
}

export type RemotePlaybackCommand =
  | 'NEXT'
  | 'PAUSE'
  | 'PLAY'
  | 'PREVIOUS'
  | 'RESUME'
  | 'SEEK'
  | 'SET_REPEAT'
  | 'SET_SHUFFLE'
  | 'SET_VOLUME'

interface DeviceState {
  deviceId: string
  deviceName: null | string
  deviceType: string
  id: string
  isCurrent: boolean
  lastSeenAt: null | string
  online: boolean
}

interface TransferState {
  error: null | string
  inProgress: boolean
  targetDeviceId: null | string
  transferId: null | string
  version: number
}

function getChannel(): BroadcastChannel {
  if (!channel && typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL_NAME)
  }
  return channel!
}

export const useDeviceStore = defineStore('device', () => {
  const auth = useUserAuthStore()
  const devices = ref<DeviceState[]>([])
  const currentDeviceId = ref<null | string>(null)
  const isLeader = ref(false)
  const leadershipToken = ref<null | string>(null)
  const wsConnected = ref(false)
  const wsPolling = ref(false)
  const transfer = ref<TransferState>({
    error: null,
    inProgress: false,
    targetDeviceId: null,
    transferId: null,
    version: 0,
  })
  const remoteActiveDevice = ref<DeviceState | null>(null)
  const remotePlaybackState = ref<null | PlaybackSnapshot>(null)
  const leadershipTimer = ref<null | ReturnType<typeof setInterval>>(null)
  let transferAckTimer: null | ReturnType<typeof setTimeout> = null
  let pendingTransferResolve: (() => void) | null = null
  let pendingTransferReject: ((err: Error) => void) | null = null
  const wsUnsubs: Array<() => void> = []
  let remoteCommandHandler: ((cmd: { command: RemotePlaybackCommand; payload?: Record<string, unknown> }) => void) | null = null
  let transferRequestHandler: ((req: { snapshot?: PlaybackSnapshot; sourceDeviceId?: string; transferId?: string }) => void) | null = null
  let transferCompletedHandler: ((info: { targetDeviceId: string }) => void) | null = null

  const isAuthenticated = computed(() => auth.isAuthenticated)
  const otherDevices = computed(() =>
    devices.value.filter((d) => !d.isCurrent && d.online),
  )
  const hasOtherDevices = computed(() => otherDevices.value.length > 0)

  // ── Leader election via BroadcastChannel ──────────────────────────

  function broadcast(type: string, payload?: Record<string, unknown>) {
    if (typeof BroadcastChannel === 'undefined') return
    const ch = getChannel()
    ch.postMessage({ payload, timestamp: Date.now(), type })
  }

  function handleRemoteEvent(event: MessageEvent) {
    const { payload, type } = event.data ?? {}

    switch (type) {
      case 'auth.logout':
        cleanup()
        break
      case 'device.leadership-claim': {
        // Another tab claims leadership. If our token is older, yield.
        const { token } = payload ?? {}
        if (token && leadershipToken.value && token < leadershipToken.value) {
          yieldLeadership()
        }
        break
      }
      case 'device.leadership-release': {
        // Leadership released — we can claim if we want
        if (!isLeader.value && auth.isAuthenticated) {
          claimLeadership()
        }
        break
      }
      case 'device.remote-active': {
        const { device } = payload ?? {}
        if (device) {
          remoteActiveDevice.value = device
        }
        break
      }
      case 'device.transfer-completed': {
        const { deviceId } = payload ?? {}
        if (deviceId) {
          currentDeviceId.value = deviceId
          transfer.value.inProgress = false
          transfer.value.targetDeviceId = null
        }
        break
      }
      case 'device.transfer-initiated': {
        // Remote tab initiated a transfer — update local state
        const { targetDeviceId, version } = payload ?? {}
        if (targetDeviceId && version !== undefined) {
          transfer.value.targetDeviceId = targetDeviceId
          transfer.value.version = version
          transfer.value.inProgress = true
        }
        break
      }
    }
  }

  let channelBound = false

  function initLeadershipChannel() {
    if (typeof BroadcastChannel === 'undefined') {
      isLeader.value = true // No broadcast support — act as leader
      return
    }

    const ch = getChannel()
    if (!channelBound) {
      ch.addEventListener('message', handleRemoteEvent)
      channelBound = true
    }

    // Periodically re-assert leadership claim
    if (leadershipTimer.value) {
      clearInterval(leadershipTimer.value)
    }
    leadershipTimer.value = setInterval(() => {
      if (isLeader.value && leadershipToken.value) {
        broadcast('device.leadership-claim', { token: leadershipToken.value })
      }
    }, 5000)

    // Initial claim if authenticated
    if (auth.isAuthenticated) {
      claimLeadership()
    }
  }

  function claimLeadership() {
    if (isLeader.value) return
    const token = crypto.randomUUID()
    leadershipToken.value = token
    isLeader.value = true
    broadcast('device.leadership-claim', { token })
  }

  function yieldLeadership() {
    if (!isLeader.value) return
    isLeader.value = false
    leadershipToken.value = null
    broadcast('device.leadership-release')
  }

  function releaseLeadership() {
    yieldLeadership()
    if (leadershipTimer.value) {
      clearInterval(leadershipTimer.value)
      leadershipTimer.value = null
    }
  }

  // ── Device management ─────────────────────────────────────────────

  function detectCurrentDeviceMeta(): {
    deviceId: string
    deviceName: string
    deviceType: DeviceRegisterRequest['deviceType']
  } {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''
    const isTauri =
      typeof window !== 'undefined' &&
      Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__)
    const isCapacitor =
      typeof window !== 'undefined' &&
      Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.())

    const isTablet = /iPad|Tablet/i.test(ua)
    const isMobile = /Android|iPhone|iPod/i.test(ua)
    const deviceType: DeviceRegisterRequest['deviceType'] = isTauri
      ? 'desktop'
      : isTablet
        ? 'tablet'
        : isMobile
          ? 'phone'
          : 'desktop'

    let deviceName = 'مرورگر'
    if (isTauri) {
      const os = /Windows/i.test(ua)
        ? 'Windows'
        : /Mac/i.test(ua)
          ? 'macOS'
          : 'Linux'
      deviceName = `MUSE Desktop (${os})`
    } else if (isCapacitor) {
      deviceName = /iPhone|iPad|iPod/i.test(ua) ? 'MUSE iOS' : 'MUSE Android'
    } else {
      const browser = /Edg/i.test(ua)
        ? 'Edge'
        : /Chrome/i.test(ua)
          ? 'Chrome'
          : /Firefox/i.test(ua)
            ? 'Firefox'
            : /Safari/i.test(ua)
              ? 'Safari'
              : 'مرورگر'
      const typeLabel =
        deviceType === 'tablet' ? 'تبلت' : deviceType === 'phone' ? 'موبایل' : 'دسکتاپ'
      deviceName = `${browser} (${typeLabel})`
    }

    const deviceId =
      auth.deviceId ||
      currentDeviceId.value ||
      `muse-${Math.random().toString(36).slice(2, 10)}`

    return { deviceId, deviceName, deviceType }
  }

  let registerInFlight: null | Promise<void> = null

  async function ensureRegistered(): Promise<void> {
    if (!auth.isAuthenticated) return
    if (registerInFlight) return registerInFlight
    registerInFlight = (async () => {
      try {
        const meta = detectCurrentDeviceMeta()
        await registerDevice(meta.deviceId, meta.deviceName, meta.deviceType)
      } finally {
        registerInFlight = null
      }
    })()
    return registerInFlight
  }

  async function registerDevice(
    deviceId: string,
    deviceName: string,
    deviceType: DeviceRegisterRequest['deviceType'] = 'web',
  ): Promise<void> {
    if (!auth.isAuthenticated) return
    try {
      await useAuthApi().registerDevice({ deviceId, deviceName, deviceType })
      currentDeviceId.value = deviceId
      await fetchDevices()
    } catch {
      // Device may already exist — try fetching anyway
      await fetchDevices()
    }
  }

  async function fetchDevices(): Promise<void> {
    if (!auth.isAuthenticated) return
    try {
      const list = await useAuthApi().listDevices()
      const safeList = Array.isArray(list) ? list : []
      const localId = auth.deviceId || currentDeviceId.value
      devices.value = safeList.map((d) => ({
        deviceId: d.deviceId,
        deviceName: d.deviceName ?? null,
        deviceType: d.deviceType,
        id: d.id,
        isCurrent: Boolean(d.isCurrent || (localId && d.deviceId === localId)),
        lastSeenAt: d.lastSeenAt ?? null,
        online: d.online,
      }))
      // Update current device from server
      const current = devices.value.find((d) => d.isCurrent)
      if (current) {
        currentDeviceId.value = current.deviceId
      }
      // Detect remote active device
      const active = devices.value.find((d) => d.online && !d.isCurrent)
      if (active) {
        remoteActiveDevice.value = active
      } else {
        remoteActiveDevice.value = null
      }
    } catch {
      devices.value = []
    }
  }

  async function revokeDevice(deviceId: string): Promise<void> {
    try {
      await useAuthApi().revokeDevice(deviceId)
      await fetchDevices()
    } catch {
      throw new Error('Failed to revoke device')
    }
  }

  async function revokeAllDevices(): Promise<void> {
    try {
      await useAuthApi().revokeAllDevices()
      await fetchDevices()
    } catch {
      throw new Error('Failed to revoke devices')
    }
  }

  // ── Playback transfer & remote control ────────────────────────────

  function clearTransferTimer() {
    if (transferAckTimer) {
      clearTimeout(transferAckTimer)
      transferAckTimer = null
    }
  }

  function registerRemoteCommandHandler(
    handler: ((cmd: { command: RemotePlaybackCommand; payload?: Record<string, unknown> }) => void) | null,
  ) {
    remoteCommandHandler = handler
  }

  function registerTransferRequestHandler(
    handler: ((req: { snapshot?: PlaybackSnapshot; sourceDeviceId?: string; transferId?: string }) => void) | null,
  ) {
    transferRequestHandler = handler
  }

  function registerTransferCompletedHandler(
    handler: ((info: { targetDeviceId: string }) => void) | null,
  ) {
    transferCompletedHandler = handler
  }

  function settlePendingTransfer(error?: Error) {
    clearTransferTimer()
    const resolve = pendingTransferResolve
    const reject = pendingTransferReject
    pendingTransferResolve = null
    pendingTransferReject = null
    if (error) {
      reject?.(error)
    } else {
      resolve?.()
    }
  }

  function sendRemoteCommand(
    command: RemotePlaybackCommand,
    payload?: Record<string, unknown>,
    targetDeviceId?: string,
  ): void {
    if (!auth.isAuthenticated) return
    const target = targetDeviceId ?? remoteActiveDevice.value?.deviceId ?? null
    if (wsConnected.value) {
      wsClient.send('playback.command', {
        command,
        commandId: crypto.randomUUID(),
        sourceDeviceId: currentDeviceId.value,
        targetDeviceId: target,
        timestamp: Date.now(),
        ...(payload ?? {}),
      })
      return
    }
    if (!target) return
    void useRequest('/devices/commands', {
      data: {
        command,
        payload: payload ?? {},
        sourceDeviceId: currentDeviceId.value,
        targetDeviceId: target,
      },
      method: 'POST',
    }).catch(() => {})
  }

  function broadcastPlaybackState(snapshot: PlaybackSnapshot): void {
    if (!auth.isAuthenticated) return
    const body = {
      ...snapshot,
      activeDeviceId: currentDeviceId.value,
      updatedAt: Date.now(),
    }
    if (wsConnected.value) {
      wsClient.send('playback.state', body)
      return
    }
    void useRequest('/devices/state', {
      data: body,
      method: 'POST',
    }).catch(() => {})
  }

  function sendTransferAck(ok: boolean, transferId?: string, error?: string): void {
    if (!auth.isAuthenticated) return
    wsClient.send('device.transfer_ack', {
      activeDeviceId: ok ? currentDeviceId.value : null,
      error: error ?? null,
      ok,
      transferId: transferId ?? null,
    })
  }

  async function transferPlayback(
    targetDeviceId: string,
    snapshot?: PlaybackSnapshot,
  ): Promise<void> {
    if (transfer.value.inProgress) return
    if (!currentDeviceId.value) {
      const err = new Error('شناسه دستگاه فعلی ثبت نشده است')
      transfer.value.error = err.message
      throw err
    }

    if (!wsConnected.value) {
      const err = new Error(
        'اتصال زنده (WebSocket) برقرار نیست. برای انتقال پخش هر دو دستگاه باید آنلاین و متصل باشند.',
      )
      transfer.value.error = err.message
      throw err
    }

    const transferId = crypto.randomUUID()
    transfer.value.inProgress = true
    transfer.value.targetDeviceId = targetDeviceId
    transfer.value.transferId = transferId
    transfer.value.version = Date.now()
    transfer.value.error = null

    broadcast('device.transfer-initiated', {
      targetDeviceId,
      version: transfer.value.version,
    })

    return new Promise<void>((resolve, reject) => {
      pendingTransferResolve = resolve
      pendingTransferReject = reject

      clearTransferTimer()
      transferAckTimer = setTimeout(() => {
        if (transfer.value.inProgress && transfer.value.transferId === transferId) {
          const message = 'پاسخی از دستگاه مقصد دریافت نشد'
          transfer.value.inProgress = false
          transfer.value.targetDeviceId = null
          transfer.value.transferId = null
          transfer.value.error = message
          settlePendingTransfer(new Error(message))
        }
      }, 6000)

      try {
        wsClient.send('device.transfer', {
          snapshot: snapshot ?? null,
          sourceDeviceId: currentDeviceId.value,
          targetDeviceId,
          timestamp: Date.now(),
          transferId,
          version: transfer.value.version,
        })
      } catch (err: any) {
        const message = err?.message || 'خطای انتقال پخش به دستگاه هدف'
        transfer.value.inProgress = false
        transfer.value.targetDeviceId = null
        transfer.value.transferId = null
        transfer.value.error = message
        settlePendingTransfer(err instanceof Error ? err : new Error(message))
      }
    })
  }

  function bindWsListeners() {
    if (wsUnsubs.length > 0) return

    const on = (event: string, fn: (msg: any) => void) => {
      const unsub = wsClient.on(event, fn)
      if (typeof unsub === 'function') wsUnsubs.push(unsub)
    }

    on('device.connected', () => {
      if (auth.isAuthenticated) void fetchDevices()
    })

    on('device.disconnected', () => {
      if (auth.isAuthenticated) void fetchDevices()
    })

    on('playback.state', (msg: any) => {
      const payload = msg?.payload as PlaybackSnapshot | undefined
      if (!payload) return
      if (payload.activeDeviceId && payload.activeDeviceId === currentDeviceId.value) return
      remotePlaybackState.value = payload
      if (payload.activeDeviceId) {
        const dev = devices.value.find((d) => d.deviceId === payload.activeDeviceId)
        if (dev) remoteActiveDevice.value = dev
      }
    })

    on('playback.command', (msg: any) => {
      const payload = msg?.payload as Record<string, unknown> & {
        command?: RemotePlaybackCommand
        targetDeviceId?: null | string
      }
      if (!payload?.command) return
      if (payload.targetDeviceId && currentDeviceId.value && payload.targetDeviceId !== currentDeviceId.value) {
        return
      }
      remoteCommandHandler?.({ command: payload.command, payload })
    })

    on('device.transfer', (msg: any) => {
      const payload = msg?.payload as {
        snapshot?: PlaybackSnapshot
        sourceDeviceId?: string
        targetDeviceId?: string
        transferId?: string
      }
      if (!payload?.targetDeviceId) return
      if (currentDeviceId.value && payload.targetDeviceId !== currentDeviceId.value) return
      transferRequestHandler?.(payload)
    })

    on('library.like_updated', (msg: any) => {
      const payload = msg?.payload as { liked?: boolean; trackId?: string } | undefined
      if (!payload?.trackId || typeof payload.liked !== 'boolean') return
      const trackId = String(payload.trackId)
      const liked = payload.liked
      void import('@/composables/player/useTrackLike').then(({ syncLikedTrackState }) => {
        syncLikedTrackState(trackId, liked)
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('library-updated', { detail: { liked, trackId } }))
        }
      })
    })

    on('device.transfer_ack', (msg: any) => {
      const payload = msg?.payload as {
        activeDeviceId?: null | string
        error?: null | string
        ok?: boolean
        transferId?: null | string
      }
      if (!payload) return
      clearTransferTimer()
      transfer.value.inProgress = false
      transfer.value.targetDeviceId = null
      transfer.value.transferId = null
      if (payload.ok && payload.activeDeviceId) {
        transfer.value.error = null
        broadcast('device.transfer-completed', { deviceId: payload.activeDeviceId })
        const nextActive = devices.value.find((d) => d.deviceId === payload.activeDeviceId)
        if (nextActive) remoteActiveDevice.value = nextActive
        transferCompletedHandler?.({ targetDeviceId: payload.activeDeviceId })
        settlePendingTransfer()
      } else {
        const message =
          payload.error === 'NO_ONLINE_TARGET_DEVICE'
            ? 'دستگاه مقصد در حال حاضر به سرور زنده متصل نیست. برنامه MUSE را روی دستگاه مقصد باز کنید.'
            : payload.error || 'انتقال پخش ناموفق بود'
        transfer.value.error = message
        settlePendingTransfer(new Error(message))
      }
    })
  }

  // ── WS connection state ───────────────────────────────────────────

  function updateWsState(connected: boolean, polling: boolean) {
    wsConnected.value = connected
    wsPolling.value = polling
  }

  // ── Cleanup ───────────────────────────────────────────────────────

  function cleanup() {
    settlePendingTransfer(new Error('اتصال بسته شد'))
    if (channel && channelBound) {
      channel.removeEventListener('message', handleRemoteEvent)
      channelBound = false
    }
    if (leadershipTimer.value) {
      clearInterval(leadershipTimer.value)
      leadershipTimer.value = null
    }
    while (wsUnsubs.length > 0) {
      const unsub = wsUnsubs.pop()
      unsub?.()
    }
    releaseLeadership()
    devices.value = []
    currentDeviceId.value = null
    remoteActiveDevice.value = null
    remotePlaybackState.value = null
    transfer.value = {
      error: null,
      inProgress: false,
      targetDeviceId: null,
      transferId: null,
      version: 0,
    }
    wsConnected.value = false
    wsPolling.value = false
  }

  // ── WS connection state sync ──────────────────────────────────────

  watch(
    () => wsClient.connected,
    (connected) => {
      wsConnected.value = connected ?? false
    },
    { immediate: true },
  )

  watch(
    () => wsClient.polling,
    (polling) => {
      wsPolling.value = polling ?? false
    },
    { immediate: true },
  )

  initLeadershipChannel()
  bindWsListeners()

  function broadcastLikeUpdated(trackId: string, liked: boolean) {
    if (!wsConnected.value) return
    wsClient.send('library.like_updated', {
      liked,
      sourceDeviceId: currentDeviceId.value,
      trackId: String(trackId),
      updatedAt: Date.now(),
    })
  }

  return {
    broadcastLikeUpdated,
    broadcastPlaybackState,
    claimLeadership,
    cleanup,
    currentDeviceId,
    detectCurrentDeviceMeta,
    devices,
    ensureRegistered,
    fetchDevices,
    hasOtherDevices,
    initLeadershipChannel,
    isAuthenticated,
    isLeader,
    otherDevices,
    registerDevice,
    registerRemoteCommandHandler,
    registerTransferCompletedHandler,
    registerTransferRequestHandler,
    releaseLeadership,
    remoteActiveDevice,
    remotePlaybackState,
    revokeAllDevices,
    revokeDevice,
    sendRemoteCommand,
    sendTransferAck,
    transfer,
    transferPlayback,
    updateWsState,
    wsConnected,
    wsPolling,
    yieldLeadership,
  }
})
