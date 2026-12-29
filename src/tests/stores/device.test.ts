import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { wsClient } from '@/services/socket'
import { useDeviceStore } from '@/stores/device'
import { useUserAuthStore } from '@/stores/user-auth'

const mockAuthApi = {
  getPlaybackState: vi.fn(),
  getRealtimeTicket: vi.fn(),
  getWsTicket: vi.fn(),
  listDevices: vi.fn(),
  pollDeviceCommands: vi.fn(),
  postDeviceCommand: vi.fn(),
  postPlaybackState: vi.fn(),
  registerDevice: vi.fn(),
  revokeAllDevices: vi.fn(),
  revokeDevice: vi.fn(),
}

vi.mock('@/services/api/auth', () => ({
  useAuthApi: () => mockAuthApi,
}))

vi.mock('@/services/socket', () => ({
  wsClient: {
    connect: vi.fn(),
    connected: false,
    disconnect: vi.fn(),
    on: vi.fn(() => vi.fn()),
    onAny: vi.fn(() => vi.fn()),
    onPoll: vi.fn(() => vi.fn()),
    polling: false,
    reconnect: vi.fn(),
    send: vi.fn(),
    setHeartbeatDeviceId: vi.fn(),
    subscribe: vi.fn(),
    unsubscribe: vi.fn(),
  },
}))

