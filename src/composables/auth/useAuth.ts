import { useToast } from 'primevue/usetoast'
import { useRoute, useRouter } from 'vue-router'

import { useAuthApi } from '@/services/api/auth'
import { wsClient } from '@/services/socket/client'
import { useUserAuthStore } from '@/stores'
import { usePlayerStore } from '@/stores/player'

export function useAuth() {
  const router = useRouter()
  const route = useRoute()
  const toast = useToast()
  const store = useUserAuthStore()
  const api = useAuthApi()
  const player = usePlayerStore()

  async function login(
    email: string,
    password: string,
    options?: { rememberMe?: boolean; suppressToast?: boolean },
  ) {
    try {
      await store.login({ email, password })

      // Use ?redirect= query param if present, otherwise go to home
      const redirect = route.query?.redirect as string | undefined
      if (redirect && redirect.startsWith('/')) {
        await router.push(redirect)
      } else {
        await router.push({ name: 'app.home' })
      }

      toast.add({
        detail: 'Logged in successfully',
        life: 2500,
        severity: 'success',
        summary: 'Welcome back',
      })
    } catch (error) {
      // Only show toast if not suppressed (caller can handle their own display)
      if (!options?.suppressToast) {
        const axiosErr = error as Record<string, unknown>
        const status = (axiosErr?.response as Record<string, unknown> | undefined)?.status
        let msg: string
        if (status === 429) {
          msg = 'Too many attempts. Please try again later.'
        } else {
          msg =
            (axiosErr?.message as string) ??
            (error instanceof Error ? error.message : 'Please try again')
        }
        toast.add({
          detail: msg,
          life: 5000,
          severity: 'error',
          summary: 'Login failed',
        })
      }
      throw error
    }
  }

  async function register(payload: {
    displayName: string
    email: string
    password: string
    username: string
  }) {
    try {
      const response = await api.register(payload)

      store.setSession({
        access_token: response.access_token,
        refresh_token: response.refresh_token,
        user: response.user,
      })

      await router.push({ name: 'onboarding.genres' })

      toast.add({
        detail: 'Welcome to your music app',
        life: 2500,
        severity: 'success',
        summary: 'Account created',
      })
    } catch (error) {
      const msg =
        ((error as Record<string, unknown>)?.message as string) ??
        (error instanceof Error ? error.message : 'Please try again')
      toast.add({
        detail: msg,
        life: 5000,
        severity: 'error',
        summary: 'Registration failed',
      })
      throw error
    }
  }

  async function logout() {
    try {
      await store.logout()
    } catch {
      store.$reset()
    } finally {
      // Disconnect WebSocket — the old token in its URL is now invalid.
      wsClient.disconnect()
      // Reset player state so the next user starts clean.
      player.$reset()
      store.setAuthStatus('guest')
      await router.push({ name: 'auth.login' })
    }
  }

  async function fetchMe() {
    return await store.me()
  }

  return {
    fetchMe,
    login,
    logout,
    register,
    store,
  }
}
