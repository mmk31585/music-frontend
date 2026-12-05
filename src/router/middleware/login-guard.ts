import type { RouteLocationNormalized } from 'vue-router'

import { useI18n } from 'vue-i18n'

import { useGlobalToast } from '@/composables/useRequest'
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
  const { t } = useI18n()
  const toast = useGlobalToast()

  // Wait for auth restore to complete before checking auth state
  await auth.ready()

  // Blocked / expired / disabled → dedicated auth screen with reason
  if (auth.isBlocked) {
    toast?.add({
      life: 6000,
      severity: 'error',
      summary: t('auth.account_blocked'),
      detail: auth.blockedReason ?? '',
    })
    return { name: 'auth.login', query: { status: 'blocked', redirect: to.fullPath } }
  }

  if (auth.isExpired) {
    toast?.add({
      life: 6000,
      severity: 'warn',
      summary: t('auth.session_expired'),
    })
    return { name: 'auth.login', query: { status: 'expired', redirect: to.fullPath } }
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
