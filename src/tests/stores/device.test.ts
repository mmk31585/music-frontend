import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { wsClient } from '@/services/socket'
import { useDeviceStore } from '@/stores/device'
import { useUserAuthStore } from '@/stores/user-auth'

const mockAuthApi = {
  getWsTicket: vi.fn(),
  listDevices: vi.fn(),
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
    polling: false,
    reconnect: vi.fn(),
    send: vi.fn(),
    subscribe: vi.fn(),
    unsubscribe: vi.fn(),
  },
}))

describe('device store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.resetAllMocks()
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

  it('fetchDevices populates device list and sets current', async () => {
    const authStore = useUserAuthStore()
    authStore.$reset()
    authStore.setAuthStatus('authenticated')

    mockAuthApi.listDevices.mockResolvedValue([
      {
        deviceId: 'd1',
        deviceName: 'Chrome Desktop',
        deviceType: 'web',
        id: 'dev-1',
        isCurrent: true,
        lastUsedAt: '2026-01-01T00:00:00Z',
        online: true,
      },
      {
        deviceId: 'd2',
        deviceName: 'Safari Mobile',
        deviceType: 'phone',
        id: 'dev-2',
        isCurrent: false,
        lastUsedAt: '2026-01-02T00:00:00Z',
        online: true,
      },
    ])

    const store = useDeviceStore()
    await store.fetchDevices()

    expect(store.devices).toHaveLength(2)
    expect(store.currentDeviceId).toBe('d1')
    expect(store.hasOtherDevices).toBe(true)
    expect(store.otherDevices).toHaveLength(1)
    expect(store.otherDevices[0]?.deviceId).toBe('d2')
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

    expect(mockAuthApi.registerDevice).toHaveBeenCalledWith({
      deviceId: 'd-new',
      deviceName: 'New Device',
      deviceType: 'web',
    })
    expect(store.currentDeviceId).toBe('d-new')
  })

  it('revokeDevice calls API and refreshes list', async () => {
    const authStore = useUserAuthStore()
    authStore.setAuthStatus('authenticated')

    mockAuthApi.revokeDevice.mockResolvedValue(undefined)
    mockAuthApi.listDevices.mockResolvedValue([])

    const store = useDeviceStore()
    await store.revokeDevice('d-old')

    expect(mockAuthApi.revokeDevice).toHaveBeenCalledWith('d-old')
    expect(mockAuthApi.listDevices).toHaveBeenCalled()
  })

  it('revokeAllDevices calls API and refreshes list', async () => {
    const authStore = useUserAuthStore()
    authStore.setAuthStatus('authenticated')

    mockAuthApi.revokeAllDevices.mockResolvedValue({ revoked: 2 })
    mockAuthApi.listDevices.mockResolvedValue([])

    const store = useDeviceStore()
    await store.revokeAllDevices()

    expect(mockAuthApi.revokeAllDevices).toHaveBeenCalled()
    expect(mockAuthApi.listDevices).toHaveBeenCalled()
  })

  it('transferPlayback fails fast when WebSocket is disconnected', async () => {
    const authStore = useUserAuthStore()
    authStore.setAuthStatus('authenticated')

    const store = useDeviceStore()
    store.currentDeviceId = 'd-current'
    store.wsConnected = false

    await expect(store.transferPlayback('d-target')).rejects.toThrow(
      'اتصال زنده (WebSocket) برقرار نیست',
    )
    expect(store.transfer.inProgress).toBe(false)
    expect(wsClient.send).not.toHaveBeenCalled()
  })

  it('transferPlayback sends transferId and snapshot and stays inProgress until ACK', async () => {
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
    // Local currentDeviceId must NOT change optimistically before target ACK
    expect(store.currentDeviceId).toBe('d-current')
    expect(wsClient.send).toHaveBeenCalledWith('device.transfer', {
      snapshot: null,
      sourceDeviceId: 'd-current',
      targetDeviceId: 'd-target',
      timestamp: expect.any(Number),
      transferId: expect.any(String),
      version: expect.any(Number),
    })

    // Cleanup settles the pending promise so no open timer leaks
    store.cleanup()
    await expect(transferPromise).rejects.toThrow()
  })

  it('transferPlayback does not proceed if already in progress', async () => {
    const store = useDeviceStore()
    store.transfer.inProgress = true

    await store.transferPlayback('d-target')

    expect(store.transfer.targetDeviceId).toBeNull()
  })

  it('remote active device is detected from device list', async () => {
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
      {
        deviceId: 'd-remote',
        deviceName: 'Remote Device',
        deviceType: 'phone',
        id: 'dev-2',
        isCurrent: false,
        online: true,
      },
    ])

    const store = useDeviceStore()
    await store.fetchDevices()

    expect(store.remoteActiveDevice?.deviceId).toBe('d-remote')
    expect(store.remoteActiveDevice?.deviceName).toBe('Remote Device')
  })

  it('no remote active device when none found', async () => {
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

    expect(store.remoteActiveDevice).toBeNull()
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
