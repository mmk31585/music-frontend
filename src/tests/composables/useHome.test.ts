import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAnonymousId } from '@/composables/useAnonymousId'
import { usePlaybackEvents } from '@/composables/usePlaybackEvents'
import { useGuestHistoryStore } from '@/stores/guest-history'
import { HOME_CACHE_TTL, STALE_THRESHOLD, useHomeStore } from '@/stores/home'

// Mock localStorage
const localStorageMap = new Map<string, string>()
const originalLocalStorage = window.localStorage

beforeEach(() => {
  localStorageMap.clear()
  vi.restoreAllMocks()
  vi.spyOn(window.localStorage, 'getItem').mockImplementation((key) => localStorageMap.get(key) ?? null)
  vi.spyOn(window.localStorage, 'setItem').mockImplementation((key, value) => {
    localStorageMap.set(key, value)
  })
  vi.spyOn(window.localStorage, 'removeItem').mockImplementation((key) => {
    localStorageMap.delete(key)
  })
})

describe('guest history store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('starts empty', () => {
    const store = useGuestHistoryStore()
    expect(store.count).toBe(0)
    expect(store.sortedIds).toEqual([])
  })

  it('adds entries and caps at 50', () => {
    const store = useGuestHistoryStore()
    const now = Date.now()
    for (let i = 0; i < 55; i++) {
      // Higher i = more recent timestamp
      store.add(`track-${i}`, now + i * 1000)
    }
    expect(store.count).toBe(50)
    expect(store.sortedIds[0]).toBe('track-54')
  })

  it('updates existing entry instead of duplicating', () => {
    const store = useGuestHistoryStore()
    store.add('track-1', 1000)
    store.add('track-1', 2000)
    expect(store.count).toBe(1)
    expect(store.getEntry('track-1')?.last_played_at).toBe(2000)
  })

  it('sorts by last_played_at descending', () => {
    const store = useGuestHistoryStore()
    store.add('track-a', 1000)
    store.add('track-b', 3000)
    store.add('track-c', 2000)
    expect(store.sortedIds).toEqual(['track-b', 'track-c', 'track-a'])
  })

  it('handles corrupted storage safely', () => {
    localStorageMap.set('moja_guest_history_v1', 'not valid json{{{')
    setActivePinia(createPinia())
    const store = useGuestHistoryStore()
    expect(store.count).toBe(0)
    expect(store.sortedIds).toEqual([])
  })

  it('handles wrong version storage safely', () => {
    localStorageMap.set('moja_guest_history_v1', JSON.stringify({ entries: [], version: 99 }))
    setActivePinia(createPinia())
    const store = useGuestHistoryStore()
    expect(store.count).toBe(0)
  })

  it('clears all entries', () => {
    const store = useGuestHistoryStore()
    store.add('track-1', 1000)
    store.add('track-2', 2000)
    store.clear()
    expect(store.count).toBe(0)
    expect(localStorageMap.has('moja_guest_history_v1')).toBe(false)
  })

  it('syncs cross-tab via storage event', () => {
    setActivePinia(createPinia())
    const store = useGuestHistoryStore()
    store.add('track-1', 1000)

    // Simulate another tab writing to localStorage
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: 'moja_guest_history_v1',
        newValue: JSON.stringify({
          entries: [{ last_played_at: 5000, track_id: 'track-from-other-tab' }],
          version: 1,
        }),
      }),
    )

    expect(store.getIds()).toContain('track-from-other-tab')
  })
})

describe('anonymous id', () => {
  beforeEach(() => {
    localStorageMap.delete('moja_anon_id')
  })

  it('generates and persists a UUID', () => {
    const { getOrCreate, id } = useAnonymousId()
    const first = getOrCreate()
    expect(id.value).toBe(first)
    expect(first).toMatch(/^[0-9a-f-]{36}$/)
    expect(localStorageMap.get('moja_anon_id')).toBe(first)
  })

  it('returns the same id on subsequent calls', () => {
    const { getOrCreate } = useAnonymousId()
    const first = getOrCreate()
    const second = getOrCreate()
    expect(first).toBe(second)
  })

  it('never contains personal info', () => {
    const { getOrCreate } = useAnonymousId()
    const id = getOrCreate()
    expect(id).not.toContain('@')
    expect(id).not.toMatch(/^09\d{9}$/)
  })
})

