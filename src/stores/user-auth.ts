import Cookie from 'js-cookie'
import { defineStore } from 'pinia'
import { v4 as uuidv4 } from 'uuid'
import { computed, ref } from 'vue'

import type { UseRequestConfig } from '@/plugins/client/types'
import type {
  AuthResponse,
  LoginPayload,
  OtpErrorPayload,
  OtpRequestResult,
  OtpVerifyResponse,
  Session,
  User,
} from '@/services/api/auth/types'

import { useAuthApi } from '@/services/api/auth'
import { safeLocalStorage } from '@/services/storage'

export type AuthStatus = 'authenticated' | 'blocked' | 'expired' | 'guest' | 'onboarding' | 'otp_pending'

export type AuthStep = 'otp' | 'phone' | 'username'

export type OtpFlowStep = 'otp' | 'phone' | 'success' | 'username'

interface OtpErrorState {
  code?: OtpErrorPayload['code']
  message?: string
  remainingAttempts?: number
  retryAfter?: number
}

interface OtpRequestState {
  expiresAt: number
  expiresIn: number
  phone: string
  requestId: string
  resendAfter: number
}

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
  const otpStorage = createSafeNamespace<OtpRequestState>('otp_request')
  const otpStepStorage = createSafeNamespace<OtpFlowStep>('otp_step')

  const user = ref<null | User>(storage.get())
  const state = ref<null | TokenState>(tokenStorage.get())
  const deviceId = ref<null | string>(deviceStorage.get())
  const deviceName = ref(detectDeviceName())
  const authStatus = ref<AuthStatus>(statusStorage.get() ?? 'guest')
  const loading = ref(false)
  const restoreError = ref(false)
  const blockedReason = ref<null | string>(null)

  // Phone + OTP flow state
  const otpRequest = ref<null | OtpRequestState>(otpStorage.get())
  const otpStep = ref<OtpFlowStep>(otpStepStorage.get() ?? 'phone')
  const otpCompletionToken = ref<null | string>(null)
  const otpError = ref<null | OtpErrorState>(null)
  const otpLoading = ref(false)
  const otpResendLoading = ref(false)
  const otpResendCountdown = ref(0)
  const step = ref<AuthStep>('phone')
  const inviteCodeRequired = ref(false)

  // Resend countdown timer
  let resendCountdownTimer: null | ReturnType<typeof setInterval> = null

  function startResendCountdown(seconds: number) {
    stopResendCountdown()
    otpResendCountdown.value = seconds
    if (seconds > 0) {
      resendCountdownTimer = setInterval(() => {
        if (otpResendCountdown.value > 0) {
          otpResendCountdown.value--
        } else {
          stopResendCountdown()
        }
      }, 1000)
    }
  }

  function stopResendCountdown() {
    if (resendCountdownTimer) {
      clearInterval(resendCountdownTimer)
      resendCountdownTimer = null
    }
  }

  // Session management state
  const sessions = ref<Session[]>([])
  const sessionsLoading = ref(false)

  const isAuthenticated = computed(() => authStatus.value === 'authenticated')
  const isGuest = computed(() => authStatus.value === 'guest')
  const isOtpPending = computed(() => authStatus.value === 'otp_pending')
  const isExpired = computed(() => authStatus.value === 'expired')
  const isBlocked = computed(() => authStatus.value === 'blocked')
  const isAdmin = computed(() => user.value?.role === 'admin')
  const token = computed(() => state.value?.access_token ?? null)
  const device = computed(() => deviceId.value ?? null)
  const isLoading = computed(() => loading.value)

  // OTP derived state
  const otpIsPhoneStep = computed(() => otpStep.value === 'phone')
  const otpIsOtpStep = computed(() => otpStep.value === 'otp')
  const otpIsSuccess = computed(() => otpStep.value === 'success')
  const otpHasActiveRequest = computed(() => !!otpRequest.value && otpRequest.value.expiresAt > Date.now())
  const otpSecondsRemaining = computed(() => {
    if (otpResendCountdown.value > 0) return otpResendCountdown.value
    if (!otpRequest.value) return 0
    const remaining = Math.ceil((otpRequest.value.expiresAt - Date.now()) / 1000)
    return Math.max(0, remaining)
  })

  const currentSession = computed(() => sessions.value.find((s) => s.isCurrent))
  const otherSessions = computed(() => sessions.value.filter((s) => !s.isCurrent))

  function setAuthStatus(status: AuthStatus, reason?: string) {
    authStatus.value = status
    blockedReason.value = reason ?? null
    statusStorage.set(status)
  }

  function persistToken(data: TokenState) {
    tokenStorage.set(data)
    Cookie.set(tokenCookieName, JSON.stringify(data), {
      expires: 30,
      sameSite: 'lax',
      secure: true,
    })
  }

  function persistUser(data: User) {
    storage.set(data)
    Cookie.set(cookieName, JSON.stringify(data), {
      expires: 30,
      sameSite: 'lax',
      secure: true,
    })
  }

  function persistDeviceId(id: string) {
    deviceStorage.set(id)
    Cookie.set(deviceCookieName, JSON.stringify(id), {
      expires: 365,
      sameSite: 'lax',
      secure: true,
    })
  }

  function persistOtpRequest(data: OtpRequestState) {
    otpRequest.value = data
    otpStorage.set(data)
  }

  function persistOtpStep(step: OtpFlowStep) {
    otpStep.value = step
    otpStepStorage.set(step)
  }

  function clearOtpPersistence() {
    otpRequest.value = null
    otpStep.value = 'phone'
    otpStorage.remove()
    otpStepStorage.remove()
    otpError.value = null
    otpResendCountdown.value = 0
    inviteCodeRequired.value = false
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

  // ---------------- Phone + OTP flow ----------------

  function startOtpFlow() {
    stopResendCountdown()
    otpStep.value = 'phone'
    otpError.value = null
    otpResendCountdown.value = 0
    persistOtpStep('phone')
  }

  async function requestOTP(
    phone: string,
    deviceIdValue: string,
    purpose: 'login' | 'reset' = 'login',
    inviteCodeValue?: string
  ): Promise<OtpRequestResult> {
    otpLoading.value = true
    otpError.value = null
    try {
      const result = await useAuthApi().requestOTP({ deviceId: deviceIdValue, inviteCode: inviteCodeValue, phone, purpose })

      const expiresAt = Date.now() + result.expiresIn * 1000
      const requestState: OtpRequestState = {
        expiresAt,
        expiresIn: result.expiresIn,
        phone,
        requestId: result.requestId,
        resendAfter: result.resendAfter,
      }

      persistOtpRequest(requestState)
      otpRequest.value = requestState
      otpStep.value = 'otp'
      persistOtpStep('otp')

      startResendCountdown(Math.max(0, result.resendAfter))

      return result
    } catch (error) {
      otpError.value = normalizeOtpError(error)
      throw error
    } finally {
      otpLoading.value = false
    }
  }

  async function verifyOTP(
    requestId: string,
    code: string,
    username?: string,
  ): Promise<OtpVerifyResponse> {
    otpLoading.value = true
    otpError.value = null
    try {
      const response = await useAuthApi().verifyOTP({ code, requestId, username })

      if (response.isNewUser || response.requiresCompletion) {
        // New user → set step for username collection
        otpCompletionToken.value = response.completionToken ?? null
        step.value = 'username'
        otpStep.value = 'username'
        persistOtpStep('username')
        return response
      }

      if (!response.access_token || !response.refresh_token || !response.user) {
        throw new Error('Invalid OTP verification response: missing session tokens')
      }

      // Existing user → establish session
      setSession({
        access_token: response.access_token,
        refresh_token: response.refresh_token,
        user: response.user,
      })
      stopResendCountdown()
      clearOtpPersistence()
      setAuthStatus('authenticated')

      return response
    } catch (error) {
      otpError.value = normalizeOtpError(error)
      throw error
    } finally {
      otpLoading.value = false
    }
  }

  async function resendOTP(requestId: string): Promise<OtpRequestResult> {
    otpResendLoading.value = true
    try {
      const result = await useAuthApi().resendOTP({ deviceId: deviceId.value ?? '', requestId })

      const expiresAt = Date.now() + result.expiresIn * 1000
      const requestState: OtpRequestState = {
        expiresAt,
        expiresIn: result.expiresIn,
        phone: otpRequest.value?.phone ?? '',
        requestId: result.requestId,
        resendAfter: result.resendAfter,
      }

      persistOtpRequest(requestState)
      otpRequest.value = requestState
      startResendCountdown(Math.max(0, result.resendAfter))

      return result
    } catch (error) {
      otpError.value = normalizeOtpError(error)
      throw error
    } finally {
      otpResendLoading.value = false
    }
  }

  function changeNumber() {
    stopResendCountdown()
    otpStep.value = 'phone'
    otpError.value = null
    otpResendCountdown.value = 0
    persistOtpStep('phone')
    // Keep the active requestId so the back button does not lose the in-flight OTP.
  }

  function clearOtpFlow() {
    stopResendCountdown()
    clearOtpPersistence()
    otpCompletionToken.value = null
    setAuthStatus('guest')
  }

  async function completeProfile(username: string): Promise<void> {
    if (!otpCompletionToken.value) {
      throw new Error('Missing OTP completion token')
    }
    const result = await useAuthApi().completeOTP({
      completionToken: otpCompletionToken.value,
      username,
    })
    if (!result.access_token || !result.refresh_token || !result.user) {
      throw new Error('Invalid OTP completion response: missing session tokens')
    }
    setSession({
      access_token: result.access_token,
      refresh_token: result.refresh_token,
      user: result.user,
    })
    otpCompletionToken.value = null
    stopResendCountdown()
    clearOtpPersistence()
    setAuthStatus('authenticated')
  }

  function setOtpError(code?: string, message?: string, retryAfter?: number, remainingAttempts?: number) {
    otpError.value = { code, message, remainingAttempts, retryAfter }
  }

  function normalizeOtpError(error: unknown): OtpErrorState {
    // The request factory transforms axios errors into { data, message, ... }
    // (no `response`). Support both that shape and the raw axios error shape.
    const axiosErr = error as {
      data?: unknown
      message?: string
      response?: { data?: unknown; headers?: unknown; status?: number }
    }
    const respData = axiosErr?.response?.data as Record<string, unknown> | undefined
    const payloadData = axiosErr?.data as Record<string, unknown> | undefined
    const data = payloadData ?? respData ?? {}
    const code = (data.code as string) || ''
    const message =
      (data.message as string) || axiosErr?.message || 'خطایی رخ داد. لطفاً دوباره تلاش کنید.'

    // Network error: request never got an HTTP response
    if (!code && !axiosErr?.response && !axiosErr?.data) {
      return {
        code: 'NETWORK_ERROR',
        message: 'خطای شبکه. لطفاً اتصال اینترنت را بررسی کنید',
      }
    }

    let retryAfter: number | undefined
    const headers = axiosErr?.response?.headers as Record<string, unknown> | undefined
    const rawRetryAfter = data.retryAfter ?? headers?.['retry-after']
    if (rawRetryAfter != null) retryAfter = Number(rawRetryAfter) || undefined

    let remainingAttempts: number | undefined
    const rawAttempts = data.remainingAttempts
    if (rawAttempts != null) remainingAttempts = Number(rawAttempts) || undefined

    if (code === 'RATE_LIMITED') {
      return { code: 'RATE_LIMITED', message, retryAfter }
    }

    // Suspended / disabled
    if (code === 'ACCOUNT_SUSPENDED' || code === 'ACCOUNT_DISABLED') {
      return { code, message, remainingAttempts }
    }

    // OTP not found / expired request
    if (code === 'OTP_NOT_FOUND') {
      return { code: 'OTP_NOT_FOUND', message: 'کد تایید نامعتبر یا منقضی شده است', remainingAttempts }
    }

    if (code === 'OTP_EXPIRED') {
      return { code: 'OTP_EXPIRED', message: 'کد تایید منقضی شده است', remainingAttempts }
    }

    if (code === 'OTP_ATTEMPTS_EXCEEDED') {
      return { code: 'OTP_ATTEMPTS_EXCEEDED', message: 'تعداد تلاش‌ها به حدّ مجاز رسید', remainingAttempts }
    }

    if (code === 'OTP_INVALID') {
      return { code: 'OTP_INVALID', message: 'کد تایید نامعتبر است', remainingAttempts }
    }

    if (code === 'INVALID_PHONE') {
      return { code: 'INVALID_PHONE', message: 'شماره تلفن نامعتبر است', remainingAttempts }
    }

    if (code === 'SMS_TEMPORARILY_UNAVAILABLE') {
      return {
        code: 'SMS_TEMPORARILY_UNAVAILABLE',
        message: 'سرویس ارسال پیامک موقتاً در دسترس نیست. لطفاً منتظر بمانید و دوباره تلاش کنید',
        retryAfter,
      }
    }

    if (code === 'INVITE_REQUIRED') {
      return { code: 'INVITE_REQUIRED', message: 'کد دعوت الزامی است', remainingAttempts }
    }

    // Unrecognised code without HTTP response → network error
    if (!code && !axiosErr?.response) {
      return { code: 'NETWORK_ERROR', message: 'خطای شبکه. لطفاً اتصال اینترنت را بررسی کنید' }
    }

    return { code, message, remainingAttempts, retryAfter }
  }

  // ---------------- Session management ----------------

  async function fetchSessions(): Promise<void> {
    sessionsLoading.value = true
    try {
      sessions.value = await useAuthApi().listSessions()
    } finally {
      sessionsLoading.value = false
    }
  }

  async function revokeSession(sessionId: string): Promise<void> {
    // Optimistic removal; roll back on failure.
    const removedIndex = sessions.value.findIndex((s) => s.id === sessionId)
    const removed = removedIndex >= 0 ? sessions.value.splice(removedIndex, 1)[0] : null
    try {
      await useAuthApi().deleteSession(sessionId)
      // Refresh list to stay in sync with server (e.g. isCurrent may change).
      await fetchSessions()
    } catch (error) {
      // Roll back optimistic removal.
      if (removed) {
        sessions.value.splice(removedIndex >= 0 ? removedIndex : sessions.value.length, 0, removed)
      }
      throw error
    }
  }

  async function revokeAllSessions(includeCurrent = false): Promise<void> {
    try {
      await useAuthApi().deleteAllSessions(includeCurrent)
      if (includeCurrent) {
        // Current session revoked → logout.
        storeLogoutCurrent()
      } else {
        sessions.value = []
      }
    } catch (error) {
      throw error
    }
  }

  function storeLogoutCurrent(): void {
    $reset()
    setAuthStatus('guest')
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

  async function loginWithGoogle(idToken: string): Promise<{ isNewUser: boolean; user: User }> {
    loading.value = true
    try {
      const response = await useAuthApi().loginWithGoogle(idToken)
      if (!response.access_token || !response.user) {
        throw new Error('Google login failed: missing session tokens')
      }
      setSession({
        access_token: response.access_token,
        refresh_token: response.refresh_token,
        user: response.user,
      })
      stopResendCountdown()
      clearOtpPersistence()
      setAuthStatus('authenticated')
      return { isNewUser: Boolean(response.isNewUser), user: response.user }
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

  function markBlocked(reason: null | string) {
    setAuthStatus('blocked', reason ?? undefined)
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

    // Resume an in-flight OTP flow after page refresh. Tolerate client clock
    // skew by anchoring to the persisted server deadline (expiresAt).
    const storedOtp = otpStorage.get()
    const storedOtpStep = otpStepStorage.get()
    if (storedOtp && storedOtp.expiresAt > Date.now()) {
      otpRequest.value = storedOtp
      otpStep.value = storedOtpStep ?? 'otp'
      otpResendCountdown.value = Math.max(0, storedOtp.resendAfter)
    } else if (storedOtp) {
      // Expired request — clear it
      clearOtpPersistence()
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
    clearOtpPersistence()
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
    changeNumber,
    clearOtpFlow,
    clearOtpPersistence,
    clearToken,
    clearUser,
    completeProfile,
    createDeviceId,
    currentSession,
    device,
    deviceId,
    deviceName,
    entity: state,
    expire: markExpired,
    fetchSessions,
    inviteCodeRequired,
    isAdmin,
    isAuthenticated,
    isBlocked,
    isExpired,
    isGuest,
    isLoading,
    isOtpOtpStep: otpIsOtpStep,
    isOtpPending,
    isOtpPhoneStep: otpIsPhoneStep,
    isOtpSuccess: otpIsSuccess,
    loading: isLoading,
    login,
    loginWithGoogle,
    logout,
    markBlocked,
    markExpired,
    me,
    normalizeOtpError,
    otherSessions,
    otpError,
    otpHasActiveRequest,
    otpLoading,
    otpRequest,
    otpResendCountdown,
    otpResendLoading,
    otpSecondsRemaining,
    otpStep,
    ready,
    requestOTP,
    resendOTP,
    restore,
    restoreError,
    revokeAllSessions,
    revokeSession,
    sessions,
    sessionsLoading,
    setAuthStatus,
    setOtpError,
    setRefreshToken,
    setSession,
    setToken,
    startOtpFlow,
    status: computed(() => authStatus.value),
    token,
    user,
    verifyOTP,
  }
})
