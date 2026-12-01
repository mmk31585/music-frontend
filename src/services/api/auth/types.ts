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
