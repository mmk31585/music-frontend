import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

export const GUEST_HISTORY_VERSION = 1
export const GUEST_HISTORY_MAX = 50
export const GUEST_HISTORY_KEY = 'moja_guest_history_v1'

interface GuestHistoryEntry {
  track_id: string
  last_played_at: number
}

interface GuestHistoryData {
  version: number
  entries: GuestHistoryEntry[]
}

const emptyData: GuestHistoryData = {
  version: GUEST_HISTORY_VERSION,
  entries: [],
}

function parseGuestHistory(raw: unknown): GuestHistoryData {
  if (!raw || typeof raw !== 'object') return { ...emptyData }
  const data = raw as Partial<GuestHistoryData>
  if (data.version !== GUEST_HISTORY_VERSION) return { ...emptyData }
  if (!Array.isArray(data.entries)) return { ...emptyData }
  const validEntries: GuestHistoryEntry[] = data.entries.filter(
    (e): e is GuestHistoryEntry =>
      e && typeof e.track_id === 'string' && typeof e.last_played_at === 'number',
  )
  return { version: GUEST_HISTORY_VERSION, entries: validEntries }
}

function safeParse(json: string | null): GuestHistoryData {
  if (!json) return { ...emptyData }
  try {
    return parseGuestHistory(JSON.parse(json))
  } catch {
    return { ...emptyData }
  }
}

function serialize(data: GuestHistoryData): string {
  return JSON.stringify(data)
}

export const useGuestHistoryStore = defineStore('guest-history', () => {
  const entries = ref<GuestHistoryEntry[]>([])

  function load(): void {
    try {
      const raw = localStorage.getItem(GUEST_HISTORY_KEY)
      entries.value = safeParse(raw).entries
    } catch {
      entries.value = []
    }
  }

  function save(): void {
    try {
      localStorage.setItem(GUEST_HISTORY_KEY, serialize({ version: GUEST_HISTORY_VERSION, entries: entries.value }))
    } catch {
      // Storage unavailable — keep in memory only
    }
  }

  function add(trackId: string, playedAt: number = Date.now()): void {
    // Remove existing entry for this track
    entries.value = entries.value.filter((e) => e.track_id !== trackId)
    // Prepend new entry
    entries.value.unshift({ track_id: trackId, last_played_at: playedAt })
    // Cap at max
    if (entries.value.length > GUEST_HISTORY_MAX) {
      entries.value = entries.value.slice(0, GUEST_HISTORY_MAX)
    }
    save()
  }

  function remove(trackId: string): void {
    entries.value = entries.value.filter((e) => e.track_id !== trackId)
    save()
  }

  function clear(): void {
    entries.value = []
    try {
      localStorage.removeItem(GUEST_HISTORY_KEY)
    } catch {
      // Ignore
    }
  }

  function getIds(): string[] {
    return entries.value.map((e) => e.track_id)
  }

  function getEntry(trackId: string): GuestHistoryEntry | undefined {
    return entries.value.find((e) => e.track_id === trackId)
  }

  const sortedIds = computed(() => {
    return [...entries.value]
      .sort((a, b) => b.last_played_at - a.last_played_at)
      .map((e) => e.track_id)
  })

  const count = computed(() => entries.value.length)

  // Load on init
  load()

  // Cross-tab sync: listen for storage events from other tabs
  if (typeof window !== 'undefined') {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === GUEST_HISTORY_KEY) {
        entries.value = safeParse(e.newValue).entries
      }
    }
    window.addEventListener('storage', handleStorage)
  }

  return {
    add,
    clear,
    count,
    getEntry,
    getIds,
    remove,
    sortedIds,
  }
})
