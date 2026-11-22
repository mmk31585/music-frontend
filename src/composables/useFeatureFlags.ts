import type { FeatureFlagKey, FeatureFlags } from '@/services/api/feature-flags'

import { useFeatureFlagsApi } from '@/services/api/feature-flags'
import { useFeatureFlagsStore } from '@/stores/feature-flags'

let initPromise: null | Promise<void> = null

export function useFeatureFlags() {
  const store = useFeatureFlagsStore()
  const api = useFeatureFlagsApi()

  async function init() {
    if (store.fetched) return
    if (initPromise) return initPromise
    initPromise = (async () => {
      store.loading = true
      try {
        const res = await api.list()
        if (res) {
          store.setFlags(res as any as FeatureFlags)
        }
      } catch {
        store.setFlags({} as FeatureFlags)
      } finally {
        store.loading = false
      }
    })()
    return initPromise
  }

  function isEnabled(key: string): boolean {
    return store.isEnabled(key as FeatureFlagKey)
  }

  return {
    init,
    isEnabled,
    store,
  }
}
