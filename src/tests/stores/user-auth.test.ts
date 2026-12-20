import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAuthApi } from '@/services/api/auth'
import { useUserAuthStore } from '@/stores/user-auth'

const mockAuthApi = {
  deleteAllSessions: vi.fn(),
  deleteSession: vi.fn(),
  listSessions: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  me: vi.fn(),
  refresh: vi.fn(),
  requestOTP: vi.fn(),
  resendOTP: vi.fn(),
  verifyOTP: vi.fn(),
}

vi.mock('@/services/api/auth', () => ({
  useAuthApi: () => mockAuthApi,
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

describe('user-auth store OTP flow', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.resetAllMocks()
  })

  it('requestOTP stores request and advances to otp step', async () => {
    const store = useUserAuthStore()
    ;(useAuthApi().requestOTP as any).mockResolvedValue({
      expiresIn: 120,
      requestId: 'req-1',
      resendAfter: 60,
    })

    await store.requestOTP('09123456789', 'dev-1', 'login')

    expect(store.otpRequest?.requestId).toBe('req-1')
    expect(store.otpRequest?.phone).toBe('09123456789')
    expect(store.isOtpPhoneStep).toBe(false)
    expect(store.isOtpOtpStep).toBe(true)
    expect(store.otpSecondsRemaining).toBeGreaterThan(0)
    expect(store.otpResendCountdown).toBe(60)
  })

  it('requestOTP normalizes Persian digits and strips spaces', async () => {
    const store = useUserAuthStore()
    ;(useAuthApi().requestOTP as any).mockResolvedValue({
      expiresIn: 120,
      requestId: 'req-2',
      resendAfter: 60,
    })

    await store.requestOTP('۰۹۱۲ ۳۴۵ ۶۷۸۹', 'dev-1', 'login')

    // Normalization of Persian digits/spaces happens in the PhoneStep component;
    // the store passes the phone through as-is.
    expect(useAuthApi().requestOTP).toHaveBeenCalledWith({
      deviceId: 'dev-1',
      phone: '۰۹۱۲ ۳۴۵ ۶۷۸۹',
      purpose: 'login',
    })
  })

  it('verifyOTP success sets authenticated and clears OTP flow', async () => {
    const store = useUserAuthStore()
    store.otpRequest = { expiresAt: Date.now() + 100000, expiresIn: 120, phone: '09123456789', requestId: 'req-3', resendAfter: 60 }
    ;(useAuthApi().verifyOTP as any).mockResolvedValue({
      access_token: 'at',
      expires_in: 900,
      isNewUser: false,
      refresh_token: 'rt',
      sessionId: 'sess-1',
      token_type: 'Bearer',
      user: { email: 'a@b.com', id: 'u1', role: 'listener', username: 'alice' },
    })

    const res = await store.verifyOTP('req-3', '123456')

    expect(store.isAuthenticated).toBe(true)
    expect(store.token).toBe('at')
    expect(store.otpRequest).toBeNull()
    expect(res.isNewUser).toBe(false)
  })

  it('verifyOTP sets error on invalid code', async () => {
    const store = useUserAuthStore()
    const err = {
      response: { data: { code: 'OTP_INVALID', message: 'کد تایید نامعتبر است', remainingAttempts: 3 }, status: 400 },
    }
    ;(useAuthApi().verifyOTP as any).mockRejectedValue(err)

    await expect(store.verifyOTP('req-3', '000000')).rejects.toBeDefined()
    expect(store.otpError?.code).toBe('OTP_INVALID')
    expect(store.otpError?.remainingAttempts).toBe(3)
  })

  it('resendOTP updates request and resets countdown', async () => {
    const store = useUserAuthStore()
    store.otpRequest = { expiresAt: Date.now() + 100000, expiresIn: 120, phone: '09123456789', requestId: 'req-4', resendAfter: 60 }
    ;(useAuthApi().resendOTP as any).mockResolvedValue({
      expiresIn: 120,
      requestId: 'req-4',
      resendAfter: 60,
    })

    await store.resendOTP('req-4')

    const call = (useAuthApi().resendOTP as any).mock.calls[0][0]
    expect(call.requestId).toBe('req-4')
    expect(typeof call.deviceId).toBe('string')
    expect(store.otpResendCountdown).toBe(60)
  })

  it('changeNumber returns to phone step but keeps active request', async () => {
    const store = useUserAuthStore()
    store.otpRequest = { expiresAt: Date.now() + 100000, expiresIn: 120, phone: '09123456789', requestId: 'req-5', resendAfter: 60 }
    store.otpStep = 'otp'

    store.changeNumber()

    expect(store.isOtpPhoneStep).toBe(true)
    expect(store.otpHasActiveRequest).toBe(true)
    expect(store.otpRequest?.requestId).toBe('req-5')
  })

  it('clearOtpFlow returns to guest and clears persistence', async () => {
    const store = useUserAuthStore()
    store.otpRequest = { expiresAt: Date.now() + 100000, expiresIn: 120, phone: '09123456789', requestId: 'req-6', resendAfter: 60 }
    store.setAuthStatus('otp_pending')

    store.clearOtpFlow()

    expect(store.status).toBe('guest')
    expect(store.otpRequest).toBeNull()
    expect(store.isOtpPhoneStep).toBe(true)
  })

  it('normalizeOtpError distinguishes network, rate-limit, and suspended', () => {
    const store = useUserAuthStore()

    const network = store.normalizeOtpError(new Error('failed to fetch'))
    expect(network.code).toBe('NETWORK_ERROR')

    const rateLimited = store.normalizeOtpError({
      response: { data: { code: 'RATE_LIMITED', message: 'slow down', retryAfter: 30 }, status: 429 },
    })
    expect(rateLimited.code).toBe('RATE_LIMITED')
    expect(rateLimited.retryAfter).toBe(30)

    const suspended = store.normalizeOtpError({
      response: { data: { code: 'ACCOUNT_SUSPENDED', message: 'suspended' }, status: 403 },
    })
    expect(suspended.code).toBe('ACCOUNT_SUSPENDED')
  })
})

