import { computed, ref } from 'vue'

const ANON_ID_KEY = 'moja_anon_id'

/**
 * Anonymous ID: crypto.randomUUID persisted once.
 * Never contains personal info — purely a random identifier for analytics
 * and guest session tracking.
 */
export function useAnonymousId() {
  const id = ref<null | string>(null)

  function getOrCreate(): string {
    if (id.value) return id.value

    // Try to load from localStorage first
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const stored = window.localStorage.getItem(ANON_ID_KEY)
        if (stored && typeof stored === 'string' && stored.length > 0) {
          id.value = stored
          return id.value
        }
      } catch {
        // Storage unavailable — fall through to in-memory
      }
    }

    // Generate a new UUID
    const newId = crypto.randomUUID()
    id.value = newId

    // Persist once
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(ANON_ID_KEY, newId)
      } catch {
        // Storage unavailable — keep in memory only
      }
    }

    return newId
  }

  return {
    getOrCreate,
    id: computed(() => id.value ?? null),
  }
}
