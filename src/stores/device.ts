import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

import type { DeviceRegisterRequest } from '@/services/api/auth/types'
import type { PlaybackTrack } from '@/services/api/player'

import { useAuthApi } from '@/services/api/auth'
import { usePlayerApi } from '@/services/api/player'
import { wsClient } from '@/services/socket'
import { safeLocalStorage } from '@/services/storage'

import { useUserAuthStore } from './user-auth'

/**
 * Safely compensate short network lag for a remote playback snapshot without
 * letting stale snapshots or cross-device clock skew jump a newly started track
 * forward by 15-30 seconds.
 */
export function computeSafeRemoteLagMs(
  positionMs: number,
  updatedAt: number | undefined,
  isPlaying: boolean,
  isNewTrack = false,
): number {
  if (!isPlaying || isNewTrack || positionMs <= 1500) return 0
  if (typeof updatedAt !== 'number' || updatedAt <= 0) return 0
  const rawLag = Date.now() - updatedAt
  if (rawLag <= 0 || rawLag > 5000) return 0
  return Math.min(2500, rawLag)
}

const CHANNEL_NAME = 'muse-device-channel'
const LOCAL_DEVICE_ID_KEY = 'device_id'
const POLL_DEVICES_EVERY_N_TICKS = 3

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
  volume?: number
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

export interface DeviceState {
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

interface TransferRequestPayload {
  snapshot?: PlaybackSnapshot
  sourceDeviceId?: string
  targetDeviceId?: string
  transferId?: string
}

interface TransferAckPayload {
  activeDeviceId?: null | string
  error?: null | string
  ok?: boolean
  transferId?: null | string
}

function getChannel(): BroadcastChannel {
  if (!channel && typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL_NAME)
  }
  return channel!
}

function isPlaybackSnapshot(value: unknown): value is PlaybackSnapshot {
  if (!value || typeof value !== 'object') return false
  const obj = value as Record<string, unknown>
  return typeof obj.trackId === 'string' && obj.trackId.length > 0
}

function sortDevices(list: DeviceState[]): DeviceState[] {
  return [...list].sort((a, b) => {
    if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1
    if (a.online !== b.online) return a.online ? -1 : 1
    const ta = a.lastSeenAt ? Date.parse(a.lastSeenAt) : 0
    const tb = b.lastSeenAt ? Date.parse(b.lastSeenAt) : 0
    return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0)
  })
}