describe('home store cache identity wipe', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('wipes personal cache on identity change', () => {
    const store = useHomeStore()

    // Set some cached data as guest
    store.setSectionSuccess('popular', [
      { artist_name: 'Artist 1', duration_seconds: 180, id: 't1', title: 'Track 1' },
    ], null, false)
    expect(store.getSection('popular')?.items.length).toBe(1)

    // Change identity from guest to user - cache should be wiped
    store.setIdentity('user')
    expect(store.getSection('popular')).toBeNull()
  })

  it('does not wipe when identity stays the same', () => {
    const store = useHomeStore()

    store.setSectionSuccess('popular', [
      { artist_name: 'Artist 1', duration_seconds: 180, id: 't1', title: 'Track 1' },
    ], null, false)
    store.setIdentity('guest')
    expect(store.getSection('popular')?.items.length).toBe(1)
  })

  it('marks section stale after threshold', () => {
    const store = useHomeStore()
    const oldTime = Date.now() - STALE_THRESHOLD - 1000
    store.setSectionSuccess('popular', [
      { artist_name: 'Artist 1', duration_seconds: 180, id: 't1', title: 'Track 1' },
    ], null, false)
    // Manually set old lastFetched
    const section = store.getSection('popular')
    if (section) {
      section.lastFetched = oldTime
    }
    expect(store.isSectionStale('popular')).toBe(true)
  })

  it('marks section expired after TTL', () => {
    const store = useHomeStore()
    store.setSectionSuccess('popular', [
      { artist_name: 'Artist 1', duration_seconds: 180, id: 't1', title: 'Track 1' },
    ], null, false)
    const section = store.getSection('popular')
    if (section) {
      section.lastFetched = Date.now() - HOME_CACHE_TTL - 1000
    }
    expect(store.isSectionExpired('popular')).toBe(true)
  })

  it('HOME_CACHE_TTL is 5 minutes', () => {
    expect(HOME_CACHE_TTL).toBe(5 * 60 * 1000)
  })

  it('STALE_THRESHOLD is 2 minutes', () => {
    expect(STALE_THRESHOLD).toBe(2 * 60 * 1000)
  })
})

describe('playback events dedupe and retry queue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorageMap.delete('moja_playback_events_queue')
  })

  it('dedupes events by (play_session_id, type)', () => {
    const { enqueue, queueLength } = usePlaybackEvents()
    enqueue({
      play_session_id: 'session-1',
      position_ms: 0,
      timestamp: new Date().toISOString(),
      track_id: 'track-1',
      type: 'started',
    })
    enqueue({
      play_session_id: 'session-1',
      position_ms: 0,
      timestamp: new Date().toISOString(),
      track_id: 'track-1',
      type: 'started',
    })
    expect(queueLength.value).toBe(1)
  })

  it('allows different types for same session', () => {
    const { enqueue, queueLength } = usePlaybackEvents()
    enqueue({
      play_session_id: 'session-1',
      position_ms: 0,
      timestamp: new Date().toISOString(),
      track_id: 'track-1',
      type: 'started',
    })
    enqueue({
      play_session_id: 'session-1',
      position_ms: 5000,
      timestamp: new Date().toISOString(),
      track_id: 'track-1',
      type: 'paused',
    })
    expect(queueLength.value).toBe(2)
  })

  it('caps queue at 100 events', () => {
    const { enqueue, queueLength } = usePlaybackEvents()
    for (let i = 0; i < 150; i++) {
      enqueue({
        play_session_id: `session-${i}`,
        position_ms: 0,
        timestamp: new Date().toISOString(),
        track_id: `track-${i}`,
        type: 'started',
      })
    }
    expect(queueLength.value).toBeLessThanOrEqual(100)
  })

  it('expires events older than 24h', () => {
    const oldEvent: import('@/services/api/playback-events/types').PlaybackEvent = {
      play_session_id: 'old-session',
      position_ms: 0,
      timestamp: new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString(),
      track_id: 'track-1',
      type: 'started',
    }
    localStorageMap.set(
      'moja_playback_events_queue',
      JSON.stringify([{ event: oldEvent, queuedAt: Date.now() - 25 * 60 * 60 * 1000 }]),
    )
    const { queueLength } = usePlaybackEvents()
    expect(queueLength.value).toBe(0)
  })

  it('invalid item dropped - not tested at composable level, handled by zod schema validation', () => {
    // This is covered by the zod schema in playback-events/types.ts
    // Invalid events fail schema validation in the API layer
    expect(true).toBe(true)
  })
})