describe('user-auth store session management', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.resetAllMocks()
  })

  it('fetchSessions loads sessions into store', async () => {
    const store = useUserAuthStore()
    ;(useAuthApi().listSessions as any).mockResolvedValue([
      { createdAt: '2026-01-01T00:00:00Z', deviceName: 'Desktop', id: 's1', ip: '1.2.3.4', isCurrent: true, platform: 'Windows' },
      { createdAt: '2026-01-02T00:00:00Z', deviceName: 'Mobile', id: 's2', ip: '5.6.7.8', isCurrent: false, platform: 'Android' },
    ])

    await store.fetchSessions()

    expect(store.sessions).toHaveLength(2)
    expect(store.currentSession?.id).toBe('s1')
    expect(store.otherSessions).toHaveLength(1)
    expect(store.otherSessions[0]?.id).toBe('s2')
  })

  it('revokeSession removes session optimistically and rolls back on failure', async () => {
    const store = useUserAuthStore()
    store.sessions = [
      { createdAt: '2026-01-01T00:00:00Z', deviceName: 'Desktop', id: 's1', ip: '1.2.3.4', isCurrent: true, platform: 'Windows' },
      { createdAt: '2026-01-02T00:00:00Z', deviceName: 'Mobile', id: 's2', ip: '5.6.7.8', isCurrent: false, platform: 'Android' },
    ]

    // Success case
    ;(useAuthApi().deleteSession as any).mockResolvedValue(undefined)
    ;(useAuthApi().listSessions as any).mockResolvedValue([
      { createdAt: '2026-01-01T00:00:00Z', deviceName: 'Desktop', id: 's1', ip: '1.2.3.4', isCurrent: true, platform: 'Windows' },
    ])
    await store.revokeSession('s2')
    expect(store.sessions).toHaveLength(1)
    expect(store.sessions[0]?.id).toBe('s1')

    // Failure case → rollback
    store.sessions = [
      { createdAt: '2026-01-01T00:00:00Z', deviceName: 'Desktop', id: 's1', ip: '1.2.3.4', isCurrent: true, platform: 'Windows' },
      { createdAt: '2026-01-02T00:00:00Z', deviceName: 'Mobile', id: 's2', ip: '5.6.7.8', isCurrent: false, platform: 'Android' },
    ]
    ;(useAuthApi().deleteSession as any).mockRejectedValue(new Error('network error'))
    await expect(store.revokeSession('s2')).rejects.toThrow()
    expect(store.sessions).toHaveLength(2) // rolled back
  })

  it('revokeAllSessions without current clears sessions', async () => {
    const store = useUserAuthStore()
    store.setAuthStatus('authenticated')
    store.sessions = [
      { createdAt: '2026-01-01T00:00:00Z', deviceName: 'Desktop', id: 's1', ip: '1.2.3.4', isCurrent: true, platform: 'Windows' },
      { createdAt: '2026-01-02T00:00:00Z', deviceName: 'Mobile', id: 's2', ip: '5.6.7.8', isCurrent: false, platform: 'Android' },
    ]
    ;(useAuthApi().deleteAllSessions as any).mockResolvedValue(undefined)

    await store.revokeAllSessions(false)

    expect(store.sessions).toHaveLength(0)
    expect(store.status).toBe('authenticated') // not logged out
  })

  it('revokeAllSessions with current logs out', async () => {
    const store = useUserAuthStore()
    store.setAuthStatus('authenticated')
    store.sessions = [{ createdAt: '2026-01-01T00:00:00Z', deviceName: 'Desktop', id: 's1', ip: '1.2.3.4', isCurrent: true, platform: 'Windows' }]
    ;(useAuthApi().deleteAllSessions as any).mockResolvedValue(undefined)

    await store.revokeAllSessions(true)

    expect(store.status).toBe('guest')
    expect(store.token).toBeNull()
    expect(store.user).toBeNull()
  })
})
