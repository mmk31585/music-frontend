import { onUnmounted, ref } from 'vue'

import { useUserAuthStore } from '@/stores'

const CHANNEL_NAME = 'muse-auth-channel'

let channel: BroadcastChannel | null = null

function getChannel(): BroadcastChannel {
  if (!channel && typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL_NAME)
  }
  return channel!
}

/**
 * Sets up cross-tab auth synchronization. Listens for auth state changes
 * broadcast from other tabs and applies them locally. Also broadcasts local
 * changes so other tabs stay in sync.
 *
 * Returns an object with:
 *  - `subscribe` - register a callback for remote auth events
 *  - `broadcast` - send an auth event to other tabs
 *  - `destroy` - close the channel
 */
export function useCrossTabAuth() {
  const store = useUserAuthStore()
  const isSyncEnabled = ref(typeof BroadcastChannel !== 'undefined')

  function handleRemoteEvent(event: MessageEvent) {
    const { type, payload } = event.data ?? {}

    switch (type) {
      case 'auth.blocked':
        store.markBlocked(payload?.reason ?? null)
        break
      case 'auth.expired':
        store.markExpired()
        break
      case 'auth.guest':
        store.setAuthStatus('guest')
        break
      case 'auth.login':
        if (payload?.access_token && payload?.user) {
          store.setSession({
            access_token: payload.access_token,
            refresh_token: payload.refresh_token,
            user: payload.user,
          })
        }
        break
      case 'auth.logout':
        store.$reset()
        store.setAuthStatus('guest')
        break
    }
  }

  function init() {
    if (!isSyncEnabled.value) return

    const ch = getChannel()
    ch.addEventListener('message', handleRemoteEvent)

    onUnmounted(() => {
      ch.removeEventListener('message', handleRemoteEvent)
    })
  }

  function broadcast(type: string, payload?: Record<string, unknown>) {
    if (!isSyncEnabled.value) return
    const ch = getChannel()
    ch.postMessage({ type, payload, timestamp: Date.now() })
  }

  function destroy() {
    if (channel) {
      channel.close()
      channel = null
    }
  }

  init()

  return {
    broadcast,
    destroy,
    isSyncEnabled,
  }
}

/**
 * Convenience helper: broadcast common auth lifecycle events.
 * Call this after store mutations so other tabs react.
 */
export function broadcastAuthEvent(
  type: 'auth.logout' | 'auth.login' | 'auth.blocked' | 'auth.expired' | 'auth.guest',
  payload?: Record<string, unknown>,
) {
  if (typeof BroadcastChannel === 'undefined') return
  const ch = new BroadcastChannel(CHANNEL_NAME)
  ch.postMessage({ type, payload, timestamp: Date.now() })
  ch.close()
}
