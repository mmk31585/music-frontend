import type { AxiosRequestConfig } from 'axios'
import type { ToastServiceMethods } from 'primevue/toastservice'

import { type Router } from 'vue-router'

import type { RefreshToken, RequestHooks } from '@/plugins/client/types'

import { useMaintenance } from '@/composables/useMaintenance'
import { axiosClient, createRequestWrapper } from '@/plugins'
import { useAuthApi } from '@/services/api/auth/routes'
import { useUserAuthStore } from '@/stores/user-auth'

let router: null | Router = null
let toast: null | ToastServiceMethods = null
let _initialized = false
const _pendingInit: Array<() => void> = []

export function registerRouter(r: Router) {
  router = r
  checkInit()
}

export function registerToast(t: ToastServiceMethods) {
  toast = t
  checkInit()
}

export function useGlobalToast(): null | ToastServiceMethods {
  return toast
}

/** Returns a promise that resolves when both router and toast are registered. */
export function useRequestReady(): Promise<void> {
  if (_initialized) return Promise.resolve()
  return new Promise((resolve) => {
    _pendingInit.push(resolve)
  })
}

function checkInit() {
  if (_initialized) return
  if (router && toast) {
    _initialized = true
    _pendingInit.splice(0).forEach((fn) => fn())
  }
}

/**
 * This MUST implement by real ui route, toast, store and storage
 */
const UIHooks: RequestHooks = {
  clearAuthToken() {
    const store = useUserAuthStore()
    store.clearToken()
    store.setAuthStatus('guest')
    import('@/composables/useCrossTabAuth').then(({ broadcastAuthEvent }) => {
      broadcastAuthEvent('auth.guest')
    })
  },

  // ---------------- Extras ----------------
  extraHeaders(): Record<string, string> {
    const user = useUserAuthStore()
    const device = user.device

    if (device) {
      return {
        'X-Device-Id': device,
      }
    }

    return {}
  },

  // ---------------- Auth ----------------
  getAuthToken() {
    return useUserAuthStore().token
  },
  // ---------------- Maintenance ----------------
  getMaintenanceSecrets() {
    return useMaintenance().getSecret.value
  },
  async redirectToLogin(currentPath?: string) {
    await router?.push(
      currentPath
        ? { name: 'auth', query: { redirect: currentPath } }
        : { name: 'auth' },
    )
  },
  // ---------------- Refresh token ----------------
  refreshToken(): Promise<RefreshToken> {
    const store = useUserAuthStore()
    const token = store.entity?.refresh_token
    if (!token) {
      return Promise.reject(new Error('No refresh token available'))
    }
    return useAuthApi()
      .refresh(token)
      .then((res) => {
        if (res?.refresh_token) {
          store.setRefreshToken(res.refresh_token)
        }
        return res
      })
  },
  refreshTokenUrlRejecter(config: AxiosRequestConfig): boolean {
    const store = useUserAuthStore()
    // Don't try to refresh when:
    // 1. The failing request is itself the refresh endpoint (avoid loops), OR
    // 2. The user has no stored token (first-time 401, e.g. bad login credentials)
    return !!config.url?.includes('/auth/refresh') || !store.token
  },

  resetAuthStore() {
    const store = useUserAuthStore()
    store.clearUser()
    store.clearToken()
    store.setAuthStatus('guest')
    import('@/composables/useCrossTabAuth').then(({ broadcastAuthEvent }) => {
      broadcastAuthEvent('auth.logout')
    })
  },
  setAuthToken(token: string) {
    useUserAuthStore().setToken(token)
  },

  // ---------------- Toast ----------------
  toast: {
    error(msg: string) {
      toast?.add({ life: 6000, severity: 'error', summary: msg })
    },
    info(msg: string) {
      toast?.add({ life: 5000, severity: 'info', summary: msg })
    },
    success(msg: string) {
      toast?.add({ life: 4000, severity: 'success', summary: msg })
    },
    warning(msg: string) {
      toast?.add({ life: 5000, severity: 'warn', summary: msg })
    },
  },
}

export const { client, useRequest } = createRequestWrapper(axiosClient, UIHooks)
