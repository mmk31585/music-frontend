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
  type LoginPayload,
  type LogoutPayload,
  type OtpRequestPayload,
  type OtpRequestResult,
  type OtpResendPayload,
  type OtpVerifyPayload,
  type OtpVerifyResponse,
  OtpRequestResultSchema,
  OtpVerifyResponseSchema,
  type RegisterPayload,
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
    login,
    logout,
    me,
    refresh,
    register,
    requestOTP,
    resendOTP,
    verifyOTP,
  }
}
