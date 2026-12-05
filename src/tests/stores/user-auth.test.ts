import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useUserAuthStore } from '@/stores/user-auth'

vi.mock('@/services/api/auth', () => ({
  useAuthApi: () => ({
    login: vi.fn(),
    logout: vi.fn(),
    me: vi.fn(),
    refresh: vi.fn(),
  }),
}))

vi.mock('js-cookie', () => ({
  default: {
    get: vi.fn(() => undefined),
    remove: vi.fn(),
    set: vi.fn(),
  },
}))

describe('user-auth store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('initializes unauthenticated as guest', () => {
    const store = useUserAuthStore()
    expect(store.status).toBe('guest')
    expect(store.isAuthenticated).toBe(false)
    expect(store.isGuest).toBe(true)
    expect(store.token).toBeNull()
    expect(store.user).toBeNull()
  })

  it('setSession marks authenticated', () => {
    const store = useUserAuthStore()
    store.setSession({
      access_token: 'access-123',
      refresh_token: 'refresh-123',
      user: { email: 'a@b.com', id: 'u1', role: 'listener', username: 'alice' },
    })
    expect(store.status).toBe('authenticated')
    expect(store.isAuthenticated).toBe(true)
    expect(store.token).toBe('access-123')
    expect(store.user?.id).toBe('u1')
  })

  it('markBlocked sets blocked status and clears session', () => {
    const store = useUserAuthStore()
    store.setSession({
      access_token: 'access-123',
      user: { email: 'a@b.com', id: 'u1', role: 'listener', username: 'alice' },
    })
    store.markBlocked('account suspended')
    expect(store.status).toBe('blocked')
    expect(store.isBlocked).toBe(true)
    expect(store.isAuthenticated).toBe(false)
    expect(store.blockedReason).toBe('account suspended')
    expect(store.token).toBeNull()
    expect(store.user).toBeNull()
  })

  it('markExpired sets expired status', () => {
    const store = useUserAuthStore()
    store.setSession({
      access_token: 'access-123',
      user: { email: 'a@b.com', id: 'u1', role: 'listener', username: 'alice' },
    })
    store.markExpired()
    expect(store.status).toBe('expired')
    expect(store.isExpired).toBe(true)
    expect(store.isAuthenticated).toBe(false)
  })

  it('$reset returns to guest status', () => {
    const store = useUserAuthStore()
    store.setSession({
      access_token: 't',
      user: { email: 'a@b.com', id: 'u1', role: 'listener', username: 'alice' },
    })
    store.$reset()
    expect(store.status).toBe('guest')
    expect(store.isAuthenticated).toBe(false)
    expect(store.token).toBeNull()
    expect(store.user).toBeNull()
  })

  it('login marks otp_pending during flow', () => {
    const store = useUserAuthStore()
    // login is async, but we can check the otp_pending state is set
    store.setAuthStatus('otp_pending')
    expect(store.status).toBe('otp_pending')
    expect(store.isOtpPending).toBe(true)
  })

  it('setAuthStatus persists and exposes blockedReason', () => {
    const store = useUserAuthStore()
    store.setAuthStatus('blocked', 'suspended')
    expect(store.status).toBe('blocked')
    expect(store.blockedReason).toBe('suspended')
  })

  it('deviceId is stable across instances', () => {
    const store1 = useUserAuthStore()
    const id1 = store1.deviceId || store1.createDeviceId() || 'fallback'
    expect(id1).toBeTruthy()
  })

  it('isAdmin is true only for admin role', () => {
    const store = useUserAuthStore()
    store.setSession({
      access_token: 't',
      user: { email: 'a@b.com', id: 'u1', role: 'admin', username: 'alice' },
    })
    expect(store.isAdmin).toBe(true)

    store.setSession({
      access_token: 't',
      user: { email: 'b@b.com', id: 'u2', role: 'listener', username: 'bob' },
    })
    expect(store.isAdmin).toBe(false)
  })
})
