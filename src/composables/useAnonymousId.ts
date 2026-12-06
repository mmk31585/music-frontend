import { ref } from 'vue'

const ANON_ID_KEY = 'moja_anon_id'

let _anonId: string | null = null

export function useAnonymousId() {
  const id = ref<string | null>(null)

  function getOrCreate(): string {
    if (_anonId) return _anonId

    try {
      const stored = localStorage.getItem(ANON_ID_KEY)
      if (stored) {
        _anonId = stored
        id.value = stored
        return stored
      }
    } catch {
      // Storage unavailable — generate in-memory only
    }

    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0
            const v = c === 'x' ? r : (r & 0x3) | 0x8
            return v.toString(16)
          })

    _anonId = generated
    id.value = generated

    try {
      localStorage.setItem(ANON_ID_KEY, generated)
    } catch {
      // Storage unavailable — in-memory only
    }

    return generated
  }

  return {
    id,
    getOrCreate,
  }
}