export const useDeviceStore = defineStore('device', () => {
  const auth = useUserAuthStore()
  const devices = ref<DeviceState[]>([])
  const devicesLoading = ref(false)
  const devicesError = ref<null | string>(null)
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
  const remoteQueue = ref<PlaybackTrack[]>([])
  const remoteQueueLoading = ref(false)
  const remoteTrackCache = new Map<string, PlaybackTrack>()
  let lastRemoteQueueKey = ''
  let remoteQueueHydrateSeq = 0
  const leadershipTimer = ref<null | ReturnType<typeof setInterval>>(null)
  let transferAckTimer: null | ReturnType<typeof setTimeout> = null
  let pendingTransferTrackId: null | string = null
  let pendingTransferResolve: (() => void) | null = null
  let pendingTransferReject: ((err: Error) => void) | null = null
  const wsUnsubs: Array<() => void> = []
  let pollUnsub: (() => void) | null = null
  let pollTickCount = 0
  let pollInFlight = false
  let remoteCommandHandler:
    | ((cmd: { command: RemotePlaybackCommand; payload?: Record<string, unknown> }) => void)
    | null = null
  let transferRequestHandler: ((req: TransferRequestPayload) => void) | null = null
  let transferCompletedHandler: ((info: { targetDeviceId: string }) => void) | null = null

  const isAuthenticated = computed(() => auth.isAuthenticated)
  const onlineOtherDevices = computed(() =>
    devices.value.filter((d) => !d.isCurrent && d.online),
  )
  const offlineDevices = computed(() =>
    devices.value.filter((d) => !d.isCurrent && !d.online),
  )
  const allOtherDevices = computed(() =>
    devices.value.filter((d) => !d.isCurrent),
  )
  // Kept for backwards compatibility with existing callers.
  const otherDevices = onlineOtherDevices
  const hasOtherDevices = computed(() => onlineOtherDevices.value.length > 0)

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
        const { token } = payload ?? {}
        if (token && leadershipToken.value && token < leadershipToken.value) {
          yieldLeadership()
        }
        break
      }
      case 'device.leadership-release': {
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
          transfer.value.inProgress = false
          transfer.value.targetDeviceId = null
        }
        break
      }
      case 'device.transfer-initiated': {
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
      isLeader.value = true
      return
    }

    const ch = getChannel()
    if (!channelBound) {
      ch.addEventListener('message', handleRemoteEvent)
      channelBound = true
    }

    if (leadershipTimer.value) {
      clearInterval(leadershipTimer.value)
    }
    leadershipTimer.value = setInterval(() => {
      if (isLeader.value && leadershipToken.value) {
        broadcast('device.leadership-claim', { token: leadershipToken.value })
      }
    }, 5000)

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

  function getOrCreatePersistentDeviceId(): string {
    if (auth.deviceId) return auth.deviceId
    if (currentDeviceId.value) return currentDeviceId.value

    if (typeof auth.createDeviceId === 'function') {
      auth.createDeviceId()
      if (auth.deviceId) return auth.deviceId
    }

    const stored = safeLocalStorage.getItem<string>(LOCAL_DEVICE_ID_KEY)
    if (stored) return stored

    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `muse-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`
    safeLocalStorage.setItem(LOCAL_DEVICE_ID_KEY, generated)
    return generated
  }

  function syncHeartbeatDevice(deviceId: null | string) {
    wsClient.setHeartbeatDeviceId?.(deviceId)
  }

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
      Boolean(
        (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.(),
      )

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
      const os = /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'macOS' : 'Linux'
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

    const deviceId = getOrCreatePersistentDeviceId()
    return { deviceId, deviceName, deviceType }
  }

  let registerInFlight: null | Promise<void> = null

  async function ensureRegistered(): Promise<void> {
    if (!auth.isAuthenticated) return
    initLeadershipChannel()
    bindWsListeners()
    if (registerInFlight) return registerInFlight
    registerInFlight = (async () => {
      try {
        const meta = detectCurrentDeviceMeta()
        await registerDevice(meta.deviceId, meta.deviceName, meta.deviceType)
        // Ensure realtime WS or REST command polling fallback starts after auth + registration.
        if (typeof wsClient.connect === 'function' && !wsClient.connected && !wsClient.polling) {
          void wsClient.connect()
        }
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
      await useAuthApi().registerDevice({ deviceId, deviceName, deviceType }, { silent: true })
      currentDeviceId.value = deviceId
      syncHeartbeatDevice(deviceId)
      await fetchDevices()
    } catch {
      // Device may already exist — keep local ID for heartbeat and still refresh list.
      currentDeviceId.value = deviceId
      syncHeartbeatDevice(deviceId)
      await fetchDevices()
    }
  }

  function reconcileRemoteActiveDevice() {
    const stateDevId = remotePlaybackState.value?.activeDeviceId
    if (stateDevId && stateDevId !== currentDeviceId.value) {
      const fromState = devices.value.find((d) => d.deviceId === stateDevId && d.online)
      if (fromState) {
        remoteActiveDevice.value = fromState
        return
      }
    }
    const active = devices.value.find((d) => d.online && !d.isCurrent) ?? null
    remoteActiveDevice.value = active
  }

  async function fetchDevices(): Promise<void> {
    if (!auth.isAuthenticated) return
    devicesLoading.value = true
    devicesError.value = null
    try {
      const list = await useAuthApi().listDevices()
      const safeList = Array.isArray(list) ? list : []
      const localId = auth.deviceId || currentDeviceId.value
      const mapped: DeviceState[] = safeList.map((d) => ({
        deviceId: d.deviceId,
        deviceName: d.deviceName ?? null,
        deviceType: d.deviceType,
        id: d.id,
        isCurrent: Boolean(d.isCurrent || (localId && d.deviceId === localId)),
        lastSeenAt: d.lastSeenAt ?? null,
        online: d.online,
      }))
      devices.value = sortDevices(mapped)

      const current = devices.value.find((d) => d.isCurrent)
      if (current) {
        currentDeviceId.value = current.deviceId
        syncHeartbeatDevice(current.deviceId)
      }
      reconcileRemoteActiveDevice()
    } catch {
      // Keep previously loaded devices on transient errors so UI does not flicker empty.
      devicesError.value = 'دریافت فهرست دستگاه‌ها با خطا مواجه شد'
    } finally {
      devicesLoading.value = false
    }
  }

  async function renameDevice(deviceId: string, rawName: string): Promise<void> {
    const nextName = rawName.trim()
    if (!nextName) {
      throw new Error('نام دستگاه نمی‌تواند خالی باشد')
    }
    if (nextName.length > 100) {
      throw new Error('نام دستگاه نباید بیشتر از ۱۰۰ کاراکتر باشد')
    }

    const idx = devices.value.findIndex((d) => d.deviceId === deviceId)
    if (idx < 0) {
      throw new Error('دستگاه مورد نظر پیدا نشد')
    }

    const target = devices.value[idx]!
    const prevName = target.deviceName
    const validType = (['desktop', 'phone', 'speaker', 'tablet', 'tv', 'web'] as const).includes(
      target.deviceType as DeviceRegisterRequest['deviceType'] & string,
    )
      ? (target.deviceType as DeviceRegisterRequest['deviceType'])
      : 'web'

    // Instant optimistic update
    devices.value[idx] = { ...target, deviceName: nextName }
    if (remoteActiveDevice.value?.deviceId === deviceId) {
      remoteActiveDevice.value = { ...remoteActiveDevice.value, deviceName: nextName }
    }

    try {
      await useAuthApi().registerDevice(
        {
          deviceId,
          deviceName: nextName,
          deviceType: validType,
        },
        { silent: true },
      )
    } catch {
      // Rollback on failure
      const rollbackIdx = devices.value.findIndex((d) => d.deviceId === deviceId)
      if (rollbackIdx >= 0) {
        devices.value[rollbackIdx] = { ...devices.value[rollbackIdx]!, deviceName: prevName }
      }
      if (remoteActiveDevice.value?.deviceId === deviceId) {
        remoteActiveDevice.value = { ...remoteActiveDevice.value, deviceName: prevName }
      }
      throw new Error('تغییر نام دستگاه انجام نشد. دوباره تلاش کنید.')
    }
  }

  async function revokeDevice(deviceId: string): Promise<void> {
    const prevDevices = [...devices.value]
    const prevRemoteActive = remoteActiveDevice.value

    // Instant optimistic removal
    devices.value = devices.value.filter((d) => d.deviceId !== deviceId)
    if (remoteActiveDevice.value?.deviceId === deviceId) {
      remoteActiveDevice.value = null
    }

    try {
      await useAuthApi().revokeDevice(deviceId, { silent: true })
      await fetchDevices()
    } catch {
      // Rollback on failure
      devices.value = prevDevices
      remoteActiveDevice.value = prevRemoteActive
      throw new Error('قطع اتصال دستگاه انجام نشد. دوباره تلاش کنید.')
    }
  }

  async function revokeAllDevices(): Promise<void> {
    const prevDevices = [...devices.value]
    const prevRemoteActive = remoteActiveDevice.value

    // Instant optimistic removal of non-current devices
    devices.value = devices.value.filter((d) => d.isCurrent)
    remoteActiveDevice.value = null

    try {
      await useAuthApi().revokeAllDevices({ silent: true })
      await fetchDevices()
    } catch {
      devices.value = prevDevices
      remoteActiveDevice.value = prevRemoteActive
      throw new Error('قطع اتصال سایر دستگاه‌ها انجام نشد. دوباره تلاش کنید.')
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
    handler:
      | ((cmd: { command: RemotePlaybackCommand; payload?: Record<string, unknown> }) => void)
      | null,
  ) {
    remoteCommandHandler = handler
  }

  function registerTransferRequestHandler(
    handler: ((req: TransferRequestPayload) => void) | null,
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
    pendingTransferTrackId = null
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

  function handleIncomingTransferAck(payload: TransferAckPayload) {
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
      return
    }

    const message =
      payload.error === 'NO_ONLINE_TARGET_DEVICE'
        ? 'دستگاه مقصد در حال حاضر به سرور زنده متصل نیست. برنامه MUSE را روی دستگاه مقصد باز کنید.'
        : payload.error || 'انتقال پخش ناموفق بود'
    transfer.value.error = message
    settlePendingTransfer(new Error(message))
  }

  async function hydrateRemoteQueue(trackIds?: string[]) {
    const cleanIds = Array.isArray(trackIds)
      ? Array.from(new Set(trackIds.map((id) => String(id).trim()).filter(Boolean))).slice(0, 50)
      : []
    const key = cleanIds.join(',')
    if (key === lastRemoteQueueKey) return
    lastRemoteQueueKey = key

    if (cleanIds.length === 0) {
      remoteQueue.value = []
      remoteQueueLoading.value = false
      return
    }

    const seq = ++remoteQueueHydrateSeq
    const missingIds = cleanIds.filter((id) => !remoteTrackCache.has(id))
    if (missingIds.length === 0) {
      remoteQueue.value = cleanIds
        .map((id) => remoteTrackCache.get(id))
        .filter((t): t is PlaybackTrack => Boolean(t))
      return
    }

    remoteQueueLoading.value = true
    try {
      const playerApi = usePlayerApi()
      const fetched = await Promise.allSettled(
        missingIds.map((id) => playerApi.getPlaybackTrack(id)),
      )
      for (let i = 0; i < missingIds.length; i++) {
        const res = fetched[i]
        if (res && res.status === 'fulfilled' && res.value) {
          remoteTrackCache.set(missingIds[i]!, res.value)
        }
      }
      if (seq !== remoteQueueHydrateSeq) return
      remoteQueue.value = cleanIds
        .map((id) => remoteTrackCache.get(id))
        .filter((t): t is PlaybackTrack => Boolean(t))
    } finally {
      if (seq === remoteQueueHydrateSeq) {
        remoteQueueLoading.value = false
      }
    }
  }

  function clearRemoteQueue() {
    remoteQueueHydrateSeq += 1
    lastRemoteQueueKey = ''
    remoteQueue.value = []
    remoteQueueLoading.value = false
  }

  function handleIncomingPlaybackState(payload: unknown) {
    if (!isPlaybackSnapshot(payload)) return
    if (payload.activeDeviceId && payload.activeDeviceId === currentDeviceId.value) return
    remotePlaybackState.value = payload
    if (payload.activeDeviceId) {
      const dev = devices.value.find((d) => d.deviceId === payload.activeDeviceId)
      if (dev) remoteActiveDevice.value = dev
    }
    if (Array.isArray(payload.queueTrackIds)) {
      void hydrateRemoteQueue(payload.queueTrackIds)
    }

    // If a transfer to this device is in flight and we already see it playing the
    // requested track (or any track when no specific trackId was requested), treat
    // that live state as confirmation even if the separate TRANSFER_ACK was delayed/lost.
    if (
      transfer.value.inProgress &&
      transfer.value.targetDeviceId &&
      payload.activeDeviceId === transfer.value.targetDeviceId
    ) {
      const matchesTrack =
        !pendingTransferTrackId || payload.trackId === pendingTransferTrackId
      if (matchesTrack && (payload.isPlaying || Boolean(pendingTransferTrackId))) {
        handleIncomingTransferAck({
          activeDeviceId: payload.activeDeviceId,
          ok: true,
          transferId: transfer.value.transferId,
        })
      }
    }
  }

  function handleIncomingRelayedCommand(raw: Record<string, unknown>) {
    const cmdName = typeof raw.command === 'string' ? raw.command.toUpperCase() : ''
    if (!cmdName) return
    const payload =
      raw.payload && typeof raw.payload === 'object'
        ? (raw.payload as Record<string, unknown>)
        : {}

    if (cmdName === 'TRANSFER') {
      const snapshot = isPlaybackSnapshot(payload.snapshot) ? payload.snapshot : undefined
      transferRequestHandler?.({
        snapshot,
        sourceDeviceId: typeof raw.sourceDeviceId === 'string' ? raw.sourceDeviceId : undefined,
        targetDeviceId: typeof raw.targetDeviceId === 'string' ? raw.targetDeviceId : undefined,
        transferId: typeof raw.transferId === 'string' ? raw.transferId : undefined,
      })
      return
    }

    if (cmdName === 'TRANSFER_ACK') {
      handleIncomingTransferAck({
        activeDeviceId:
          typeof payload.activeDeviceId === 'string' ? payload.activeDeviceId : null,
        error: typeof payload.error === 'string' ? payload.error : null,
        ok: Boolean(payload.ok),
        transferId:
          typeof raw.transferId === 'string'
            ? raw.transferId
            : typeof payload.transferId === 'string'
              ? payload.transferId
              : null,
      })
      return
    }

    remoteCommandHandler?.({
      command: cmdName as RemotePlaybackCommand,
      payload,
    })
  }

  const burstPollTimers: Array<ReturnType<typeof setTimeout>> = []

  function clearBurstPollTimers() {
    while (burstPollTimers.length > 0) {
      const t = burstPollTimers.pop()
      if (t) clearTimeout(t)
    }
  }

  function scheduleBurstStatePoll() {
    clearBurstPollTimers()
    const delays = [300, 750, 1400]
    for (const ms of delays) {
      const timer = setTimeout(() => {
        if (!auth.isAuthenticated || wsConnected.value) return
        void useAuthApi()
          .getPlaybackState()
          .then((state) => {
            if (state) handleIncomingPlaybackState(state)
          })
          .catch(() => {})
      }, ms)
      burstPollTimers.push(timer)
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
    void useAuthApi()
      .postDeviceCommand({
        command,
        payload: payload ?? {},
        sourceDeviceId: currentDeviceId.value,
        targetDeviceId: target,
      })
      .then(() => {
        scheduleBurstStatePoll()
      })
      .catch(() => {})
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
    void useAuthApi().postPlaybackState(body).catch(() => {})
  }

  function sendTransferAck(
    ok: boolean,
    transferId?: string,
    error?: string,
    targetDeviceId?: string,
  ): void {
    if (!auth.isAuthenticated) return
    const ackPayload = {
      activeDeviceId: ok ? currentDeviceId.value : null,
      error: error ?? null,
      ok,
      transferId: transferId ?? null,
    }
    if (wsConnected.value) {
      wsClient.send('device.transfer_ack', ackPayload)
      return
    }
    const target = targetDeviceId ?? remoteActiveDevice.value?.deviceId ?? null
    if (!target) return
    void useAuthApi()
      .postDeviceCommand({
        command: 'TRANSFER_ACK',
        payload: ackPayload,
        sourceDeviceId: currentDeviceId.value,
        targetDeviceId: target,
        transferId,
      })
      .catch(() => {})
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

    if (!wsConnected.value && !wsPolling.value) {
      const err = new Error(
        'اتصال همگام‌سازی برقرار نیست. لطفاً اتصال اینترنت را بررسی کرده و دوباره تلاش کنید.',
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
    pendingTransferTrackId = snapshot?.trackId ?? null

    broadcast('device.transfer-initiated', {
      targetDeviceId,
      version: transfer.value.version,
    })

    // REST command polling fallback (e.g. Vercel serverless where WS upgrades are unavailable)
    if (!wsConnected.value && wsPolling.value) {
      return new Promise<void>((resolve, reject) => {
        pendingTransferResolve = resolve
        pendingTransferReject = reject

        clearTransferTimer()
        transferAckTimer = setTimeout(() => {
          if (transfer.value.inProgress && transfer.value.transferId === transferId) {
            const message =
              'دستور انتقال ارسال شد، اما پاسخی از دستگاه مقصد دریافت نشد. مطمئن شوید MUSE روی آن دستگاه باز است.'
            transfer.value.inProgress = false
            transfer.value.targetDeviceId = null
            transfer.value.transferId = null
            transfer.value.error = message
            settlePendingTransfer(new Error(message))
          }
        }, 20000)

        useAuthApi()
          .postDeviceCommand({
            command: 'TRANSFER',
            payload: {
              snapshot: snapshot ?? null,
              version: transfer.value.version,
            },
            sourceDeviceId: currentDeviceId.value,
            targetDeviceId,
            transferId,
          })
          .then(() => {
            // Proactively poll across both fast (650ms) and idle (4.5s) remote poll windows
            // so REST-relayed TRANSFER_ACK or live playback.state resolves promptly on Vercel.
            for (const delayMs of [800, 2200, 4200, 7000, 10500]) {
              setTimeout(() => {
                if (transfer.value.inProgress && transfer.value.transferId === transferId) {
                  void runPollTick()
                }
              }, delayMs)
            }
          })
          .catch((err: unknown) => {
            const message =
              (err as { message?: string })?.message || 'خطا در ارسال دستور انتقال پخش'
            transfer.value.inProgress = false
            transfer.value.targetDeviceId = null
            transfer.value.transferId = null
            transfer.value.error = message
            settlePendingTransfer(err instanceof Error ? err : new Error(message))
          })
      })
    }

    return new Promise<void>((resolve, reject) => {
      pendingTransferResolve = resolve
      pendingTransferReject = reject

      clearTransferTimer()
      transferAckTimer = setTimeout(() => {
        if (transfer.value.inProgress && transfer.value.transferId === transferId) {
          const message =
            'پاسخی از دستگاه مقصد دریافت نشد. مطمئن شوید MUSE روی آن دستگاه باز است.'
          transfer.value.inProgress = false
          transfer.value.targetDeviceId = null
          transfer.value.transferId = null
          transfer.value.error = message
          settlePendingTransfer(new Error(message))
        }
      }, 12000)

      try {
        wsClient.send('device.transfer', {
          snapshot: snapshot ?? null,
          sourceDeviceId: currentDeviceId.value,
          targetDeviceId,
          timestamp: Date.now(),
          transferId,
          version: transfer.value.version,
        })
      } catch (err: unknown) {
        const message = (err as { message?: string })?.message || 'خطای انتقال پخش به دستگاه هدف'
        transfer.value.inProgress = false
        transfer.value.targetDeviceId = null
        transfer.value.transferId = null
        transfer.value.error = message
        settlePendingTransfer(err instanceof Error ? err : new Error(message))
      }
    })
  }

  async function pullPlaybackToCurrentDevice(): Promise<boolean> {
    const snap = remotePlaybackState.value
    if (!snap?.trackId) return false
    const sourceDeviceId = remoteActiveDevice.value?.deviceId ?? snap.activeDeviceId ?? undefined

    // Safely compensate only small network jitter (never stale clocks or fresh track starts).
    const elapsedMs = computeSafeRemoteLagMs(
      snap.positionMs || 0,
      snap.updatedAt,
      Boolean(snap.isPlaying),
      false,
    )
    const adjustedSnapshot: PlaybackSnapshot = {
      ...snap,
      isPlaying: true,
      positionMs: Math.max(0, (snap.positionMs || 0) + elapsedMs),
    }

    if (sourceDeviceId && sourceDeviceId !== currentDeviceId.value) {
      sendRemoteCommand('PAUSE', {}, sourceDeviceId)
    }

    transferRequestHandler?.({
      snapshot: adjustedSnapshot,
      sourceDeviceId,
      targetDeviceId: currentDeviceId.value ?? undefined,
    })

    if (currentDeviceId.value) {
      remotePlaybackState.value = null
      clearRemoteQueue()
    }
    return true
  }

  // ── REST polling fallback tick (commands + state + devices) ──────

  async function runPollTick(): Promise<void> {
    if (!auth.isAuthenticated || wsConnected.value || pollInFlight) return
    pollInFlight = true
    pollTickCount += 1
    try {
      const api = useAuthApi()
      const tasks: Promise<unknown>[] = []

      if (currentDeviceId.value) {
        tasks.push(
          api
            .pollDeviceCommands(currentDeviceId.value)
            .then((cmds) => {
              for (const cmd of cmds) {
                handleIncomingRelayedCommand(cmd)
              }
            })
            .catch(() => {}),
        )
      }

      tasks.push(
        api
          .getPlaybackState()
          .then((state) => {
            if (state) handleIncomingPlaybackState(state)
          })
          .catch(() => {}),
      )

      if (pollTickCount === 1 || pollTickCount % POLL_DEVICES_EVERY_N_TICKS === 0) {
        tasks.push(fetchDevices())
      }

      await Promise.all(tasks)
    } finally {
      pollInFlight = false
    }
  }

  async function syncNow(): Promise<void> {
    if (!auth.isAuthenticated) return
    await fetchDevices()
    if (!devices.value.some((d) => d.isCurrent)) {
      await ensureRegistered()
    }
    try {
      const state = await useAuthApi().getPlaybackState()
      if (state) handleIncomingPlaybackState(state)
    } catch {
      // Ignore transient state fetch failure.
    }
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
      handleIncomingPlaybackState(msg?.payload)
    })

    on('playback.command', (msg: any) => {
      const payload = msg?.payload as Record<string, unknown> & {
        command?: RemotePlaybackCommand
        targetDeviceId?: null | string
      }
      if (!payload?.command) return
      if (
        payload.targetDeviceId &&
        currentDeviceId.value &&
        payload.targetDeviceId !== currentDeviceId.value
      ) {
        return
      }
      remoteCommandHandler?.({ command: payload.command, payload })
    })

    on('device.transfer', (msg: any) => {
      const payload = msg?.payload as TransferRequestPayload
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
      const payload = msg?.payload as TransferAckPayload
      if (!payload) return
      handleIncomingTransferAck(payload)
    })

    if (!pollUnsub && typeof wsClient.onPoll === 'function') {
      pollUnsub = wsClient.onPoll(() => {
        void runPollTick()
      })
    }
  }

  // ── WS connection state ───────────────────────────────────────────

  function updateWsState(connected: boolean, polling: boolean) {
    wsConnected.value = connected
    wsPolling.value = polling
  }

  // ── Cleanup ───────────────────────────────────────────────────────

  function cleanup() {
    clearBurstPollTimers()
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
    pollUnsub?.()
    pollUnsub = null
    pollTickCount = 0
    syncHeartbeatDevice(null)
    releaseLeadership()
    devices.value = []
    devicesError.value = null
    devicesLoading.value = false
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
      if (connected && currentDeviceId.value) {
        syncHeartbeatDevice(currentDeviceId.value)
      }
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
    allOtherDevices,
    broadcastLikeUpdated,
    broadcastPlaybackState,
    claimLeadership,
    cleanup,
    currentDeviceId,
    detectCurrentDeviceMeta,
    devices,
    devicesError,
    devicesLoading,
    ensureRegistered,
    fetchDevices,
    hasOtherDevices,
    initLeadershipChannel,
    isAuthenticated,
    isLeader,
    offlineDevices,
    onlineOtherDevices,
    otherDevices,
    pullPlaybackToCurrentDevice,
    registerDevice,
    registerRemoteCommandHandler,
    registerTransferCompletedHandler,
    registerTransferRequestHandler,
    releaseLeadership,
    remoteActiveDevice,
    remotePlaybackState,
    remoteQueue,
    remoteQueueLoading,
    renameDevice,
    revokeAllDevices,
    revokeDevice,
    runPollTick,
    sendRemoteCommand,
    sendTransferAck,
    syncNow,
    transfer,
    transferPlayback,
    updateWsState,
    wsConnected,
    wsPolling,
    yieldLeadership,
  }
})
