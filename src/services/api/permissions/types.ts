import { z } from 'zod'

export const PermissionSchema = z.object({
  category: z.string(),
  description: z.string().optional(),
  id: z.number(),
  label: z.string(),
  slug: z.string(),
})

export type Permission = z.infer<typeof PermissionSchema>

export const RoleSchema = z.object({
  createdAt: z.string(),
  description: z.string().optional(),
  hierarchyLevel: z.number(),
  id: z.number(),
  isActive: z.boolean(),
  isSystemRole: z.boolean(),
  label: z.string(),
  slug: z.string(),
  updatedAt: z.string().optional().default(''),
})

export type Role = z.infer<typeof RoleSchema>

export const RoleWithPermissionsSchema = RoleSchema.extend({
  permissions: z.array(z.string()).optional().default([]),
})

export type RoleWithPermissions = z.infer<typeof RoleWithPermissionsSchema>

export const UserAccessSchema = z.object({
  permissions: z.array(z.string()),
  roleLevel: z.number(),
  roleSlug: z.string(),
  userId: z.string(),
})

export type UserAccess = z.infer<typeof UserAccessSchema>

export const CheckPermissionResponseSchema = z.object({
  hasPermission: z.boolean(),
  permSlug: z.string(),
})

export type CheckPermissionResponse = z.infer<typeof CheckPermissionResponseSchema>

export const UserPermissionOverrideSchema = z.object({
  expiresAt: z.string().optional(),
  granted: z.boolean(),
  grantedAt: z.string(),
  grantedBy: z.string().optional(),
  id: z.number(),
  permissionId: z.number(),
  permSlug: z.string(),
  reason: z.string().optional(),
  userId: z.string(),
})

export type UserPermissionOverride = z.infer<typeof UserPermissionOverrideSchema>
