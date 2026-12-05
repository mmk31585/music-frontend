import { z } from 'zod'

export const UserSchema = z.object({
  avatarUrl: z.string().optional().nullable(),
  displayName: z.string().optional().nullable(),
  email: z.string().email(),
  id: z.union([z.string(), z.number()]),
  name: z.string().optional().nullable(),
  role: z.string().optional().nullable(),
  username: z.string().optional().nullable(),
})

export const LoginPayloadSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
})

export const RegisterPayloadSchema = z.object({
  displayName: z.string().min(2).max(100),
  email: z.string().email(),
  inviteCode: z.string().min(1),
  password: z.string().min(8).max(72),
  username: z.string().min(3).max(50),
})

export const LogoutPayloadSchema = z.object({
  refreshToken: z.string(),
})

const AuthDataSchema = z.object({
  access_token: z.string(),
  expires_in: z.number(),
  refresh_token: z.string(),
  token_type: z.string(),
  user: UserSchema,
})

/**
 * Supports both shapes:
 *
 * 1. Full backend response:
 * {
 *   success,
 *   message,
 *   data: { user, access_token, refresh_token }
 * }
 *
 * 2. Unwrapped request-factory response:
 * {
 *   user,
 *   access_token,
 *   refresh_token
 * }
 */
export const AuthResponseSchema = z
  .union([
    z.object({
      data: AuthDataSchema,
      message: z.string().optional(),
      success: z.boolean().optional(),
    }),
    AuthDataSchema,
  ])
  .transform((value) => {
    if ('data' in value) {
      return value.data
    }

    return value
  })

/**
 * Supports both shapes:
 *
 * 1. Full backend response:
 * {
 *   success,
 *   message,
 *   data: { user }
 * }
 *
 * 2. Unwrapped request-factory response:
 * {
 *   user
 * }
 *
 * 3. Direct user:
 * {
 *   id,
 *   email,
 *   ...
 * }
 */
export const CurrentUserResponseSchema = z
  .union([
    z.object({
      data: z.object({
        user: UserSchema,
      }),
      message: z.string().optional(),
      success: z.boolean().optional(),
    }),
    z.object({
      user: UserSchema,
    }),
    UserSchema,
  ])
  .transform((value) => {
    if ('data' in value) {
      return value.data.user
    }

    if ('user' in value) {
      return value.user
    }

    return value
  })

export const AdminUserSchema = z.object({
  avatar_url: z.string().optional(),
  created_at: z.string(),
  display_name: z.string().optional(),
  email: z.string().email(),
  email_verified: z.boolean(),
  id: z.string(),
  is_active: z.boolean(),
  role: z.string(),
  updated_at: z.string().optional(),
  username: z.string().optional(),
})

export const AdminUserListResponseSchema = z.object({
  items: z.array(AdminUserSchema),
  page: z.number(),
  page_size: z.number().optional(),
  total: z.number(),
})

export const AdminUserUpdatePayloadSchema = z.object({
  email_verified: z.boolean().optional(),
  is_active: z.boolean().optional(),
  role: z.string().optional(),
})

export type AdminUser = z.infer<typeof AdminUserSchema>
export type AdminUserListResponse = z.infer<typeof AdminUserListResponseSchema>
export type AdminUserUpdatePayload = z.infer<typeof AdminUserUpdatePayloadSchema>
export type AuthResponse = z.infer<typeof AuthResponseSchema>

export type CurrentUserResponse = z.infer<typeof CurrentUserResponseSchema>
export type LoginPayload = z.infer<typeof LoginPayloadSchema>
export type LogoutPayload = z.infer<typeof LogoutPayloadSchema>
export type RegisterPayload = z.infer<typeof RegisterPayloadSchema>
export type User = z.infer<typeof UserSchema>

// --- Phone + OTP types (backend contract: /auth/otp/request|verify|resend) ---

export const OtpRequestPayloadSchema = z.object({
  phone: z.string().min(1),
  deviceId: z.string().optional(),
  purpose: z.enum(['login', 'reset']).optional(),
})

export const OtpRequestResultSchema = z.object({
  requestId: z.string(),
  expiresIn: z.number(),
  resendAfter: z.number(),
})

export const OtpResendPayloadSchema = z.object({
  requestId: z.string(),
  deviceId: z.string().optional(),
})

export const OtpVerifyPayloadSchema = z.object({
  requestId: z.string(),
  code: z.string().min(1).max(6),
  username: z.string().optional(),
})

export const OtpVerifyResponseSchema = z.object({
  user: UserSchema,
  isNewUser: z.boolean(),
  sessionId: z.string(),
  access_token: z.string(),
  refresh_token: z.string(),
  token_type: z.string(),
  expires_in: z.number(),
})

export type OtpRequestPayload = z.infer<typeof OtpRequestPayloadSchema>
export type OtpRequestResult = z.infer<typeof OtpRequestResultSchema>
export type OtpResendPayload = z.infer<typeof OtpResendPayloadSchema>
export type OtpVerifyPayload = z.infer<typeof OtpVerifyPayloadSchema>
export type OtpVerifyResponse = z.infer<typeof OtpVerifyResponseSchema>

/** Machine-readable error codes returned by the OTP endpoints. */
export type OtpErrorCode =
  | 'INVALID_PHONE'
  | 'OTP_INVALID'
  | 'OTP_EXPIRED'
  | 'OTP_ATTEMPTS_EXCEEDED'
  | 'RATE_LIMITED'
  | 'SMS_TEMPORARILY_UNAVAILABLE'
  | 'ACCOUNT_SUSPENDED'
  | 'ACCOUNT_DISABLED'
  | 'INVITE_REQUIRED'
  | 'OTP_NOT_FOUND'
  | string

export interface OtpErrorPayload {
  code?: OtpErrorCode
  message?: string
  status?: number
  retryAfter?: number
  remainingAttempts?: number
}
