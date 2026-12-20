import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

import type { DeviceRegisterRequest } from '@/services/api/auth/types'

import { useAuthApi } from '@/services/api/auth'
import { wsClient } from '@/services/socket'

import { useUserAuthStore } from './user-auth'

const CHANNEL_NAME = 'muse-device-channel'

let channel: BroadcastChannel | null = null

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
    version: 0,
  })
  const remoteActiveDevice = ref<DeviceState | null>(null)
  const leadershipTimer = ref<null | ReturnType<typeof setInterval>>(null)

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

  function initLeadershipChannel() {
    if (typeof BroadcastChannel === 'undefined') {
      isLeader.value = true // No broadcast support — act as leader
      return
    }

    const ch = getChannel()
    ch.addEventListener('message', handleRemoteEvent)

    // Periodically re-assert leadership claim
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
      devices.value = safeList.map((d) => ({
        deviceId: d.deviceId,
        deviceName: d.deviceName ?? null,
        deviceType: d.deviceType,
        id: d.id,
        isCurrent: d.isCurrent ?? false,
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

  // ── Playback transfer ─────────────────────────────────────────────

  async function transferPlayback(targetDeviceId: string): Promise<void> {
    if (transfer.value.inProgress) return
    if (!currentDeviceId.value) return

    transfer.value.inProgress = true
    transfer.value.targetDeviceId = targetDeviceId
    transfer.value.version = Date.now()
    transfer.value.error = null

    // Broadcast intent to other tabs
    broadcast('device.transfer-initiated', {
      targetDeviceId,
      version: transfer.value.version,
    })

    try {
      // Notify the target device via WS to start playback
      wsClient.send('device.transfer', {
        sourceDeviceId: currentDeviceId.value,
        targetDeviceId,
        timestamp: Date.now(),
        version: transfer.value.version,
      })

      // Update local state optimistically
      currentDeviceId.value = targetDeviceId
      transfer.value.inProgress = false
      transfer.value.targetDeviceId = null

      broadcast('device.transfer-completed', { deviceId: targetDeviceId })
    } catch (err: any) {
      transfer.value.inProgress = false
      transfer.value.targetDeviceId = null
      transfer.value.error =
        err?.message || 'خطای انتقال پخش به دستگاه هدف'
      throw err
    }
  }

  // ── WS connection state ───────────────────────────────────────────

  function updateWsState(connected: boolean, polling: boolean) {
    wsConnected.value = connected
    wsPolling.value = polling
  }

  // ── Cleanup ───────────────────────────────────────────────────────

  function cleanup() {
    releaseLeadership()
    devices.value = []
    currentDeviceId.value = null
    remoteActiveDevice.value = null
    transfer.value = {
      error: null,
      inProgress: false,
      targetDeviceId: null,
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

  return {
    claimLeadership,
    cleanup,
    currentDeviceId,
    devices,
    fetchDevices,
    hasOtherDevices,
    initLeadershipChannel,
    isAuthenticated,
    isLeader,
    otherDevices,
    registerDevice,
    releaseLeadership,
    remoteActiveDevice,
    revokeAllDevices,
    revokeDevice,
    transfer,
    transferPlayback,
    updateWsState,
    wsConnected,
    wsPolling,
    yieldLeadership,
  }
})
