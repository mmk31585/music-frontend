import type { RouteLocationNormalized } from 'vue-router'

import { useGlobalToast } from '@/composables/useRequest'
import { usePermissionsApi } from '@/services/api/permissions'
import { useUserAuthStore } from '@/stores'

/**
 * Returns null to continue, or a route-location object to redirect.
 *
 * Rules:
 * 1. Admin-only routes → redirect non-admins to home.
 * 2. redirectIfAdmin meta → redirect admins to admin dashboard.
 */
export async function checkAuthGuard(to: RouteLocationNormalized) {
  const auth = useUserAuthStore()
  // Wait for auth restore to complete before checking auth state
  await auth.ready()
  const isAuthenticated = auth.isAuthenticated
  const isAdmin = auth.isAdmin

  // Require admin role
  if (to.meta.requiresRole === 'admin') {
    if (!isAuthenticated) {
      return {
name: 'auth',
        query: { redirect: to.fullPath },
      }
    }
    if (!isAdmin) {
      useGlobalToast()?.add({
        detail: 'This area is for administrators only',
        life: 4000,
        severity: 'warn',
        summary: 'Access denied',
      })
      return { name: 'app.home' }
    }
  }

  // Redirect admins from normal app landing pages to admin dashboard
  if (to.meta.redirectIfAdmin && isAuthenticated && isAdmin) {
    return { name: 'admin.dashboard' }
  }

  // Require specific permission
  if (to.meta.requiresPermission && isAuthenticated) {
    try {
      const access = await usePermissionsApi().getMyAccess()
      if (!access.permissions.includes(to.meta.requiresPermission as string)) {
        useGlobalToast()?.add({
          detail: "You don't have permission to access this page",
          life: 4000,
          severity: 'warn',
          summary: 'Access denied',
        })
        return { name: 'app.home' }
      }
    } catch {
      useGlobalToast()?.add({
        detail: 'Unable to verify permissions right now. Please try again.',
        life: 4000,
        severity: 'error',
        summary: 'Permission check failed',
      })
      return { name: 'app.home' }
    }
  }

  return null
}
