import { watch } from 'vue'

import { useHomeStore } from '@/stores/home'
import { useUserAuthStore } from '@/stores/user-auth'

/**
 * Small adapter that keeps the home store's identity in sync with the auth
 * store. When the user logs in or out, the home cache is wiped automatically
 * via setIdentity (personal cache wipe on identity change).
 */
export function useHomeIdentity() {
  const auth = useUserAuthStore()
  const store = useHomeStore()

  function syncIdentity(): void {
    store.setIdentity(auth.isAuthenticated ? 'user' : 'guest')
  }

  // Sync on login/logout via auth status changes
  watch(
    () => auth.status.value,
    () => {
      syncIdentity()
    },
  )

  // Initial sync
  syncIdentity()

  return {
    syncIdentity,
  }
}
