import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { AuthApiRoutes } from './enums'
import {
  type AdminUser,
  type AdminUserListResponse,
  AdminUserSchema,
  type AdminUserUpdatePayload,
  type AuthProviderView,
  type AuthResponse,
  AuthResponseSchema,
  type CurrentUserResponse,
  CurrentUserResponseSchema,
  type DeletionRequest,
  type DeletionRequestPayload,
  DeletionRequestSchema,
  type Device,
  type DeviceRegisterRequest,
  type DeviceResponse,
  DeviceResponseSchema,
  type DevicesListResponse,
  DevicesListResponseSchema,
  type GoogleAuthResponse,
  GoogleAuthResponseSchema,
  type _ListSessionsResponse as ListSessionsResponse,
  type LoginPayload,
  type LogoutPayload,
  type OtpCompletePayload,
  type OtpRequestPayload,
  type OtpRequestResult,
  OtpRequestResultSchema,
  type OtpResendPayload,
  type OtpVerifyPayload,
  type OtpVerifyResponse,
  OtpVerifyResponseSchema,
  type PhoneChangeCompleteResult,
  PhoneChangeCompleteSchema,
  type PhoneChangeOtpStepResult,
  PhoneChangeOtpStepSchema,
  type PhoneChangeStartPayload,
  type PhoneChangeVerifyPayload,
  type RegisterPayload,
  type RevokeAllDevicesResponse,
  RevokeAllDevicesResponseSchema,
  type Session,
  SessionSchema,
  type WsTicketResponse,
  WsTicketResponseSchema,
} from './types'

