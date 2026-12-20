import { useRequest } from '@/composables/useRequest'

import {
  type CheckPermissionResponse,
  CheckPermissionResponseSchema,
  type Permission,
  PermissionSchema,
  type RoleWithPermissions,
  RoleWithPermissionsSchema,
  type UserAccess,
  UserAccessSchema,
  type UserPermissionOverride,
  UserPermissionOverrideSchema,
} from './types'

export const usePermissionsApi = () => {
  const getMyAccess = async () => {
    return useRequest<UserAccess>(
      '/permissions/me',
      { method: 'GET' },
      { schema: UserAccessSchema },
    )
  }

  const listPermissions = async (): Promise<Permission[]> => {
    const res = await useRequest<Permission, true>(
      '/permissions',
      { method: 'GET' },
      { schema: PermissionSchema, silent: true },
    )
    return Array.isArray(res) ? res : []
  }

  const listRoles = async (): Promise<RoleWithPermissions[]> => {
    const res = await useRequest<RoleWithPermissions, true>(
      '/roles',
      { method: 'GET' },
      { schema: RoleWithPermissionsSchema, silent: true },
    )
    return Array.isArray(res) ? res : []
  }

  const getRole = async (slug: string) => {
    return useRequest<RoleWithPermissions>(
      `/roles/${slug}`,
      { method: 'GET' },
      { schema: RoleWithPermissionsSchema },
    )
  }

  const createRole = async (data: {
    description?: string
    hierarchyLevel: number
    label: string
    slug: string
  }) => {
    return useRequest<any>('/roles', { data, method: 'POST' }, { silent: false })
  }

  const updateRole = async (idOrSlug: number | string, data: Record<string, any>) => {
    return useRequest<any>(`/roles/${encodeURIComponent(String(idOrSlug))}`, { data, method: 'PUT' }, { silent: false })
  }

  const deleteRole = async (idOrSlug: number | string) => {
    return useRequest<any>(`/roles/${encodeURIComponent(String(idOrSlug))}`, { method: 'DELETE' }, { silent: false })
  }

  const setRolePermissions = async (slug: string, permissions: string[]) => {
    return useRequest<any>(
      `/roles/${slug}/permissions`,
      { data: { permissions }, method: 'PUT' },
      { silent: false },
    )
  }

  const getUserAccess = async (userId: string) => {
    return useRequest<UserAccess>(
      `/users/${userId}/access`,
      { method: 'GET' },
      { schema: UserAccessSchema },
    )
  }

  const checkPermission = async (userId: string, permSlug: string) => {
    return useRequest<CheckPermissionResponse>(
      `/users/${userId}/access/check`,
      { data: { permSlug }, method: 'POST' },
      { schema: CheckPermissionResponseSchema },
    )
  }

  const assignUserRole = async (userId: string, roleSlug: string) => {
    return useRequest<any>(
      `/users/${userId}/roles`,
      { data: { roleSlug }, method: 'POST' },
      { silent: false },
    )
  }

  const removeUserRole = async (userId: string, roleSlug: string) => {
    return useRequest<any>(
      `/users/${userId}/roles/${roleSlug}`,
      { method: 'DELETE' },
      { silent: false },
    )
  }

  const getUserOverrides = async (userId: string): Promise<UserPermissionOverride[]> => {
    const res = await useRequest<UserPermissionOverride, true>(
      `/users/${userId}/overrides`,
      { method: 'GET' },
      { schema: UserPermissionOverrideSchema, silent: true },
    )
    return Array.isArray(res) ? res : []
  }

  const grantPermission = async (userId: string, permSlug: string, reason: string) => {
    return useRequest<any>(
      `/users/${userId}/overrides/grant`,
      { data: { permSlug, reason }, method: 'POST' },
      { silent: false },
    )
  }

  const revokePermission = async (userId: string, permSlug: string) => {
    return useRequest<any>(
      `/users/${userId}/overrides/revoke`,
      { data: { permSlug }, method: 'POST' },
      { silent: false },
    )
  }

  return {
    assignUserRole,
    checkPermission,
    createRole,
    deleteRole,
    getMyAccess,
    getRole,
    getUserAccess,
    getUserOverrides,
    grantPermission,
    listPermissions,
    listRoles,
    removeUserRole,
    revokePermission,
    setRolePermissions,
    updateRole,
  }
}
