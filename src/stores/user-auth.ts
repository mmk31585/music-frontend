import Cookie from 'js-cookie'
import { defineStore } from 'pinia'
import { v4 as uuidv4 } from 'uuid'
import { computed, ref } from 'vue'

import type { UseRequestConfig } from '@/plugins/client/types'
import type { AuthResponse, LoginPayload, User } from '@/services/api/auth/types'

import { useAuthApi } from '@/services/api/auth'
import { safeLocalStorage } from '@/services/storage'

export type AuthStatus = 'guest' | 'otp_pending' | 'authenticated' | 'expired' | 'blocked'

interface TokenState {
  access_token: string
  refresh_token?: string
}

function createSafeNamespace<T>(key: string) {
  return {
    get: (): null | T => safeLocalStorage.getItem<T>(key),
    remove: (): void => safeLocalStorage.removeItem(key),
    set: (value: T): void => safeLocalStorage.setItem<T>(key, value),
  }
}

function detectDeviceName(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''
  if (ua.includes('Mobile')) return 'Mobile'
  if (ua.includes('Tablet')) return 'Tablet'
  return 'Desktop'
}

export const useUserAuthStore = defineStore('auth', () => {
  const cookieName = 'auth_cookie'
  const tokenCookieName = 'token_cookie'
  const deviceCookieName = 'device_cookie'

  const storage = createSafeNamespace<User>('user_auth')
  const tokenStorage = createSafeNamespace<TokenState>('user_token')
  const deviceStorage = createSafeNamespace<string>('device_id')
  const statusStorage = createSafeNamespace<AuthStatus>('auth_status')

  const user = ref<null | User>(storage.get())
  const state = ref<null | TokenState>(tokenStorage.get())
  const deviceId = ref<null | string>(deviceStorage.get())
  const deviceName = ref(detectDeviceName())
  const authStatus = ref<AuthStatus>(statusStorage.get() ?? 'guest')
  const loading = ref(false)
  const restoreError = ref(false)
  const blockedReason = ref<string | null>(null)

  const isAuthenticated = computed(() => authStatus.value === 'authenticated')
  const isGuest = computed(() => authStatus.value === 'guest')
  const isOtpPending = computed(() => authStatus.value === 'otp_pending')
  const isExpired = computed(() => authStatus.value === 'expired')
  const isBlocked = computed(() => authStatus.value === 'blocked')
  const isAdmin = computed(() => user.value?.role === 'admin')
  const token = computed(() => state.value?.access_token ?? null)
  const device = computed(() => deviceId.value ?? null)
  const isLoading = computed(() => loading.value)

  function setAuthStatus(status: AuthStatus, reason?: string) {
    authStatus.value = status
    blockedReason.value = reason ?? null
    statusStorage.set(status)
  }

  function persistToken(data: TokenState) {
    tokenStorage.set(data)
    Cookie.set(tokenCookieName, JSON.stringify(data), {
      sameSite: 'lax',
      secure: true,
    })
  }

  function persistUser(data: User) {
    storage.set(data)
    Cookie.set(cookieName, JSON.stringify(data), {
      sameSite: 'lax',
      secure: true,
    })
  }

  function persistDeviceId(id: string) {
    deviceStorage.set(id)
    Cookie.set(deviceCookieName, JSON.stringify(id), {
      sameSite: 'lax',
      secure: true,
    })
  }

  function setRefreshToken(refreshToken: string) {
    if (state.value) {
      state.value = { ...state.value, refresh_token: refreshToken }
      persistToken(state.value)
    }
  }

  function clearToken() {
    state.value = null
    tokenStorage.remove()
    Cookie.remove(tokenCookieName)
  }

  function clearUser() {
    user.value = null
    storage.remove()
    Cookie.remove(cookieName)
  }

  function setToken(newToken: string) {
    if (!state.value) {
      state.value = {
        access_token: newToken,
      }
    } else {
      state.value = {
        ...state.value,
        access_token: newToken,
      }
    }

    if (authStatus.value === 'guest') {
      authStatus.value = 'authenticated'
    }

    persistToken(state.value)
  }

  function setSession(payload: { access_token: string; refresh_token?: string; user: User }) {
    const tokenState: TokenState = {
      access_token: payload.access_token,
      refresh_token: payload.refresh_token,
    }

    state.value = tokenState
    user.value = payload.user
    setAuthStatus('authenticated')

    persistToken(tokenState)
    persistUser(payload.user)
  }

  async function login(
    payload: LoginPayload,
    testingOrOptions?: boolean | { rememberMe?: boolean; testing?: boolean },
  ): Promise<User> {
    loading.value = true
    setAuthStatus('otp_pending')

    try {
      const options =
        typeof testingOrOptions === 'boolean'
          ? { testing: testingOrOptions }
          : (testingOrOptions ?? {})

      const config: UseRequestConfig<AuthResponse> = options.testing
        ? { headers: { 'X-Testing': 'true' } }
        : {}

      const response = await useAuthApi().login(payload, config)

      if (!response.access_token) {
        throw new Error('Login failed: no access token received')
      }

      if (!response.user) {
        throw new Error('Login failed: no user data received')
      }

      // Persist rememberMe preference (always store a boolean)
      if (options.rememberMe !== undefined) {
        safeLocalStorage.setItem<boolean>('remember_me', options.rememberMe)
      }

      setSession({
        access_token: response.access_token,
        refresh_token: response.refresh_token,
        user: response.user,
      })

      return response.user
    } finally {
      loading.value = false
    }
  }

  async function me(config: UseRequestConfig<unknown> = {}) {
    loading.value = true

    try {
      const userData = await useAuthApi().me(config)

      user.value = userData
      persistUser(userData)

      return userData
    } finally {
      loading.value = false
    }
  }

  async function logout(): Promise<void> {
    const refreshToken = state.value?.refresh_token

    try {
      if (refreshToken) {
        await useAuthApi().logout({
          refreshToken,
        })
      }
    } catch (error) {
      console.warn('Logout request failed, clearing local session anyway:', error)
    } finally {
      $reset()
    }
  }

  function createDeviceId() {
    if (!device.value) {
      const id = uuidv4()

      deviceId.value = id
      persistDeviceId(id)
    }
  }

  function markBlocked(reason: string | null) {
    setAuthStatus('blocked', reason)
    clearToken()
    clearUser()
  }

  function markExpired() {
    setAuthStatus('expired')
    clearToken()
    clearUser()
  }

  let _readyPromise: null | Promise<void> = null
  let _readyResolve: (() => void) | null = null

  async function restore(): Promise<void> {
    const remembered = safeLocalStorage.getItem<boolean>('remember_me')
    const storedToken = tokenStorage.get()
    const storedUser = storage.get()
    const storedDevice = deviceStorage.get()
    const storedStatus = statusStorage.get()

    // Only restore token if rememberMe was checked, or if we have a token from current session
    if (remembered !== false && storedToken) {
      state.value = storedToken
    } else if (storedToken) {
      // Remember me is off — clear persisted token for next time
      tokenStorage.remove()
    }

    if (storedUser) {
      user.value = storedUser
    }

    if (storedStatus) {
      authStatus.value = storedStatus
    } else if (state.value?.access_token) {
      authStatus.value = 'authenticated'
    }

    if (storedDevice) {
      deviceId.value = storedDevice
    } else {
      createDeviceId()
    }

    if (token.value) {
      loading.value = true

      try {
        await me()
        authStatus.value = 'authenticated'
      } catch (error) {
        console.warn('Failed to restore auth session:', error)
        restoreError.value = true
        $reset()
        authStatus.value = 'guest'
      } finally {
        loading.value = false
      }
    }

    _readyResolve?.()
  }

  /** Returns a promise that resolves when the initial auth restore completes. */
  function ready(): Promise<void> {
    return _readyPromise ?? Promise.resolve()
  }

  function $reset(): void {
    clearUser()
    clearToken()
    setAuthStatus('guest')
  }

  // Set up the ready promise
  _readyPromise = new Promise<void>((resolve) => {
    _readyResolve = resolve
  })

  // Fire restore asynchronously (don't block app mount)
  restore()

  return {
    $reset,
    blockedReason,
    clearToken,
    clearUser,
    createDeviceId,
    device,
    deviceId,
    deviceName,
    entity: state,
    expire: markExpired,
    isAdmin,
    isAuthenticated,
    isBlocked,
    isExpired,
    isGuest,
    isLoading,
    isOtpPending,
    loading: isLoading,
    login,
    logout,
    markBlocked,
    me,
    ready,
    restore,
    restoreError,
    setAuthStatus,
    setRefreshToken,
    setSession,
    setToken,
    status: computed(() => authStatus.value),
    token,
    user,
    markExpired,
  }
})
