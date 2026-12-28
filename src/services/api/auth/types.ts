import { z } from 'zod'

export const UserSchema = z.object({
  avatarUrl: z.string().optional().nullable(),
  bio: z.string().nullable().optional(),
  displayName: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  id: z.union([z.string(), z.number()]),
  name: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  preferences: z.string().nullable().optional(),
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
  avatar_url: z.string().nullable().optional(),
  created_at: z.string(),
  display_name: z.string().nullable().optional(),
  email: z.string().nullable().optional().default(''),
  email_verified: z.boolean().optional().default(false),
  id: z.string(),
  is_active: z.boolean(),
  phone: z.string().nullable().optional(),
  role: z.string(),
  status: z.string().optional(),
  updated_at: z.string().nullable().optional(),
  username: z.string().nullable().optional(),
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
  deviceId: z.string().optional(),
  inviteCode: z.string().optional(),
  phone: z.string().min(1),
  purpose: z.enum(['login', 'reset']).optional(),
})

export const OtpRequestResultSchema = z.object({
  expiresIn: z.number(),
  requestId: z.string(),
  resendAfter: z.number(),
})

export const OtpResendPayloadSchema = z.object({
  deviceId: z.string().optional(),
  requestId: z.string(),
})

export const OtpVerifyPayloadSchema = z.object({
  code: z.string().min(1).max(6),
  requestId: z.string(),
  username: z.string().optional(),
})

export const OtpCompletePayloadSchema = z.object({
  completionToken: z.string().min(1),
  username: z.string().min(3).max(32),
})

export const OtpVerifyResponseSchema = z.object({
  access_token: z.string().optional(),
  completionExpiresIn: z.number().optional(),
  completionToken: z.string().optional(),
  expires_in: z.number().optional(),
  isNewUser: z.boolean(),
  refresh_token: z.string().optional(),
  requiresCompletion: z.boolean().optional(),
  resumePath: z.string().optional(),
  sessionId: z.string().optional(),
  suggestedUsername: z.string().optional(),
  token_type: z.string().optional(),
  user: UserSchema.optional(),
})

export type OtpCompletePayload = z.infer<typeof OtpCompletePayloadSchema>
/** Machine-readable error codes returned by the OTP endpoints. */
export type OtpErrorCode =
  | 'ACCOUNT_DISABLED'
  | 'ACCOUNT_SUSPENDED'
  | 'INVALID_PHONE'
  | 'INVITE_REQUIRED'
  | 'OTP_ATTEMPTS_EXCEEDED'
  | 'OTP_EXPIRED'
  | 'OTP_INVALID'
  | 'OTP_NOT_FOUND'
  | 'RATE_LIMITED'
  | 'SMS_TEMPORARILY_UNAVAILABLE'
  | string
export interface OtpErrorPayload {
  code?: OtpErrorCode
  message?: string
  remainingAttempts?: number
  retryAfter?: number
  status?: number
}
export type OtpRequestPayload = z.infer<typeof OtpRequestPayloadSchema>
export type OtpRequestResult = z.infer<typeof OtpRequestResultSchema>

export type OtpResendPayload = z.infer<typeof OtpResendPayloadSchema>
export type OtpVerifyPayload = z.infer<typeof OtpVerifyPayloadSchema>

export type OtpVerifyResponse = z.infer<typeof OtpVerifyResponseSchema>

// --- Session management (backend contract: /sessions GET|DELETE) ---

export const SessionSchema = z.object({
  createdAt: z.string(),
  deviceId: z.string().optional().nullable(),
  deviceName: z.string().optional().nullable(),
  id: z.string(),
  ip: z.string().optional().nullable(),
  isCurrent: z.boolean(),
  lastUsedAt: z.string().optional().nullable(),
  platform: z.string().optional().nullable(),
})

export type Session = z.infer<typeof SessionSchema>

export const ListSessionsResponseSchema = z.array(SessionSchema)

export type _ListSessionsResponse = ListSessionsResponse
export type ListSessionsResponse = z.infer<typeof ListSessionsResponseSchema>

export type RevokeSessionResult = { revoked: number }

// --- Device management (backend contract: /devices GET|POST|DELETE, /ws/ticket POST) ---

const _DeviceSchema = z.object({
  createdAt: z.string(),
  deviceId: z.string(),
  deviceName: z.string().optional().nullable(),
  deviceType: z.string(),
  id: z.string(),
  isCurrent: z.boolean().optional(),
  lastSeenAt: z.string().optional().nullable(),
  online: z.boolean(),
  revokedAt: z.string().optional().nullable(),
  updatedAt: z.string(),
})

export type Device = z.infer<typeof _DeviceSchema>

export const DevicesListResponseSchema = z.object({
  devices: z.array(_DeviceSchema),
  total: z.number(),
})

export type DevicesListResponse = z.infer<typeof DevicesListResponseSchema>

export const DeviceRegisterRequestSchema = z.object({
  deviceId: z.string().min(1),
  deviceName: z.string().optional(),
  deviceType: z.enum(['phone', 'tablet', 'web', 'desktop', 'tv', 'speaker']).optional(),
})

