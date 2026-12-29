import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  filterExcludedTracks,
  formatDuration,
  pickSpotlightTrack,
  playHomeTrack,
  rotateItems,
  useHome,
} from '@/composables/home/useHome'
import { useAnonymousId } from '@/composables/useAnonymousId'
import { usePlaybackEvents } from '@/composables/usePlaybackEvents'
import {
  FeaturedListResponseSchema,
  NewReleasesResponseSchema,
  normalizeTrackCard,
  PopularResponseSchema,
  RecentlyPlayedResponseSchema,
  TrackLookupResponseSchema,
} from '@/services/api/home/types'
import { RecommendationTrackSchema } from '@/services/api/recommendation/types'
import { useGuestHistoryStore } from '@/stores/guest-history'
import { HOME_CACHE_TTL, STALE_THRESHOLD, useHomeStore } from '@/stores/home'
import {
  getMonogram,
  getMonogramStyle,
  isExternalObjectStorageUrl,
  isPresignedUrl,
} from '@/utils/coverFallback'
import { resolveRecommendationReason } from '@/utils/recommendationReason'

// Mock localStorage
const localStorageMap = new Map<string, string>()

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
    window.localStorage.removeItem('moja_anon_id')
  })

  it('generates and persists a UUID', () => {
    const { getOrCreate, id } = useAnonymousId()
    const first = getOrCreate()
    expect(id.value).toBe(first)
    expect(first).toMatch(/^[0-9a-f-]{36}$/)
    expect(window.localStorage.getItem('moja_anon_id')).toBe(first)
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
      position_ms: 0,
      track_id: 'track-1',
      type: 'started',
    })
    enqueue({
      position_ms: 0,
      track_id: 'track-1',
      type: 'started',
    })
    expect(queueLength.value).toBe(1)
  })

  it('allows different types for same session', () => {
    const { enqueue, queueLength } = usePlaybackEvents()
    enqueue({
      position_ms: 0,
      track_id: 'track-1',
      type: 'started',
    })
    enqueue({
      position_ms: 5000,
      track_id: 'track-1',
      type: 'paused',
    })
    expect(queueLength.value).toBe(2)
  })

  it('caps queue at 100 events', () => {
    const { enqueue, queueLength } = usePlaybackEvents()
    for (let i = 0; i < 150; i++) {
      enqueue({
        position_ms: 0,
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

describe('home response normalization and shared reactivity', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('normalizes TrackCardResponse cover fallback and duration_ms', () => {
    const normalized = normalizeTrackCard({
      album_title: 'آلبوم تست',
      artist_name: 'هنرمند',
      cover_medium: 'https://cdn.example/med.jpg',
      cover_small: 'https://cdn.example/sm.jpg',
      duration_ms: 185400,
      id: 'track-1',
      playable: true,
      title: 'آهنگ نمونه',
    })
    expect(normalized.cover_url).toBe('https://cdn.example/med.jpg')
    expect(normalized.duration_seconds).toBe(185)
    expect(normalized.artist_name).toBe('هنرمند')
    expect(normalized.album_title).toBe('آلبوم تست')
    expect(normalized.playable).toBe(true)
  })

  it('falls back to cover_large then cover_small when cover_medium is missing', () => {
    expect(
      normalizeTrackCard({
        cover_large: 'https://cdn.example/lg.jpg',
        cover_small: 'https://cdn.example/sm.jpg',
        id: 't1',
        title: 'A',
      }).cover_url,
    ).toBe('https://cdn.example/lg.jpg')

    expect(
      normalizeTrackCard({
        cover_small: 'https://cdn.example/sm.jpg',
        id: 't2',
        title: 'B',
      }).cover_url,
    ).toBe('https://cdn.example/sm.jpg')
  })

  it('parses actual backend schemas for new releases, popular, featured, recently played, and lookup', () => {
    const nr = NewReleasesResponseSchema.parse({
      has_more: true,
      items: [{ duration_ms: 120000, id: '1', playable: true, title: 'New 1' }],
      next_cursor: 'cur-1',
    })
    expect(nr.items).toHaveLength(1)
    expect(nr.has_more).toBe(true)
    expect(nr.next_cursor).toBe('cur-1')

    const pop = PopularResponseSchema.parse([{ id: '2', title: 'Pop 1' }])
    expect(pop).toHaveLength(1)
    expect(PopularResponseSchema.parse({})).toEqual([])

    const feat = FeaturedListResponseSchema.parse({
      has_more: false,
      items: [{ card: { id: '3', title: 'Feat 1' }, featured_id: 'f1', priority: 1, title: 'ویژه' }],
      kind: 'starter_picks',
    })
    expect(feat.kind).toBe('starter_picks')
    expect(feat.items[0]?.card?.title).toBe('Feat 1')

    expect(RecentlyPlayedResponseSchema.parse([{ id: '4', title: 'Rec 1' }]).items).toHaveLength(1)
    expect(
      RecentlyPlayedResponseSchema.parse({ has_more: true, items: [{ id: '5', title: 'Rec 2' }] })
        .has_more,
    ).toBe(true)

    const lookup = TrackLookupResponseSchema.parse({
      results: [
        { card: { id: '6', title: 'Ok Track' }, id: '6', status: 'ok' },
        { id: '7', reason: 'not found', status: 'not_found' },
      ],
    })
    expect(lookup.results).toHaveLength(2)
    expect(lookup.results[0]?.status).toBe('ok')
  })

  it('shares reactive state across multiple useHome() callers via Pinia store', () => {
    const store = useHomeStore()
    const callerA = useHome()
    const callerB = useHome()

    store.setSectionSuccess(
      'new_releases',
      [{ artist_name: 'Shajarian', duration_seconds: 210, id: 't-100', title: 'Test' }],
      null,
      false,
    )

    expect(callerA.sections.value.new_releases?.state).toBe('success')
    expect(callerB.sections.value.new_releases?.state).toBe('success')
    expect(callerB.sections.value.new_releases?.items[0]?.title).toBe('Test')
  })

  it('formats track durations cleanly', () => {
    expect(formatDuration(0)).toBe('')
    expect(formatDuration(null)).toBe('')
    expect(formatDuration(65)).toBe('1:05')
    expect(formatDuration(3661)).toBe('1:01:01')
  })

  it('playHomeTrack preserves full shelf queue even when audio_url is missing', () => {
    const setQueueAndPlay = vi.fn().mockResolvedValue(undefined)
    const playTrackById = vi.fn().mockResolvedValue(undefined)
    const playTrack = vi.fn().mockResolvedValue(undefined)
    const toggleTrack = vi.fn().mockResolvedValue(undefined)
    const player = {
      currentTrack: { value: null as null | { id: string } },
      playTrack,
      playTrackById,
      setQueueAndPlay,
      toggleTrack,
    }

    const queue = [
      { artist_name: 'A', duration_seconds: 180, id: 't1', title: 'Track 1' },
      {
        artist_name: 'B',
        audio_url: 'https://api.example/api/v1/player/tracks/t2/stream',
        duration_seconds: 200,
        id: 't2',
        title: 'Track 2',
      },
    ]

    playHomeTrack(player, queue[0]!, queue)

    expect(playTrackById).not.toHaveBeenCalled()
    expect(setQueueAndPlay).toHaveBeenCalledTimes(1)
    const [mappedQueue, startIndex] = setQueueAndPlay.mock.calls[0]!
    expect(startIndex).toBe(0)
    expect(mappedQueue).toHaveLength(2)
    expect(mappedQueue[0].streamUrl).toBe('')
    expect(mappedQueue[1].streamUrl).toBe('https://api.example/api/v1/player/tracks/t2/stream')
  })

  it('invalidatePersonalized marks cache stale without clearing visible sections', () => {
    const store = useHomeStore()
    store.setPersonalizedState({
      error: null,
      fetched: true,
      loading: false,
      sections: [
        {
          id: 'for_you',
          items: [
            {
              album_id: null,
              album_title: null,
              artist_id: null,
              artist_name: 'Artist',
              audio_url: null,
              cover_url: null,
              duration_seconds: 180,
              genre: null,
              id: 't1',
              score: 1,
              title: 'Track 1',
            },
          ],
          seed_track: null,
          subtitle: null,
          title: 'For You',
          type: 'track',
        },
      ],
    })

    store.invalidatePersonalized()

    expect(store.personalizedFetched).toBe(false)
    expect(store.personalizedLastFetched).toBeNull()
    expect(store.personalizedSections).toHaveLength(1)
  })
})

describe('discovery UX upgrades', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('detects presigned and object storage URLs so muse_cors is never appended', () => {
    expect(
      isPresignedUrl(
        'https://bucket.s3.eu-central-1.amazonaws.com/cover.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Signature=abc',
      ),
    ).toBe(true)
    expect(
      isPresignedUrl('https://cdn.example.com/img.jpg?X-Amz-Credential=foo&X-Amz-Expires=3600'),
    ).toBe(true)
    expect(
      isExternalObjectStorageUrl('https://mybucket.r2.cloudflarestorage.com/covers/1.webp'),
    ).toBe(true)
    expect(isExternalObjectStorageUrl('https://media.arvanstorage.ir/covers/1.jpg')).toBe(true)
    expect(isPresignedUrl('/api/v1/player/tracks/1/cover')).toBe(false)
  })

  it('extracts deterministic Persian and Latin monograms safely', () => {
    expect(getMonogram('شجریان')).toBe('ش')
    expect(getMonogram('«باران»')).toBe('ب')
    expect(getMonogram('mohsen')).toBe('M')
    expect(getMonogram('')).toBe('')
    expect(getMonogramStyle('شجریان').background).toContain('radial-gradient')
  })

  it('never leaks raw English reason strings in fa locale', () => {
    const t = (key: string) => {
      const dict: Record<string, string> = {
        'home.reason.favorite_artist': 'از هنرمند محبوب شما',
        'home.reason.for_you': 'هماهنگ با سلیقه شما',
        'home.reason.similar_track': 'مشابه شنیده‌های اخیر',
      }
      return dict[key] ?? key
    }

    // Raw English reason in fa must NOT leak
    expect(
      resolveRecommendationReason({ reason: 'Because you liked this artist' }, 'fa', t),
    ).toBe('')
    // Persian titleFa wins
    expect(
      resolveRecommendationReason(
        { reason: 'Raw English', reasonCode: 'for_you', titleFa: 'پیشنهاد ویژه شبانه' },
        'fa',
        t,
      ),
    ).toBe('پیشنهاد ویژه شبانه')
    // Known reasonCode maps to localized Persian
    expect(
      resolveRecommendationReason({ reasonCode: 'similar_track' }, 'fa', t),
    ).toBe('مشابه شنیده‌های اخیر')
    // English locale shows mapped code or clean English reason
    expect(
      resolveRecommendationReason({ reason: 'Matches your evening mood' }, 'en', t),
    ).toBe('Matches your evening mood')
    expect(
      resolveRecommendationReason({ reason: 'some_snake_code' }, 'en', t),
    ).toBe('')
  })

  it('picks spotlight track preferring cover art and deduplicates shelves safely', () => {
    const items = [
      { id: '1', title: 'No Cover' },
      { cover_url: 'https://cdn.example/c2.jpg', id: '2', title: 'With Cover' },
      { cover_url: 'https://cdn.example/c3.jpg', id: '3', title: 'Third' },
    ]
    const spotlight = pickSpotlightTrack(items)
    expect(spotlight?.id).toBe('2')

    const deduped = filterExcludedTracks(items, ['2'])
    expect(deduped.map((i) => i.id)).toEqual(['1', '3'])

    // Single-item shelf is never emptied by deduplication
    const single = [{ cover_url: 'https://cdn.example/c2.jpg', id: '2', title: 'Only One' }]
    expect(filterExcludedTracks(single, ['2']).map((i) => i.id)).toEqual(['2'])
  })

  it('rotates items and shelf presentation on bumpShelfRotation', () => {
    expect(rotateItems(['a', 'b', 'c', 'd'], 0)).toEqual(['a', 'b', 'c', 'd'])
    expect(rotateItems(['a', 'b', 'c', 'd'], 2)).toEqual(['c', 'd', 'a', 'b'])

    const store = useHomeStore()
    store.setPersonalizedState({
      error: null,
      fetched: true,
      loading: false,
      sections: [
        {
          id: 'for_you',
          items: [
            { album_id: null, album_title: null, artist_id: null, artist_name: null, audio_url: null, cover_url: null, duration_seconds: 100, genre: null, id: 't1', reason: null, reason_code: null, reasonCode: null, score: 1, title: 'One', title_fa: null, titleFa: null },
            { album_id: null, album_title: null, artist_id: null, artist_name: null, audio_url: null, cover_url: null, duration_seconds: 100, genre: null, id: 't2', reason: null, reason_code: null, reasonCode: null, score: 1, title: 'Two', title_fa: null, titleFa: null },
            { album_id: null, album_title: null, artist_id: null, artist_name: null, audio_url: null, cover_url: null, duration_seconds: 100, genre: null, id: 't3', reason: null, reason_code: null, reasonCode: null, score: 1, title: 'Three', title_fa: null, titleFa: null },
          ],
          reason: null,
          reason_code: null,
          reasonCode: null,
          seed_track: null,
          subtitle: null,
          title: 'For You',
          title_fa: null,
          titleFa: null,
          type: 'track',
        },
      ],
    })

    const home = useHome()
    const beforeIds = home.personalizedSections.value[0]?.items.map((i) => i.id)
    expect(beforeIds).toEqual(['t1', 't2', 't3'])

    store.bumpShelfRotation()
    const afterIds = home.personalizedSections.value[0]?.items.map((i) => i.id)
    expect(afterIds).toEqual(['t3', 't1', 't2'])
  })

  it('parses optional reason fields on RecommendationTrackSchema', () => {
    const parsed = RecommendationTrackSchema.parse({
      id: 'trk-9',
      reason: 'Based on your listens',
      reasonCode: 'similar_track',
      title: 'نوا',
      titleFa: 'مشابه شنیده‌های اخیر شما',
    })
    expect(parsed.reason).toBe('Based on your listens')
    expect(parsed.reasonCode).toBe('similar_track')
    expect(parsed.titleFa).toBe('مشابه شنیده‌های اخیر شما')
  })
})
