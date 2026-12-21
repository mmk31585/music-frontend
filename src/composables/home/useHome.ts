import { computed, type ComputedRef } from 'vue'

import type { HomeSectionItem } from '@/services/api/home/types'
import type { HomeFeedSection, RecommendationTrack } from '@/services/api/recommendation'

import { buildPlaybackTrack, mapToPlaybackTracks } from '@/factories/playbackTrack'
import { useHomeApi } from '@/services/api/home'
import { normalizeTrackCard } from '@/services/api/home/types'
import { useLibraryApi } from '@/services/api/library'
import { useRecommendationsApi } from '@/services/api/recommendation'
import { type HomeSectionState, useHomeStore } from '@/stores/home'
import { useUserAuthStore } from '@/stores/user-auth'

const SECTION_TIMEOUT_MS = 12000
const RETRY_DELAY_MS = 1000
const MAX_RETRIES = 2

export const KNOWN_SECTIONS = [
  'new_releases',
  'popular',
  'featured',
  'recently_played',
] as const

export type KnownSectionId = (typeof KNOWN_SECTIONS)[number]

// Shared module-level request orchestration so PageHome and all section
// components coordinate cleanly without duplicate/isolated local refs.
const abortControllers = new Map<string, AbortController>()
const sectionSeq = new Map<string, number>()
const retryCounts = new Map<string, number>()
const retryTimers = new Map<string, ReturnType<typeof setTimeout>>()
let personalizedSeq = 0
let homeRecentlyPlayedEndpointMissing = false

export interface LocalizedHomeFeedSection {
  id: string
  items: HomeSectionItem[]
  seedTrack: HomeSectionItem | null
  subtitle: string
  title: string
  type: string
}

export interface UseHomeResult {
  featuredKind: ComputedRef<'featured' | 'starter_picks'>
  fetchAll: (force?: boolean) => Promise<void>
  fetchPersonalized: (force?: boolean) => Promise<void>
  hasError: ComputedRef<boolean>
  isLoading: ComputedRef<boolean>
  personalizedLoading: ComputedRef<boolean>
  personalizedSections: ComputedRef<LocalizedHomeFeedSection[]>
  refresh: (sectionId: string) => Promise<void>
  sections: ComputedRef<Record<string, UseHomeSectionResult>>
}

export interface UseHomeSectionResult {
  cursor: null | string
  error: null | string
  fetch: (force?: boolean) => Promise<void>
  hasMore: boolean
  isRefreshing: boolean
  items: HomeSectionItem[]
  retry: () => Promise<void>
  sectionId: string
  state: HomeSectionState
}

/**
 * Format duration in seconds to `m:ss` (or `h:mm:ss` for long audio).
 */