export type DeviceRegisterRequest = z.infer<typeof DeviceRegisterRequestSchema>

export const DeviceResponseSchema = z.object({
  deviceId: z.string(),
  deviceName: z.string().optional().nullable(),
  deviceType: z.string(),
  online: z.boolean(),
})

export type DeviceResponse = z.infer<typeof DeviceResponseSchema>

export const RevokeAllDevicesResponseSchema = z.object({
  revoked: z.number(),
})

export type RevokeAllDevicesResponse = z.infer<typeof RevokeAllDevicesResponseSchema>

export const WsTicketResponseSchema = z.object({
  expiresIn: z.number().optional(),
  ticket: z.string(),
})

export type WsTicketResponse = z.infer<typeof WsTicketResponseSchema>

// --- Phone change (backend contract: /me/phone-change*) ---

export const PhoneChangeStartPayloadSchema = z.object({
  newPhone: z.string().min(1),
})

export type PhoneChangeStartPayload = z.infer<typeof PhoneChangeStartPayloadSchema>

export const PhoneChangeOtpStepSchema = z
  .object({
    current_phone_masked: z.string().optional().nullable(),
    currentPhoneMasked: z.string().optional().nullable(),
    expires_in: z.number().optional(),
    expiresIn: z.number().optional(),
    new_phone_masked: z.string().optional().nullable(),
    newPhoneMasked: z.string().optional().nullable(),
    request_id: z.string().optional(),
    requestId: z.string().optional(),
    resend_after: z.number().optional(),
    resendAfter: z.number().optional(),
    status: z.string().optional(),
    verified: z.boolean().optional(),
  })
  .passthrough()
  .transform((v) => ({
    currentPhoneMasked: v.currentPhoneMasked ?? v.current_phone_masked ?? undefined,
    expiresIn: v.expiresIn ?? v.expires_in ?? 120,
    newPhoneMasked: v.newPhoneMasked ?? v.new_phone_masked ?? undefined,
    requestId: v.requestId ?? v.request_id ?? '',
    resendAfter: v.resendAfter ?? v.resend_after ?? 60,
    status: v.status,
    verified: v.verified,
  }))

export type PhoneChangeOtpStepResult = z.infer<typeof PhoneChangeOtpStepSchema>

export const PhoneChangeVerifyPayloadSchema = z.object({
  code: z.string().min(1).max(6),
  requestId: z.string().optional(),
})

export type PhoneChangeVerifyPayload = z.infer<typeof PhoneChangeVerifyPayloadSchema>

export const PhoneChangeCompleteSchema = z
  .object({
    new_phone: z.string().optional(),
    newPhone: z.string().optional(),
    phone: z.string().optional(),
    updated: z.boolean().optional(),
    user: UserSchema.optional(),
  })
  .passthrough()
  .transform((v) => ({
    phone: v.phone ?? v.newPhone ?? v.new_phone,
    updated: v.updated ?? true,
    user: v.user,
  }))

export type DeletionRequestStatus = 'CANCELLED' | 'COMPLETED' | 'PENDING' | 'PROCESSING' | string

// --- Account deletion request (backend contract: /me/deletion-request*) ---

export type PhoneChangeCompleteResult = z.infer<typeof PhoneChangeCompleteSchema>

export const DeletionRequestSchema = z
  .object({
    cancelled_at: z.string().nullable().optional(),
    cancelledAt: z.string().nullable().optional(),
    created_at: z.string().optional(),
    createdAt: z.string().optional(),
    id: z.union([z.string(), z.number()]).optional(),
    reason: z.string().nullable().optional(),
    requested_at: z.string().optional(),
    requestedAt: z.string().optional(),
    scheduled_for: z.string().nullable().optional(),
    scheduledFor: z.string().nullable().optional(),
    status: z.string().optional(),
  })
  .passthrough()
  .transform((v) => ({
    cancelledAt: v.cancelledAt ?? v.cancelled_at ?? null,
    createdAt: v.createdAt ?? v.created_at ?? v.requestedAt ?? v.requested_at ?? undefined,
    id: v.id != null ? String(v.id) : undefined,
    reason: v.reason ?? null,
    scheduledFor: v.scheduledFor ?? v.scheduled_for ?? null,
    status: (v.status ?? 'PENDING') as DeletionRequestStatus,
  }))

export type DeletionRequest = z.infer<typeof DeletionRequestSchema>

export interface DeletionRequestPayload {
  reason?: string
}

// --- Google OAuth (ID Token flow: /auth/google, /auth/providers*) ---

export const GoogleAuthResponseSchema = z.object({
  access_token: z.string(),
  expires_in: z.number(),
  isNewUser: z.boolean().default(false),
  refresh_token: z.string(),
  token_type: z.string(),
  user: UserSchema,
})

export type GoogleAuthResponse = z.infer<typeof GoogleAuthResponseSchema>

export const AuthProviderViewSchema = z.object({
  email: z.string().nullable().optional(),
  emailVerified: z.boolean().optional(),
  linkedAt: z.string().nullable().optional(),
  phoneMasked: z.string().nullable().optional(),
  provider: z.string(),
})

export type AuthProviderView = z.infer<typeof AuthProviderViewSchema>
