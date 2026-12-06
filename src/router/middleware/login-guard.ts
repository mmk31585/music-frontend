import type { RouteLocationNormalized } from 'vue-router'

import { useGlobalToast } from '@/composables/useRequest'
import i18n from '@/locales'
import { useUserAuthStore } from '@/stores'

/**
 * Returns null to continue, or a route-location object to redirect.
 *
 * Rules:
 * 1. Guest-only pages (login/register) → redirect authenticated users to home.
 * 2. Auth-required pages → redirect unauthenticated users to login with Persian message.
 * 3. Blocked / expired / disabled users → dedicated auth screen with reason.
 */
export async function checkLoginGuard(to: RouteLocationNormalized) {
  const auth = useUserAuthStore()
  const { t } = i18n.global
  const toast = useGlobalToast()

  // Wait for auth restore to complete before checking auth state
  await auth.ready()

  // Blocked / expired / disabled → dedicated auth screen with reason
  if (auth.isBlocked) {
    toast?.add({
      detail: auth.blockedReason ?? '',
      life: 6000,
      severity: 'error',
      summary: t('auth.account_blocked'),
    })
    return { name: 'auth.login', query: { redirect: to.fullPath, status: 'blocked' } }
  }

  if (auth.isExpired) {
    toast?.add({
      life: 6000,
      severity: 'warn',
      summary: t('auth.session_expired'),
    })
    return { name: 'auth.login', query: { redirect: to.fullPath, status: 'expired' } }
  }

  // Logged-in users should not visit guest pages like login/register
  if (to.meta.guestOnly && auth.isAuthenticated) {
    const isAdmin = auth.isAdmin
    return isAdmin ? { name: 'admin.dashboard' } : { name: 'app.home' }
  }

  // Require authentication
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    sessionStorage.setItem('auth_redirect_reason', t('auth.login_required'))
    return {
      name: 'auth.login',
      query: { redirect: to.fullPath },
    }
  }

  return null
}
