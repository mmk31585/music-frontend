import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAuth } from '@/composables/auth/useAuth'

const mockRouterPush = vi.fn()
const mockToastAdd = vi.fn()

vi.mock('vue-router', () => ({
  useRoute: () => ({
    query: {},
  }),
  useRouter: () => ({
    push: mockRouterPush,
  }),
}))

vi.mock('primevue/usetoast', () => ({
  useToast: () => ({
    add: mockToastAdd,
  }),
}))

vi.mock('@/services/api/auth', () => {
  const registerMock = vi.fn().mockResolvedValue({
    access_token: 'access-123',
    refresh_token: 'refresh-456',
    user: {
      display_name: 'Test User',
      email: 'test@example.com',
      id: 'user-1',
      username: 'testuser',
    },
  })
  return {
    useAuthApi: () => ({
      register: registerMock,
    }),
  }
})

vi.mock('@/services/storage', () => ({
  safeLocalStorage: {
    getItem: vi.fn().mockReturnValue(null),
    removeItem: vi.fn(),
    setItem: vi.fn(),
  },
}))

vi.mock('js-cookie', () => ({
  default: {
    get: vi.fn().mockReturnValue(null),
    remove: vi.fn(),
    set: vi.fn(),
  },
}))

vi.mock('uuid', () => ({
  v4: () => 'mocked-uuid-1234',
}))

describe('useAuth', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockRouterPush.mockReset()
    mockToastAdd.mockReset()
  })

  it('login calls store.login and navigates to home', async () => {
    // Mock the store's login to succeed
    const store = useAuth().store
    vi.spyOn(store, 'login').mockResolvedValue({ id: 'user-1' } as any)

    const auth = useAuth()
    await auth.login('test@example.com', 'password123')

    expect(store.login).toHaveBeenCalledWith({ email: 'test@example.com', password: 'password123' })
    expect(mockRouterPush).toHaveBeenCalledWith({ name: 'app.home' })
    expect(mockToastAdd).toHaveBeenCalled()
  })

  it('login shows error toast on failure', async () => {
    const store = useAuth().store
    vi.spyOn(store, 'login').mockRejectedValue(new Error('Invalid credentials'))

    const auth = useAuth()
    await expect(auth.login('test@example.com', 'wrong')).rejects.toThrow('Invalid credentials')
    expect(mockToastAdd).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }))
  })

  it('register creates account and navigates to onboarding', async () => {
    const auth = useAuth()
    const store = auth.store
    vi.spyOn(store, 'setSession').mockImplementation(() => {})

    await auth.register({
      displayName: 'New User',
      email: 'new@example.com',
      inviteCode: 'TEST-INVITE',
      password: 'SecurePass1!',
      username: 'newuser',
    })

    expect(store.setSession).toHaveBeenCalled()
    expect(mockRouterPush).toHaveBeenCalledWith({ name: 'onboarding.genres' })
    expect(mockToastAdd).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }))
  })

  it('register shows error toast on failure', async () => {
    const authModule = await import('@/services/api/auth')
    ;(authModule.useAuthApi().register as any).mockRejectedValueOnce(
      new Error('Email already exists'),
    )

    const auth = useAuth()
    const store = auth.store
    vi.spyOn(store, 'setSession')

    await expect(
      auth.register({
        displayName: 'Fail User',
        email: 'exists@example.com',
        inviteCode: 'TEST-INVITE',
        password: 'pass123',
        username: 'failuser',
      }),
    ).rejects.toThrow('Email already exists')

    expect(store.setSession).not.toHaveBeenCalled()
    expect(mockToastAdd).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }))
  })

  it('logout navigates to login page', async () => {
    const auth = useAuth()
    const store = auth.store
    vi.spyOn(store, 'logout').mockResolvedValue(undefined as any)
    vi.spyOn(store, '$reset').mockImplementation(() => {})

    await auth.logout()
    expect(mockRouterPush).toHaveBeenCalledWith({ name: 'auth' })
  })

  it('logout resets store on failure', async () => {
    const auth = useAuth()
    const store = auth.store
    vi.spyOn(store, 'logout').mockRejectedValue(new Error('Network error'))
    vi.spyOn(store, '$reset').mockImplementation(() => {})

    await auth.logout()
    expect(store.$reset).toHaveBeenCalled()
    expect(mockRouterPush).toHaveBeenCalledWith({ name: 'auth' })
  })
})
