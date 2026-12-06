import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { useTracksApi } from '@/services/api/catalog/tracks'
import { TrackSchema } from '@/services/api/catalog/tracks/types'

export const GUEST_HISTORY_VERSION = 1
export const GUEST_HISTORY_MAX = 50
export const GUEST_HISTORY_KEY = 'moja_guest_history_v1'

interface GuestHistoryData {
  entries: GuestHistoryEntry[]
  version: number
}

interface GuestHistoryEntry {
  last_played_at: number
  track_id: string
}

const emptyData: GuestHistoryData = {
  entries: [],
  version: GUEST_HISTORY_VERSION,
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
  return { entries: validEntries, version: GUEST_HISTORY_VERSION }
}

function safeParse(json: null | string): GuestHistoryData {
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
      localStorage.setItem(GUEST_HISTORY_KEY, serialize({ entries: entries.value, version: GUEST_HISTORY_VERSION }))
    } catch {
      // Storage unavailable — keep in memory only
    }
  }

  function add(trackId: string, playedAt: number = Date.now()): void {
    // Remove existing entry for this track
    entries.value = entries.value.filter((e) => e.track_id !== trackId)
    // Prepend new entry
    entries.value.unshift({ last_played_at: playedAt, track_id: trackId })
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

  /**
   * Resolve guest history track IDs to Track cards via POST /tracks/lookup.
   * Drops unavailable or invalid items. Returns cards sorted by last_played_at.
   */
  async function resolveToCards(): Promise<InstanceType<typeof TrackSchema>[]> {
    const ids = sortedIds.value
    if (ids.length === 0) return []

    const api = useTracksApi()
    let response: { not_found: string[]; tracks: InstanceType<typeof TrackSchema>[]; }
    try {
      response = await api.lookupTracks({ track_ids: ids })
    } catch {
      return []
    }

    // Drop not_found and validate each track against schema
    const notFound = new Set(response.not_found)
    const validCards: InstanceType<typeof TrackSchema>[] = []

    for (const track of response.tracks) {
      if (notFound.has(track.id)) continue
      const parsed = TrackSchema.safeParse(track)
      if (!parsed.success) {
        console.warn('[guest-history] Dropping invalid track card:', track.id, parsed.error.message)
        continue
      }
      validCards.push(parsed.data)
    }

    // Sort by last_played_at (newest first)
    const playedAtMap = new Map(entries.value.map((e) => [e.track_id, e.last_played_at]))
    validCards.sort((a, b) => {
      const atA = playedAtMap.get(a.id as string) ?? 0
      const atB = playedAtMap.get(b.id as string) ?? 0
      return atB - atA
    })

    return validCards
  }

  /**
   * Replace guest history with server history on login.
   * Server history is authoritative in MVP — no merge.
   */
  function replaceWithServer(items: Array<{ played_at: string; track_id: string; }>): void {
    const parsed: GuestHistoryEntry[] = items
      .filter((i) => i.track_id && i.played_at)
      .map((i) => ({
        last_played_at: new Date(i.played_at).getTime(),
        track_id: i.track_id,
      }))
      .filter((e) => !isNaN(e.last_played_at))

    // Remove duplicates by track_id, keep latest
    const byTrack = new Map<string, GuestHistoryEntry>()
    for (const entry of parsed) {
      const existing = byTrack.get(entry.track_id)
      if (!existing || entry.last_played_at > existing.last_played_at) {
        byTrack.set(entry.track_id, entry)
      }
    }

    entries.value = Array.from(byTrack.values()).sort(
      (a, b) => b.last_played_at - a.last_played_at,
    )
    if (entries.value.length > GUEST_HISTORY_MAX) {
      entries.value = entries.value.slice(0, GUEST_HISTORY_MAX)
    }
    save()
  }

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
    replaceWithServer,
    resolveToCards,
    sortedIds,
  }
})
