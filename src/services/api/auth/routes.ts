import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { AuthApiRoutes } from './enums'
import {
  type AdminUser,
  type AdminUserListResponse,
  AdminUserSchema,
  type AdminUserUpdatePayload,
  type AuthResponse,
  AuthResponseSchema,
  type CurrentUserResponse,
  CurrentUserResponseSchema,
  type Device,
  type DeviceRegisterRequest,
  type DeviceResponse,
  DeviceResponseSchema,
  type DevicesListResponse,
  DevicesListResponseSchema,
  type _ListSessionsResponse as ListSessionsResponse,
  ListSessionsResponseSchema,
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
  type RegisterPayload,
  type RevokeAllDevicesResponse,
  RevokeAllDevicesResponseSchema,
  type Session,
  type WsTicketResponse,
  WsTicketResponseSchema,
} from './types'

export const useAuthApi = () => {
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
    return useRequest<ListSessionsResponse>(
      AuthApiRoutes.SESSIONS,
      { method: 'GET' },
      {
        schema: ListSessionsResponseSchema,
        silent: true,
        ...config,
      },
    ).then((r) => r.data ?? [])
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
    ).then((r) => r.data ?? [])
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

  return {
    adminDeleteUser,
    adminGetUser,
    adminListUsers,
    adminUpdateUser,
    completeOTP,
    deleteAllSessions,
    deleteSession,
    getWsTicket,
    listDevices,
    listSessions,
    login,
    logout,
    me,
    refresh,
    register,
    registerDevice,
    requestOTP,
    resendOTP,
    revokeAllDevices,
    revokeDevice,
    verifyOTP,
  }
}