describe('device store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.resetAllMocks()
    mockAuthApi.pollDeviceCommands.mockResolvedValue([])
    mockAuthApi.getPlaybackState.mockResolvedValue(null)
    mockAuthApi.postDeviceCommand.mockResolvedValue({})
    mockAuthApi.postPlaybackState.mockResolvedValue({})
  })

  afterEach(() => {
    useDeviceStore().cleanup()
  })

  it('initializes with empty devices and guest auth', () => {
    const store = useDeviceStore()
    expect(store.devices).toEqual([])
    expect(store.currentDeviceId).toBeNull()
    expect(store.hasOtherDevices).toBe(false)
    expect(store.isAuthenticated).toBe(false)
  })

  it('fetchDevices populates, sorts current/online/offline, and sets current', async () => {
    const authStore = useUserAuthStore()
    authStore.$reset()
    authStore.setAuthStatus('authenticated')

    mockAuthApi.listDevices.mockResolvedValue([
      {
        deviceId: 'd-off',
        deviceName: 'Old Tablet',
        deviceType: 'tablet',
        id: 'dev-3',
        isCurrent: false,
        lastSeenAt: '2026-01-01T00:00:00Z',
        online: false,
      },
      {
        deviceId: 'd2',
        deviceName: 'Safari Mobile',
        deviceType: 'phone',
        id: 'dev-2',
        isCurrent: false,
        lastSeenAt: '2026-01-02T00:00:00Z',
        online: true,
      },
      {
        deviceId: 'd1',
        deviceName: 'Chrome Desktop',
        deviceType: 'web',
        id: 'dev-1',
        isCurrent: true,
        lastSeenAt: '2026-01-03T00:00:00Z',
        online: true,
      },
    ])

    const store = useDeviceStore()
    await store.fetchDevices()

    expect(store.devices.map((d) => d.deviceId)).toEqual(['d1', 'd2', 'd-off'])
    expect(store.currentDeviceId).toBe('d1')
    expect(store.hasOtherDevices).toBe(true)
    expect(store.onlineOtherDevices).toHaveLength(1)
    expect(store.offlineDevices).toHaveLength(1)
    expect(wsClient.setHeartbeatDeviceId).toHaveBeenCalledWith('d1')
  })

  it('fetchDevices keeps existing devices and sets error on transient failure', async () => {
    const authStore = useUserAuthStore()
    authStore.setAuthStatus('authenticated')

    mockAuthApi.listDevices.mockResolvedValueOnce([
      {
        deviceId: 'd1',
        deviceName: 'Chrome Desktop',
        deviceType: 'web',
        id: 'dev-1',
        isCurrent: true,
        online: true,
      },
    ])

    const store = useDeviceStore()
    await store.fetchDevices()
    expect(store.devices).toHaveLength(1)

    mockAuthApi.listDevices.mockRejectedValueOnce(new Error('network'))
    await store.fetchDevices()
    expect(store.devices).toHaveLength(1)
    expect(store.devicesError).toBeTruthy()
  })

  it('registerDevice calls API and updates current device', async () => {
    const authStore = useUserAuthStore()
    authStore.setAuthStatus('authenticated')

    mockAuthApi.registerDevice.mockResolvedValue({
      deviceId: 'd-new',
      deviceName: 'New Device',
      deviceType: 'web',
      online: true,
    })
    mockAuthApi.listDevices.mockResolvedValue([
      {
        deviceId: 'd-new',
        deviceName: 'New Device',
        deviceType: 'web',
        id: 'dev-1',
        isCurrent: true,
        online: true,
      },
    ])

    const store = useDeviceStore()
    await store.registerDevice('d-new', 'New Device', 'web')

    expect(mockAuthApi.registerDevice).toHaveBeenCalledWith(
      {
        deviceId: 'd-new',
        deviceName: 'New Device',
        deviceType: 'web',
      },
      { silent: true },
    )
    expect(store.currentDeviceId).toBe('d-new')
  })

  it('renameDevice updates optimistically and rolls back on failure', async () => {
    const authStore = useUserAuthStore()
    authStore.setAuthStatus('authenticated')

    mockAuthApi.listDevices.mockResolvedValue([
      {
        deviceId: 'd1',
        deviceName: 'Old Name',
        deviceType: 'desktop',
        id: 'dev-1',
        isCurrent: true,
        online: true,
      },
    ])
    mockAuthApi.registerDevice.mockRejectedValueOnce(new Error('fail'))

    const store = useDeviceStore()
    await store.fetchDevices()

    await expect(store.renameDevice('d1', 'New Name')).rejects.toThrow('تغییر نام دستگاه')
    expect(store.devices[0]?.deviceName).toBe('Old Name')

    mockAuthApi.registerDevice.mockResolvedValueOnce({
      deviceId: 'd1',
      deviceName: 'Studio Laptop',
      deviceType: 'desktop',
      online: true,
    })
    await store.renameDevice('d1', 'Studio Laptop')
    expect(store.devices[0]?.deviceName).toBe('Studio Laptop')
  })

  it('revokeDevice removes optimistically, calls API, and rolls back on error', async () => {
    const authStore = useUserAuthStore()
    authStore.setAuthStatus('authenticated')

    mockAuthApi.listDevices.mockResolvedValue([
      {
        deviceId: 'd-old',
        deviceName: 'Old Phone',
        deviceType: 'phone',
        id: 'dev-2',
        isCurrent: false,
        online: true,
      },
    ])

    const store = useDeviceStore()
    await store.fetchDevices()

    mockAuthApi.revokeDevice.mockRejectedValueOnce(new Error('boom'))
    await expect(store.revokeDevice('d-old')).rejects.toThrow('قطع اتصال دستگاه')
    expect(store.devices).toHaveLength(1)

    mockAuthApi.revokeDevice.mockResolvedValueOnce(undefined)
    mockAuthApi.listDevices.mockResolvedValueOnce([])
    await store.revokeDevice('d-old')

    expect(mockAuthApi.revokeDevice).toHaveBeenCalledWith('d-old', { silent: true })
    expect(store.devices).toHaveLength(0)
  })

  it('revokeAllDevices calls API and refreshes list', async () => {
    const authStore = useUserAuthStore()
    authStore.setAuthStatus('authenticated')

    mockAuthApi.revokeAllDevices.mockResolvedValue({ revoked: 2 })
    mockAuthApi.listDevices.mockResolvedValue([])

    const store = useDeviceStore()
    await store.revokeAllDevices()

    expect(mockAuthApi.revokeAllDevices).toHaveBeenCalledWith({ silent: true })
    expect(mockAuthApi.listDevices).toHaveBeenCalled()
  })

  it('transferPlayback fails fast when both WS and polling are offline', async () => {
    const authStore = useUserAuthStore()
    authStore.setAuthStatus('authenticated')

    const store = useDeviceStore()
    store.currentDeviceId = 'd-current'
    store.wsConnected = false
    store.wsPolling = false

    await expect(store.transferPlayback('d-target')).rejects.toThrow('اتصال همگام‌سازی برقرار نیست')
    expect(store.transfer.inProgress).toBe(false)
    expect(wsClient.send).not.toHaveBeenCalled()
    expect(mockAuthApi.postDeviceCommand).not.toHaveBeenCalled()
  })

  it('transferPlayback uses REST command polling fallback when WS is down and polling is active', async () => {
    const authStore = useUserAuthStore()
    authStore.setAuthStatus('authenticated')

    const store = useDeviceStore()
    store.currentDeviceId = 'd-current'
    store.wsConnected = false
    store.wsPolling = true

    const snapshot = {
      isPlaying: true,
      positionMs: 12000,
      title: 'شب',
      trackId: 't-1',
    }
    const transferPromise = store.transferPlayback('d-target', snapshot)

    expect(store.transfer.inProgress).toBe(true)
    expect(mockAuthApi.postDeviceCommand).toHaveBeenCalledWith({
      command: 'TRANSFER',
      payload: {
        snapshot,
        version: expect.any(Number),
      },
      sourceDeviceId: 'd-current',
      targetDeviceId: 'd-target',
      transferId: expect.any(String),
    })

    store.cleanup()
    await expect(transferPromise).rejects.toThrow()
  })

  it('transferPlayback sends transferId and snapshot over WS and stays inProgress until ACK', async () => {
    const authStore = useUserAuthStore()
    authStore.setAuthStatus('authenticated')

    mockAuthApi.listDevices.mockResolvedValue([])

    const store = useDeviceStore()
    store.currentDeviceId = 'd-current'
    store.wsConnected = true

    vi.mocked(wsClient.send).mockResolvedValue(undefined)

    const transferPromise = store.transferPlayback('d-target')

    expect(store.transfer.inProgress).toBe(true)
    expect(store.transfer.targetDeviceId).toBe('d-target')
    expect(store.transfer.transferId).toEqual(expect.any(String))
    expect(store.currentDeviceId).toBe('d-current')
    expect(wsClient.send).toHaveBeenCalledWith('device.transfer', {
      snapshot: null,
      sourceDeviceId: 'd-current',
      targetDeviceId: 'd-target',
      timestamp: expect.any(Number),
      transferId: expect.any(String),
      version: expect.any(Number),
    })

    store.cleanup()
    await expect(transferPromise).rejects.toThrow()
  })

  it('runPollTick dispatches relayed commands and updates remote playback state', async () => {
    const authStore = useUserAuthStore()
    authStore.setAuthStatus('authenticated')

    const store = useDeviceStore()
    store.currentDeviceId = 'd-current'
    store.wsConnected = false
    store.wsPolling = true

    const commandSpy = vi.fn()
    store.registerRemoteCommandHandler(commandSpy)

    mockAuthApi.pollDeviceCommands.mockResolvedValueOnce([
      {
        command: 'PAUSE',
        payload: {},
        sourceDeviceId: 'd-remote',
        targetDeviceId: 'd-current',
      },
    ])
    mockAuthApi.getPlaybackState.mockResolvedValueOnce({
      activeDeviceId: 'd-remote',
      artist: 'Artist',
      isPlaying: true,
      positionMs: 4200,
      title: 'Song',
      trackId: 'track-99',
    })
    mockAuthApi.listDevices.mockResolvedValueOnce([
      {
        deviceId: 'd-current',
        deviceName: 'Current',
        deviceType: 'desktop',
        id: 'dev-1',
        isCurrent: true,
        online: true,
      },
      {
        deviceId: 'd-remote',
        deviceName: 'Phone',
        deviceType: 'phone',
        id: 'dev-2',
        isCurrent: false,
        online: true,
      },
    ])

    await store.runPollTick()

    expect(commandSpy).toHaveBeenCalledWith({ command: 'PAUSE', payload: {} })
    expect(store.remotePlaybackState?.trackId).toBe('track-99')
    expect(store.remoteActiveDevice?.deviceId).toBe('d-remote')
  })

  it('pullPlaybackToCurrentDevice pauses remote and invokes local transfer handler', async () => {
    const authStore = useUserAuthStore()
    authStore.setAuthStatus('authenticated')

    const store = useDeviceStore()
    store.currentDeviceId = 'd-current'
    store.remoteActiveDevice = {
      deviceId: 'd-remote',
      deviceName: 'Phone',
      deviceType: 'phone',
      id: 'dev-2',
      isCurrent: false,
      lastSeenAt: null,
      online: true,
    }
    store.remotePlaybackState = {
      activeDeviceId: 'd-remote',
      isPlaying: true,
      positionMs: 10000,
      title: 'Song',
      trackId: 'track-1',
      updatedAt: Date.now() - 2000,
    }

    const transferReqSpy = vi.fn()
    store.registerTransferRequestHandler(transferReqSpy)

    const ok = await store.pullPlaybackToCurrentDevice()
    expect(ok).toBe(true)
    expect(mockAuthApi.postDeviceCommand).toHaveBeenCalledWith({
      command: 'PAUSE',
      payload: {},
      sourceDeviceId: 'd-current',
      targetDeviceId: 'd-remote',
    })
    expect(transferReqSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        sourceDeviceId: 'd-remote',
        targetDeviceId: 'd-current',
      }),
    )
    expect(store.remotePlaybackState).toBeNull()
  })

  it('transferPlayback does not proceed if already in progress', async () => {
    const store = useDeviceStore()
    store.transfer.inProgress = true

    await store.transferPlayback('d-target')

    expect(store.transfer.targetDeviceId).toBeNull()
  })

  it('cleanup resets all state', async () => {
    const authStore = useUserAuthStore()
    authStore.setAuthStatus('authenticated')

    mockAuthApi.listDevices.mockResolvedValue([
      {
        deviceId: 'd-current',
        deviceName: 'Current Device',
        deviceType: 'web',
        id: 'dev-1',
        isCurrent: true,
        online: true,
      },
    ])

    const store = useDeviceStore()
    await store.fetchDevices()
    expect(store.devices.length).toBeGreaterThan(0)

    store.cleanup()

    expect(store.devices).toEqual([])
    expect(store.currentDeviceId).toBeNull()
    expect(store.remoteActiveDevice).toBeNull()
    expect(store.transfer.inProgress).toBe(false)
    expect(store.isLeader).toBe(false)
  })
})