export function formatDuration(seconds?: null | number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return ''
  const total = Math.round(seconds)
  const hrs = Math.floor(total / 3600)
  const mins = Math.floor((total % 3600) / 60)
  const secs = total % 60
  const paddedSecs = String(secs).padStart(2, '0')
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${paddedSecs}`
  }
  return `${mins}:${paddedSecs}`
}

/**
 * Shared playback helper: toggles current track, plays with queue when stream URL
 * is present, or resolves playable stream via playTrackById otherwise.
 */
export function playHomeTrack(
  player: {
    currentTrack: { value: null | { id: string } }
    playTrack: (track: ReturnType<typeof buildPlaybackTrack>) => Promise<void>
    playTrackById: (id: string) => Promise<void>
    setQueueAndPlay: (tracks: ReturnType<typeof buildPlaybackTrack>[], startIndex?: number) => Promise<void>
    toggleTrack: (track: ReturnType<typeof buildPlaybackTrack>) => Promise<void>
  },
  item: HomeSectionItem,
  queueItems: HomeSectionItem[] = [],
): void {
  const id = String(item.id)
  if (!id) return

  if (player.currentTrack.value?.id === id) {
    void player.toggleTrack(buildPlaybackTrack(item))
    return
  }

  const hasStreamEndpoint =
    typeof item.audio_url === 'string' &&
    (item.audio_url.includes('/stream') || item.audio_url.includes('/public/media/audio/'))

  if (hasStreamEndpoint) {
    if (queueItems.length > 0) {
      const idx = queueItems.findIndex((t) => String(t.id) === id)
      void player.setQueueAndPlay(mapToPlaybackTracks(queueItems), idx >= 0 ? idx : 0)
      return
    }
    void player.playTrack(buildPlaybackTrack(item))
    return
  }

  // TrackCardResponse / history items may omit audio_url or carry a raw storage URL;
  // let PlayerEngine fetch the resolved playback stream URL directly.
  void player.playTrackById(id)
}

export function useHome(): UseHomeResult {
  const homeApi = useHomeApi()
  const libraryApi = useLibraryApi()
  const recsApi = useRecommendationsApi()
  const auth = useUserAuthStore()
  const store = useHomeStore()

  // Sync store identity only when it changes so we never wipe live data.
  const nextIdentity = auth.isAuthenticated && !auth.isGuest ? 'user' : 'guest'
  if (store.identity !== nextIdentity) {
    store.setIdentity(nextIdentity)
  }

  function updateGlobalFlags(): void {
    let anyError = false
    for (const sid of KNOWN_SECTIONS) {
      const s = store.getSection(sid)
      if (s?.state === 'error') {
        anyError = true
        break
      }
    }
    store.hasError = anyError
  }

  async function fetchRecentlyPlayedWithFallback(): Promise<{
    cursor: null | string
    hasMore: boolean
    items: HomeSectionItem[]
  }> {
    if (!homeRecentlyPlayedEndpointMissing) {
      try {
        const res = await homeApi.getRecentlyPlayed({ limit: 12 })
        return {
          cursor: res.next_cursor,
          hasMore: res.has_more,
          items: res.items,
        }
      } catch (err) {
        const status = getErrorStatus(err)
        if (status === 404) {
          homeRecentlyPlayedEndpointMissing = true
        }
        // Fall through to /library/recently-played
      }
    }

    const libraryItems = await libraryApi.getRecentlyPlayed({ limit: 12 })
    const items = (Array.isArray(libraryItems) ? libraryItems : [])
      .filter((raw) => Boolean(raw && (raw.track_id || (raw as { id?: string }).id) && raw.title))
      .map((raw) =>
        normalizeTrackCard(
          {
            album_id: raw.album_id ?? null,
            album_title: raw.album_title ?? null,
            artist_id: raw.artist_id ?? null,
            artist_name: raw.artist_name ?? null,
            audio_url: raw.audio_url ?? null,
            cover_url: raw.cover_url ?? null,
            duration_seconds: raw.duration_seconds ?? 0,
            id: raw.track_id,
            last_played_at: raw.last_played_at ?? raw.added_at ?? null,
            title: raw.title,
          },
          { assumePlayable: true, sourceSection: 'recently_played' },
        ),
      )

    return { cursor: null, hasMore: false, items }
  }

  async function fetchSection(sectionId: string, force = false): Promise<void> {
    abortSection(sectionId)

    // Guests resolve recently played locally via GuestHistoryStore + POST /tracks/lookup.
    if (sectionId === 'recently_played' && (!auth.isAuthenticated || auth.isGuest)) {
      store.setSectionEmpty(sectionId)
      updateGlobalFlags()
      return
    }

    const cached = store.getSection(sectionId)
    if (!force && cached && cached.state === 'success' && !store.isSectionExpired(sectionId)) {
      return
    }

    const seq = (sectionSeq.get(sectionId) ?? 0) + 1
    sectionSeq.set(sectionId, seq)

    store.setSectionLoading(sectionId)

    const controller = new AbortController()
    abortControllers.set(sectionId, controller)
    const timeoutId = setTimeout(() => controller.abort(), SECTION_TIMEOUT_MS)

    try {
      let items: HomeSectionItem[] = []
      let cursor: null | string = null
      let hasMore = false

      switch (sectionId) {
        case 'featured': {
          const res = await homeApi.getFeatured({ limit: 10 })
          if (sectionSeq.get(sectionId) !== seq) return
          store.setFeaturedKind(res.kind === 'starter_picks' ? 'starter_picks' : 'featured')
          items = res.items
          cursor = res.next_cursor
          hasMore = res.has_more
          break
        }
        case 'new_releases': {
          const res = await homeApi.getNewReleases({ limit: 15, scope: 'home' })
          if (sectionSeq.get(sectionId) !== seq) return
          items = res.items
          cursor = res.next_cursor
          hasMore = res.has_more
          break
        }
        case 'popular': {
          const res = await homeApi.getPopular({ limit: 15 })
          if (sectionSeq.get(sectionId) !== seq) return
          items = res.items
          cursor = res.next_cursor
          hasMore = res.has_more
          break
        }
        case 'recently_played': {
          const res = await fetchRecentlyPlayedWithFallback()
          if (sectionSeq.get(sectionId) !== seq) return
          items = res.items
          cursor = res.cursor
          hasMore = res.hasMore
          break
        }
        default: {
          store.setSectionUnavailable(sectionId, 'بخش ناشناخته')
          updateGlobalFlags()
          return
        }
      }

      clearTimeout(timeoutId)
      abortControllers.delete(sectionId)
      retryCounts.delete(sectionId)

      const validItems = items.filter((item) => Boolean(item?.id && item?.title))
      store.setSectionSuccess(sectionId, validItems, cursor, hasMore)
      updateGlobalFlags()
    } catch (err: unknown) {
      clearTimeout(timeoutId)
      if (sectionSeq.get(sectionId) !== seq) return
      abortControllers.delete(sectionId)

      if (isAbortError(err)) {
        if (cached && cached.items.length > 0) {
          store.markStale(sectionId)
        } else {
          store.setSectionError(sectionId, 'زمان بارگذاری این بخش به پایان رسید')
        }
        updateGlobalFlags()
        return
      }

      const status = getErrorStatus(err)
      const isNonRetryable = status === 401 || status === 403 || status === 404

      if (!isNonRetryable) {
        const retryCount = (retryCounts.get(sectionId) ?? 0) + 1
        if (retryCount <= MAX_RETRIES) {
          retryCounts.set(sectionId, retryCount)
          const timer = setTimeout(() => {
            retryTimers.delete(sectionId)
            void fetchSection(sectionId, true)
          }, RETRY_DELAY_MS * retryCount)
          retryTimers.set(sectionId, timer)
          return
        }
      }

      retryCounts.delete(sectionId)

      if (sectionId === 'recently_played' && status === 404) {
        store.setSectionUnavailable(sectionId, 'تاریخچه پخش موقتاً در دسترس نیست')
      } else if (cached && cached.items.length > 0) {
        store.markStale(sectionId)
      } else {
        store.setSectionError(sectionId, 'خطا در بارگذاری این بخش')
      }
      updateGlobalFlags()
    }
  }

  async function retrySection(sectionId: string): Promise<void> {
    retryCounts.delete(sectionId)
    await fetchSection(sectionId, true)
  }

  async function fetchPersonalized(force = false): Promise<void> {
    if (!auth.isAuthenticated || auth.isGuest) {
      store.resetPersonalized()
      return
    }
    if (!force && store.personalizedFetched && !store.isPersonalizedExpired()) {
      return
    }

    const seq = ++personalizedSeq
    store.setPersonalizedState({ error: null, loading: true })

    try {
      const feed = await recsApi.getHomeFeed()
      if (seq !== personalizedSeq) return

      const rawSections = Array.isArray(feed?.sections) ? feed.sections : []
      // Hydrate recently_played from recommendations only if the primary section is empty/unavailable
      const recentFeed = rawSections.find((s) => s.id === 'recently_played')
      const currentRecent = store.getSection('recently_played')
      if (
        recentFeed?.items?.length &&
        (!currentRecent || currentRecent.items.length === 0)
      ) {
        const localized = localizeRecommendationSection(recentFeed)
        if (localized.items.length > 0) {
          store.setSectionSuccess('recently_played', localized.items, null, false)
        }
      }

      store.setPersonalizedState({
        error: null,
        fetched: true,
        loading: false,
        sections: rawSections,
      })
    } catch {
      if (seq !== personalizedSeq) return
      // Non-blocking and silent on error
      store.setPersonalizedState({
        error: null,
        fetched: true,
        loading: false,
      })
    }
  }

  async function fetchAll(force = false): Promise<void> {
    const id = auth.isAuthenticated && !auth.isGuest ? 'user' : 'guest'
    if (store.identity !== id) {
      store.setIdentity(id)
    }

    store.isLoading = true
    const primaryPromise = Promise.allSettled(
      KNOWN_SECTIONS.map((sid) => fetchSection(sid, force)),
    )
    // Personalized feed is non-blocking and silent on error
    if (auth.isAuthenticated && !auth.isGuest) {
      void fetchPersonalized(force)
    } else {
      store.resetPersonalized()
    }

    await primaryPromise
    store.isLoading = false
    updateGlobalFlags()
  }

  async function refresh(sectionId: string): Promise<void> {
    if (sectionId === 'personalized') {
      await fetchPersonalized(true)
      return
    }
    await retrySection(sectionId)
  }

  const sections = computed<Record<string, UseHomeSectionResult>>(() => {
    const map: Record<string, UseHomeSectionResult> = {}
    for (const sid of KNOWN_SECTIONS) {
      const data = store.getSection(sid)
      map[sid] = {
        cursor: data?.cursor ?? null,
        error: data?.error ?? null,
        fetch: (force?: boolean) => fetchSection(sid, force),
        hasMore: data?.hasMore ?? false,
        isRefreshing: data?.isRefreshing ?? false,
        items: data?.items ?? [],
        retry: () => retrySection(sid),
        sectionId: sid,
        state: data?.state ?? 'loading',
      }
    }
    return map
  })

  const personalizedSections = computed<LocalizedHomeFeedSection[]>(() => {
    const hasPopular = (store.getSection('popular')?.items.length ?? 0) > 0
    return store.personalizedSections
      .filter((section) => {
        if (!section?.items?.length) return false
        // Avoid repeating sections already rendered as first-class home shelves
        if (section.id === 'recently_played') return false
        if (section.id === 'trending' && hasPopular) return false
        return true
      })
      .map(localizeRecommendationSection)
      .filter((section) => section.items.length > 0)
  })

  return {
    featuredKind: computed(() => store.featuredKind),
    fetchAll,
    fetchPersonalized,
    hasError: computed(() => store.hasError),
    isLoading: computed(() => store.isLoading),
    personalizedLoading: computed(() => store.personalizedLoading),
    personalizedSections,
    refresh,
    sections,
  }
}

function abortSection(sectionId: string): void {
  clearRetryTimer(sectionId)
  const controller = abortControllers.get(sectionId)
  if (controller) {
    controller.abort()
    abortControllers.delete(sectionId)
  }
}

function clearRetryTimer(sectionId: string): void {
  const timer = retryTimers.get(sectionId)
  if (timer) {
    clearTimeout(timer)
    retryTimers.delete(sectionId)
  }
}

function getErrorStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined
  const record = err as { response?: { status?: number }; status?: number }
  return record.response?.status ?? record.status
}

function isAbortError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const name = (err as { name?: string }).name
  return name === 'AbortError' || name === 'CanceledError'
}

function localizeRecommendationSection(section: HomeFeedSection): LocalizedHomeFeedSection {
  const id = section.id || ''
  let title = section.title || 'پیشنهاد ویژه'
  let subtitle = section.subtitle ?? ''

  if (id === 'for_you') {
    title = 'پیشنهاد ویژه تو'
    subtitle = 'گلچین‌شده بر اساس شنیده‌هایت'
  } else if (id === 'from_your_artists') {
    title = 'بیشتر از هنرمندان محبوبت'
    subtitle = 'تازه و شنیدنی از صداهایی که دوست داری'
  } else if (id === 'your_genres') {
    title = 'محبوب در سبک‌های مورد علاقه‌ات'
    subtitle = 'هماهنگ با سلیقه موسیقایی تو'
  } else if (id === 'trending') {
    title = 'ترند این روزها'
    subtitle = 'داغ‌ترین آثار همین لحظه'
  } else if (id === 'recently_played') {
    title = 'اخیراً گوش داده‌اید'
    subtitle = 'از جایی که متوقف شدی ادامه بده'
  } else if (id.startsWith('because_of_') && section.seed_track?.title) {
    title = `چون «${section.seed_track.title}» را شنیدی`
    subtitle = 'آثاری با حال‌وهوای مشابه'
  }

  const normalizeRecItem = (raw: RecommendationTrack): HomeSectionItem =>
    normalizeTrackCard(
      {
        album_id: raw.album_id ?? null,
        album_title: raw.album_title ?? null,
        artist_id: raw.artist_id ?? null,
        artist_name: raw.artist_name ?? null,
        audio_url: raw.audio_url ?? null,
        cover_url: raw.cover_url ?? null,
        duration_seconds: raw.duration_seconds ?? 0,
        id: raw.id,
        title: raw.title,
      },
      { assumePlayable: true, sourceSection: id },
    )

  return {
    id,
    items: (section.items ?? [])
      .filter((item) => Boolean(item?.id && item?.title))
      .map(normalizeRecItem),
    seedTrack: section.seed_track?.id ? normalizeRecItem(section.seed_track) : null,
    subtitle,
    title,
    type: section.type ?? 'track',
  }
}