export const useAuthApi = () => {
  /**
   * @deprecated Legacy email/password login — backend uses Phone+OTP (`/auth/otp/*`) and Google OAuth (`/auth/google`).
   */
  const login = async (payload: LoginPayload, config?: UseRequestConfig<AuthResponse>) => {
    return useRequest<AuthResponse>(
      AuthApiRoutes.LOGIN,
      {
        data: payload,
        method: 'POST',
      },
      {
        schema: AuthResponseSchema,
        ...config,
      },
    )
  }

  const loginWithGoogle = async (
    idToken: string,
    config?: UseRequestConfig<GoogleAuthResponse>,
  ): Promise<GoogleAuthResponse> => {
    return useRequest<GoogleAuthResponse>(
      AuthApiRoutes.GOOGLE_LOGIN,
      {
        data: { id_token: idToken },
        method: 'POST',
      },
      {
        schema: GoogleAuthResponseSchema,
        ...config,
      },
    )
  }

  const listAuthProviders = async (
    config?: UseRequestConfig<{ providers: AuthProviderView[] }>,
  ): Promise<AuthProviderView[]> => {
    const raw = await useRequest<{ providers: AuthProviderView[] }>(
      AuthApiRoutes.AUTH_PROVIDERS,
      { method: 'GET' },
      { silent: true, ...config },
    )
    return raw?.providers ?? []
  }

  const linkGoogle = async (idToken: string): Promise<void> => {
    await useRequest<void>(
      AuthApiRoutes.AUTH_PROVIDER_GOOGLE_LINK,
      {
        data: { id_token: idToken },
        method: 'POST',
      },
    )
  }

  const unlinkGoogle = async (): Promise<void> => {
    await useRequest<void>(
      AuthApiRoutes.AUTH_PROVIDER_GOOGLE,
      { method: 'DELETE' },
    )
  }

  /**
   * @deprecated Legacy email/password registration — backend uses Phone+OTP (`/auth/otp/*`) and Google OAuth (`/auth/google`).
   */
  const register = async (payload: RegisterPayload, config?: UseRequestConfig<AuthResponse>) => {
    return useRequest<AuthResponse>(
      AuthApiRoutes.REGISTER,
      {
        data: payload,
        method: 'POST',
      },
      {
        schema: AuthResponseSchema,
        ...config,
      },
    )
  }

  const refresh = async (refreshToken: string, config?: UseRequestConfig<AuthResponse>) => {
    return useRequest<AuthResponse>(
      AuthApiRoutes.REFRESH,
      {
        data: { refreshToken },
        method: 'POST',
      },
      {
        schema: AuthResponseSchema,
        ...config,
      },
    )
  }

  const logout = async (payload: LogoutPayload, config?: UseRequestConfig<any>) => {
    return useRequest(
      AuthApiRoutes.LOGOUT,
      {
        data: payload,
        method: 'POST',
      },
      {
        ...config,
      },
    )
  }

  const me = async (config?: UseRequestConfig<CurrentUserResponse>) => {
    return useRequest<CurrentUserResponse>(
      AuthApiRoutes.ME,
      {
        method: 'GET',
      },
      {
        schema: CurrentUserResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  // ---------------- Phone + OTP ----------------

  const requestOTP = async (
    payload: OtpRequestPayload,
    config?: UseRequestConfig<OtpRequestResult>,
  ): Promise<OtpRequestResult> => {
    return useRequest<OtpRequestResult>(
      AuthApiRoutes.OTP_REQUEST,
      {
        data: payload,
        method: 'POST',
      },
      {
        schema: OtpRequestResultSchema,
        ...config,
      },
    )
  }

  const verifyOTP = async (
    payload: OtpVerifyPayload,
    config?: UseRequestConfig<OtpVerifyResponse>,
  ): Promise<OtpVerifyResponse> => {
    return useRequest<OtpVerifyResponse>(
      AuthApiRoutes.OTP_VERIFY,
      {
        data: payload,
        method: 'POST',
      },
      {
        schema: OtpVerifyResponseSchema,
        ...config,
      },
    )
  }

  const resendOTP = async (
    payload: OtpResendPayload,
    config?: UseRequestConfig<OtpRequestResult>,
  ): Promise<OtpRequestResult> => {
    return useRequest<OtpRequestResult>(
      AuthApiRoutes.OTP_RESEND,
      {
        data: payload,
        method: 'POST',
      },
      {
        schema: OtpRequestResultSchema,
        ...config,
      },
    )
  }

  const completeOTP = async (
    payload: OtpCompletePayload,
    config?: UseRequestConfig<OtpVerifyResponse>,
  ): Promise<OtpVerifyResponse> => {
    return useRequest<OtpVerifyResponse>(
      AuthApiRoutes.OTP_COMPLETE,
      {
        data: payload,
        method: 'POST',
      },
      {
        schema: OtpVerifyResponseSchema,
        ...config,
      },
    )
  }

  // ==================== SESSIONS ====================

  const listSessions = async (
    config?: UseRequestConfig<ListSessionsResponse>,
  ): Promise<Session[]> => {
    return useRequest<Session, true>(
      AuthApiRoutes.SESSIONS,
      { method: 'GET' },
      {
        schema: SessionSchema,
        silent: true,
        ...config,
      },
    )
  }

  const deleteSession = async (sessionId: string): Promise<void> => {
    await useRequest<void>(
      AuthApiRoutes.SESSION_BY_ID.replace(':id', String(sessionId)),
      { method: 'DELETE' },
    )
  }

  const deleteAllSessions = async (includeCurrent = false): Promise<void> => {
    await useRequest<void>(
      AuthApiRoutes.SESSIONS,
      {
        method: 'DELETE',
        params: { include_current: String(includeCurrent) },
      },
    )
  }

  // ==================== DEVICES ====================

  const registerDevice = async (
    payload: DeviceRegisterRequest,
    config?: UseRequestConfig<DeviceResponse>,
  ): Promise<DeviceResponse> => {
    return useRequest<DeviceResponse>(
      AuthApiRoutes.DEVICES,
      {
        data: payload,
        method: 'POST',
      },
      {
        schema: DeviceResponseSchema,
        ...config,
      },
    )
  }

  const listDevices = async (
    config?: UseRequestConfig<DevicesListResponse>,
  ): Promise<Device[]> => {
    return useRequest<DevicesListResponse>(
      AuthApiRoutes.DEVICES,
      { method: 'GET' },
      {
        schema: DevicesListResponseSchema,
        silent: true,
        ...config,
      },
    ).then((r) => r.devices ?? [])
  }

  const revokeDevice = async (deviceId: string): Promise<void> => {
    await useRequest<void>(
      AuthApiRoutes.DEVICE_REVOKE,
      {
        data: { deviceId },
        method: 'POST',
      },
    )
  }

  const revokeAllDevices = async (): Promise<RevokeAllDevicesResponse> => {
    return useRequest<RevokeAllDevicesResponse>(
      AuthApiRoutes.DEVICE_REVOKE_ALL,
      { method: 'POST' },
      {
        schema: RevokeAllDevicesResponseSchema,
      },
    )
  }

  const getWsTicket = async (
    config?: UseRequestConfig<WsTicketResponse>,
  ): Promise<WsTicketResponse> => {
    return useRequest<WsTicketResponse>(
      AuthApiRoutes.WS_TICKET,
      { method: 'POST' },
      {
        schema: WsTicketResponseSchema,
        ...config,
      },
    )
  }

  // ==================== ADMIN USERS ====================

  const adminListUsers = async (
    params?: Record<string, any>,
    config?: UseRequestConfig<AdminUserListResponse>,
  ) => {
    return useRequest<AdminUserListResponse>(
      AuthApiRoutes.ADMIN_USERS,
      {
        method: 'GET',
        params,
      },
      {
        schema: AdminUserSchema,
        silent: true,
        ...config,
      },
    )
  }

  const adminGetUser = async (id: string, config?: UseRequestConfig<AdminUser>) => {
    return useRequest<AdminUser>(
      AuthApiRoutes.ADMIN_USER.replace(':id', String(id)),
      { method: 'GET' },
      {
        schema: AdminUserSchema,
        silent: true,
        ...config,
      },
    )
  }

  const adminUpdateUser = async (
    id: string,
    payload: AdminUserUpdatePayload,
    config?: UseRequestConfig<AdminUser>,
  ) => {
    return useRequest<AdminUser>(
      AuthApiRoutes.ADMIN_USER.replace(':id', String(id)),
      {
        data: payload,
        method: 'PATCH',
      },
      {
        schema: AdminUserSchema,
        ...config,
      },
    )
  }

  const adminDeleteUser = async (id: string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      AuthApiRoutes.ADMIN_USER.replace(':id', String(id)),
      { method: 'DELETE' },
      {
        ...config,
      },
    )
  }

  // ==================== PHONE CHANGE ====================

  const startPhoneChange = async (
    payload: PhoneChangeStartPayload,
    config?: UseRequestConfig<PhoneChangeOtpStepResult>,
  ): Promise<PhoneChangeOtpStepResult> => {
    return useRequest<PhoneChangeOtpStepResult>(
      AuthApiRoutes.PHONE_CHANGE,
      {
        data: { new_phone: payload.newPhone, newPhone: payload.newPhone },
        method: 'POST',
      },
      {
        schema: PhoneChangeOtpStepSchema,
        silent: true,
        ...config,
      },
    )
  }

  const verifyCurrentPhone = async (
    payload: PhoneChangeVerifyPayload,
    config?: UseRequestConfig<PhoneChangeOtpStepResult>,
  ): Promise<PhoneChangeOtpStepResult> => {
    return useRequest<PhoneChangeOtpStepResult>(
      AuthApiRoutes.PHONE_CHANGE_VERIFY_CURRENT,
      {
        data: {
          code: payload.code,
          request_id: payload.requestId,
          requestId: payload.requestId,
        },
        method: 'POST',
      },
      {
        schema: PhoneChangeOtpStepSchema,
        silent: true,
        ...config,
      },
    )
  }

  const verifyNewPhone = async (
    payload: PhoneChangeVerifyPayload,
    config?: UseRequestConfig<PhoneChangeCompleteResult>,
  ): Promise<PhoneChangeCompleteResult> => {
    return useRequest<PhoneChangeCompleteResult>(
      AuthApiRoutes.PHONE_CHANGE_VERIFY_NEW,
      {
        data: {
          code: payload.code,
          request_id: payload.requestId,
          requestId: payload.requestId,
        },
        method: 'POST',
      },
      {
        schema: PhoneChangeCompleteSchema,
        silent: true,
        ...config,
      },
    )
  }

  const cancelPhoneChange = async (config?: UseRequestConfig<void>): Promise<void> => {
    await useRequest<void>(
      AuthApiRoutes.PHONE_CHANGE,
      { method: 'DELETE' },
      { silent: true, ...config },
    )
  }

  // ==================== ACCOUNT DELETION ====================

  const getDeletionRequest = async (
    config?: UseRequestConfig<unknown>,
  ): Promise<DeletionRequest | null> => {
    try {
      const raw = await useRequest<unknown>(
        AuthApiRoutes.DELETION_REQUEST,
        { method: 'GET' },
        { silent: true, ...config },
      )
      if (!raw || typeof raw !== 'object') return null
      const obj = raw as Record<string, unknown>
      const candidate = obj.request ?? obj.deletion_request ?? raw
      if (!candidate || typeof candidate !== 'object' || Object.keys(candidate).length === 0) {
        return null
      }
      const parsed = DeletionRequestSchema.safeParse(candidate)
      return parsed.success ? parsed.data : null
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status
      if (status === 404 || status === 204) return null
      throw err
    }
  }

  const createDeletionRequest = async (
    payload?: DeletionRequestPayload,
    config?: UseRequestConfig<unknown>,
  ): Promise<DeletionRequest> => {
    const raw = await useRequest<unknown>(
      AuthApiRoutes.DELETION_REQUEST,
      {
        data: payload?.reason ? { reason: payload.reason } : {},
        method: 'POST',
      },
      { silent: true, ...config },
    )
    const obj = (raw ?? {}) as Record<string, unknown>
    const candidate = obj.request ?? obj.deletion_request ?? obj
    const parsed = DeletionRequestSchema.safeParse(candidate)
    if (parsed.success) return parsed.data
    return {
      cancelledAt: null,
      createdAt: new Date().toISOString(),
      id: undefined,
      reason: payload?.reason ?? null,
      scheduledFor: null,
      status: 'PENDING',
    }
  }

  const cancelDeletionRequest = async (config?: UseRequestConfig<void>): Promise<void> => {
    await useRequest<void>(
      AuthApiRoutes.DELETION_REQUEST_CANCEL,
      { method: 'POST' },
      { silent: true, ...config },
    )
  }

  return {
    adminDeleteUser,
    adminGetUser,
    adminListUsers,
    adminUpdateUser,
    cancelDeletionRequest,
    cancelPhoneChange,
    completeOTP,
    createDeletionRequest,
    deleteAllSessions,
    deleteSession,
    getDeletionRequest,
    getWsTicket,
    linkGoogle,
    listAuthProviders,
    listDevices,
    listSessions,
    login,
    loginWithGoogle,
    logout,
    me,
    refresh,
    register,
    registerDevice,
    requestOTP,
    resendOTP,
    revokeAllDevices,
    revokeDevice,
    startPhoneChange,
    unlinkGoogle,
    verifyCurrentPhone,
    verifyNewPhone,
    verifyOTP,
  }
}
