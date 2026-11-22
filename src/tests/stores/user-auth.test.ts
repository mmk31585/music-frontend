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

  it('initializes unauthenticated', () => {
    const store = useUserAuthStore()
    expect(store.isAuthenticated).toBe(false)
    expect(store.token).toBeNull()
    expect(store.user).toBeNull()
  })

  it('setSession marks authenticated and stores user', () => {
    const store = useUserAuthStore()
    store.setSession({
      access_token: 'access-123',
      refresh_token: 'refresh-123',
      user: { email: 'a@b.com', id: 'u1', role: 'listener', username: 'alice' },
    })
    expect(store.isAuthenticated).toBe(true)
    expect(store.token).toBe('access-123')
    expect(store.user?.id).toBe('u1')
  })

  it('clearToken clears authentication state', () => {
    const store = useUserAuthStore()
    store.setSession({
      access_token: 'access-123',
      user: { email: 'a@b.com', id: 'u1', role: 'listener', username: 'alice' },
    })
    store.clearToken()
    expect(store.isAuthenticated).toBe(false)
    expect(store.token).toBeNull()
  })

  it('clearUser clears user but keeps token', () => {
    const store = useUserAuthStore()
    store.setSession({
      access_token: 'access-123',
      user: { email: 'a@b.com', id: 'u1', role: 'listener', username: 'alice' },
    })
    store.clearUser()
    expect(store.user).toBeNull()
    expect(store.token).toBe('access-123')
  })

  it('$reset clears everything', () => {
    const store = useUserAuthStore()
    store.setSession({
      access_token: 'access-123',
      user: { email: 'a@b.com', id: 'u1', role: 'listener', username: 'alice' },
    })
    store.$reset()
    expect(store.isAuthenticated).toBe(false)
    expect(store.token).toBeNull()
    expect(store.user).toBeNull()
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
