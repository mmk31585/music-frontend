import type { RouteLocationNormalized } from 'vue-router'

import { createRouter, createWebHistory } from 'vue-router'

import { usePageLoaderStore } from '@/stores/page-loader'

import { checkAuthGuard } from './middleware/auth-guard'
import { checkLoginGuard } from './middleware/login-guard'
import { checkMaintenanceGuard } from './middleware/maintenance-guard'
import routes from './routes'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

/**
 * Composes middleware functions into a single async beforeEach chain.
 * Each middleware returns either a redirect object or null.
 * The first non-null result short-circuits and becomes the redirect.
 */
async function chainMiddleware(
  to: RouteLocationNormalized,
  from: RouteLocationNormalized,
  middlewares: Array<(to: RouteLocationNormalized) => ReturnType<typeof checkLoginGuard>>,
) {
  for (const middleware of middlewares) {
    const result = await middleware(to)
    if (result !== null && result !== undefined) return result
  }
  return true
}

router.beforeEach(async (to: RouteLocationNormalized, from: RouteLocationNormalized) => {
  const loader = usePageLoaderStore()
  if (to.meta.noNeedRouteWaiting !== true) loader.setLoading(true)
  return chainMiddleware(to, from, [checkMaintenanceGuard, checkLoginGuard, checkAuthGuard])
})

let focusCleanupTimer: null | ReturnType<typeof setTimeout> = null

router.afterEach((to) => {
  usePageLoaderStore().setLoading(false)
  const title = typeof to.meta.title === 'string' ? to.meta.title : 'MUSE'
  document.title = title

  // Announce route change to screen readers in the active direction/language
  const announcer = document.getElementById('route-announcer')
  if (announcer) {
    announcer.textContent =
      document.documentElement.dir === 'rtl'
        ? `رفتن به صفحه ${title}`
        : `Navigated to ${title}`
  }

  // Reset focus to main content or skip link after navigation
  // Use nextTick to wait for DOM update
  requestAnimationFrame(() => {
    const main = document.getElementById('main-content')
    if (main) {
      main.setAttribute('tabindex', '-1')
      main.focus({ preventScroll: true })
      // Remove tabindex after focus so it doesn't remain in tab order
      if (focusCleanupTimer) clearTimeout(focusCleanupTimer)
      focusCleanupTimer = setTimeout(() => {
        main.removeAttribute('tabindex')
        focusCleanupTimer = null
      }, 100)
    }
  })
})

router.onError((error, to) => {
  usePageLoaderStore().setLoading(false)
  const msg = error instanceof Error ? error.message : String(error)
  const isChunkError =
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Outdated Optimize Dep')
  if (isChunkError && typeof window !== 'undefined') {
    const key = 'muse_chunk_reload'
    if (window.sessionStorage.getItem(key) !== to.fullPath) {
      window.sessionStorage.setItem(key, to.fullPath)
      window.location.assign(to.fullPath)
    }
  }
})

export default router
