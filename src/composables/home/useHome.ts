import { computed, type ComputedRef } from 'vue'

import type { HomeSectionItem } from '@/services/api/home/types'
import type { HomeFeedSection, RecommendationTrack } from '@/services/api/recommendation'

import { buildPlaybackTrack } from '@/factories/playbackTrack'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { useHomeApi } from '@/services/api/home'
import { normalizeTrackCard } from '@/services/api/home/types'
import { useLibraryApi } from '@/services/api/library'
import { useRecommendationsApi } from '@/services/api/recommendation'
import { useGuestHistoryStore } from '@/stores/guest-history'
import { type HomeSectionState, useHomeStore } from '@/stores/home'
import { useUserAuthStore } from '@/stores/user-auth'
import { isFreshPresignedUrl, resolveCoverField } from '@/utils/coverFallback'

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
let refreshNonceCounter = 0
let lastGuestSeedKey = ''
let homeRecentlyPlayedEndpointMissing = false

export interface PersonalizedFetchOptions {
  hour?: number
  refresh?: string
}

export interface LocalizedHomeFeedSection {
  id: string
  items: HomeSectionItem[]
  reason?: null | string
  reason_code?: null | string
  reasonCode?: null | string
  seedTrack: HomeSectionItem | null
  subtitle: string
  title: string
  title_fa?: null | string
  titleFa?: null | string
  type: string
}

export interface UseHomeResult {
  featuredKind: ComputedRef<'featured' | 'starter_picks'>
  fetchAll: (force?: boolean) => Promise<void>
  fetchPersonalized: (force?: boolean, options?: PersonalizedFetchOptions) => Promise<void>
  hasError: ComputedRef<boolean>
  isLoading: ComputedRef<boolean>
  personalizedLoading: ComputedRef<boolean>
  personalizedSections: ComputedRef<LocalizedHomeFeedSection[]>
  refresh: (sectionId: string) => Promise<void>
  refreshPersonalized: () => Promise<void>
  sections: ComputedRef<Record<string, UseHomeSectionResult>>
}

/**
 * Picks the canonical hero spotlight track (preferring an item with cover art)
 * so PageHome, HomeGreetingHero, and immediate shelves agree on deduplication.
 */
export function pickSpotlightTrack(candidates: HomeSectionItem[]): HomeSectionItem | null {
  if (!candidates.length) return null
  return (
    candidates.find((item) => Boolean(resolveCoverField(item))) ??
    candidates[0] ??
    null
  )
}

/**
 * Deterministically rotates an array by `offset` positions without mutating or dropping items.
 */
export function rotateItems<T>(items: T[], offset: number): T[] {
  if (items.length <= 1 || offset <= 0) return items
  const shift = offset % items.length
  if (shift === 0) return items
  return [...items.slice(shift), ...items.slice(0, shift)]
}

/**
 * Filters excluded track IDs (e.g. hero spotlight) out of a shelf while
 * preserving the original items if removing them would leave the shelf empty.
 */
export function filterExcludedTracks(
  items: HomeSectionItem[],
  excludeIds?: ReadonlyArray<number | string>,
): HomeSectionItem[] {
  if (!excludeIds || excludeIds.length === 0 || items.length <= 1) return items
  const excluded = new Set(excludeIds.map((id) => String(id)))
  const filtered = items.filter((item) => !excluded.has(String(item.id)))
  return filtered.length > 0 ? filtered : items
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
 * Shared playback helper: toggles current track, always preserves full shelf queue
 * when `queueItems` is provided (PlayerEngine resolves missing stream URLs on demand).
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

  if (queueItems.length > 0) {
    const idx = queueItems.findIndex((t) => String(t.id) === id)
    void player.setQueueAndPlay(queueItems.map(toQueuePlaybackTrack), idx >= 0 ? idx : 0)
    return
  }

  if (isResolvedStreamUrl(item.audio_url)) {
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
  const tracksApi = useTracksApi()
  const guestHistory = useGuestHistoryStore()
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
      .map((raw) => {
        const record = raw as unknown as Record<string, unknown>
        return normalizeTrackCard(
          {
            album_id: raw.album_id ?? null,
            album_title: raw.album_title ?? null,
            artist_id: raw.artist_id ?? null,
            artist_name: raw.artist_name ?? null,
            audio_url: raw.audio_url ?? null,
            cover_large: (record.cover_large as null | string) ?? null,
            cover_medium: (record.cover_medium as null | string) ?? null,
            cover_small: (record.cover_small as null | string) ?? null,
            cover_url: raw.cover_url ?? null,
            coverUrl: (record.coverUrl as null | string) ?? null,
            duration_seconds: raw.duration_seconds ?? 0,
            id: raw.track_id,
            image_url: (record.image_url as null | string) ?? null,
            imageUrl: (record.imageUrl as null | string) ?? null,
            last_played_at: raw.last_played_at ?? raw.added_at ?? null,
            thumbnail: (record.thumbnail as null | string) ?? null,
            title: raw.title,
            track_cover_url: (record.track_cover_url as null | string) ?? null,
          },
          { assumePlayable: true, sourceSection: 'recently_played' },
        )
      })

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

  async function fetchGuestPersonalized(
    force = false,
    options?: PersonalizedFetchOptions,
  ): Promise<void> {
    const seedIds = guestHistory.sortedIds.slice(0, 2)
    if (seedIds.length === 0) {
      lastGuestSeedKey = ''
      store.resetPersonalized()
      return
    }

    const seedKey = seedIds.join(',')
    if (
      !force &&
      seedKey === lastGuestSeedKey &&
      store.personalizedFetched &&
      !store.isPersonalizedExpired()
    ) {
      return
    }

    const seq = ++personalizedSeq
    store.setPersonalizedState({ error: null, loading: true })

    try {
      const similarParams: { hour?: number; limit: number; refresh?: string } = { limit: 10 }
      if (options?.refresh) similarParams.refresh = options.refresh
      if (options?.hour !== undefined) similarParams.hour = options.hour

      const [lookupResult, ...similarResults] = await Promise.allSettled([
        tracksApi.lookupTracks({ ids: seedIds }),
        ...seedIds.map((seedId) => recsApi.getSimilar(seedId, similarParams)),
      ])
      if (seq !== personalizedSeq) return

      const seedMetaById = new Map<string, RecommendationTrack>()
      if (lookupResult.status === 'fulfilled') {
        for (const entry of lookupResult.value?.results ?? []) {
          if (entry.status === 'ok' && entry.card) {
            const card = normalizeTrackCard(
              entry.card as Parameters<typeof normalizeTrackCard>[0],
              { assumePlayable: true, sourceSection: 'guest_seed' },
            )
            if (card.id && card.title) {
              seedMetaById.set(String(card.id), {
                album_id: card.album_id != null ? String(card.album_id) : null,
                album_title: card.album_title ?? null,
                artist_id: card.artist_id != null ? String(card.artist_id) : null,
                artist_name: card.artist_name ?? null,
                audio_url: card.audio_url ?? null,
                cover_url: card.cover_url ?? null,
                duration_seconds: card.duration_seconds ?? 0,
                genre: null,
                id: String(card.id),
                reason: null,
                reason_code: null,
                reasonCode: null,
                score: 0,
                title: card.title,
                title_fa: null,
                titleFa: null,
              })
            }
          }
        }
      }

      const guestSections: HomeFeedSection[] = []
      seedIds.forEach((seedId, index) => {
        const res = similarResults[index]
        if (!res || res.status !== 'fulfilled') return
        const items = (res.value?.items ?? []).filter(
          (item) => Boolean(item?.id && item?.title && String(item.id) !== seedId),
        )
        if (items.length === 0) return

        const seedTrack = seedMetaById.get(seedId) ?? null
        guestSections.push({
          id: `because_of_${seedId}`,
          items,
          reason: null,
          reason_code: 'similar_track',
          reasonCode: 'similar_track',
          seed_track: seedTrack,
          subtitle: 'آثاری با حال‌وهوای مشابه',
          title: seedTrack?.title
            ? `چون به «${seedTrack.title}» گوش دادید`
            : 'مشابه آهنگ‌هایی که شنیدید',
          title_fa: null,
          titleFa: null,
          type: 'track',
        })
      })

      lastGuestSeedKey = seedKey
      store.setPersonalizedState({
        error: null,
        fetched: true,
        loading: false,
        sections: guestSections,
      })
    } catch {
      if (seq !== personalizedSeq) return
      store.setPersonalizedState({
        error: null,
        fetched: true,
        loading: false,
      })
    }
  }

  async function fetchPersonalized(
    force = false,
    options?: PersonalizedFetchOptions,
  ): Promise<void> {
    if (!auth.isAuthenticated || auth.isGuest) {
      await fetchGuestPersonalized(force, options)
      return
    }
    lastGuestSeedKey = ''
    if (!force && store.personalizedFetched && !store.isPersonalizedExpired()) {
      return
    }

    const seq = ++personalizedSeq
    store.setPersonalizedState({ error: null, loading: true })

    try {
      const feedParams =
        options?.refresh || options?.hour !== undefined
          ? { hour: options.hour, refresh: options.refresh }
          : undefined
      const feed = await recsApi.getHomeFeed(feedParams)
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

  async function refreshPersonalized(): Promise<void> {
    const refreshNonce = `${Date.now().toString(36)}-${++refreshNonceCounter}`
    const hour = new Date().getHours()
    store.bumpShelfRotation()
    await fetchPersonalized(true, { hour, refresh: refreshNonce })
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
    // Personalized feed is non-blocking and silent on error (supports both auth & guest)
    void fetchPersonalized(force)

    await primaryPromise
    store.isLoading = false
    updateGlobalFlags()
  }

  async function refresh(sectionId: string): Promise<void> {
    if (sectionId === 'personalized') {
      await refreshPersonalized()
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
    const rotation = store.shelfRotationOffset
    const mapped = store.personalizedSections
      .filter((section) => {
        if (!section?.items?.length) return false
        // Avoid repeating sections already rendered as first-class home shelves
        if (section.id === 'recently_played') return false
        if ((section.id === 'trending' || section.id === 'popular') && hasPopular) return false
        return true
      })
      .map(localizeRecommendationSection)
      .filter((section) => section.items.length > 0)
      .map((section, idx) =>
        rotation > 0
          ? { ...section, items: rotateItems(section.items, rotation * 2 + idx) }
          : section,
      )

    if (rotation > 0 && mapped.length > 2) {
      const [first, ...rest] = mapped
      return [first!, ...rotateItems(rest, rotation)]
    }
    return mapped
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
    refreshPersonalized,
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

function isResolvedStreamUrl(url?: null | string): boolean {
  return (
    typeof url === 'string' &&
    (url.includes('/stream') ||
      url.includes('/public/media/audio/') ||
      isFreshPresignedUrl(url))
  )
}

function localizeRecommendationSection(section: HomeFeedSection): LocalizedHomeFeedSection {
  const id = section.id || ''
  let title = section.title || 'پیشنهاد ویژه'
  let subtitle = section.subtitle ?? ''

  if (id === 'for_you') {
    title = 'پیشنهاد ویژه برای شما'
    subtitle = 'گلچین‌شده بر اساس شنیده‌ها و علایق شما'
  } else if (id === 'from_your_artists') {
    title = 'بیشتر از هنرمندان محبوب شما'
    subtitle = 'آثار تازه و شنیدنی از صداهایی که دوست دارید'
  } else if (id === 'your_genres') {
    title = 'محبوب در سبک‌های مورد علاقه شما'
    subtitle = 'هماهنگ با سلیقه موسیقایی شما'
  } else if (id === 'discover_weekly') {
    title = 'کشف هفتگی'
    subtitle = 'آثار تازه متناسب با سلیقه شما'
  } else if (id === 'hidden_gems') {
    title = 'کشف‌های کمتر شنیده‌شده'
    subtitle = 'آهنگ‌هایی که هنوز امتحان نکرده‌اید'
  } else if (id === 'taste_breaker') {
    title = 'کشف تازه بیرون از عادت'
    subtitle = 'انتخاب‌های تازه خارج از سبک همیشگی شما'
  } else if (id === 'trending') {
    title = 'ترند این روزها'
    subtitle = 'داغ‌ترین آثار همین لحظه'
  } else if (id === 'recently_played') {
    title = 'اخیراً گوش داده‌اید'
    subtitle = 'از جایی که متوقف شدید ادامه دهید'
  } else if (id.startsWith('because_of_')) {
    title = section.seed_track?.title
      ? `چون به «${section.seed_track.title}» گوش دادید`
      : 'مشابه آهنگ‌هایی که شنیدید'
    subtitle = 'آثاری با حال‌وهوای مشابه'
  }

  const normalizeRecItem = (raw: RecommendationTrack): HomeSectionItem => {
    const record = raw as unknown as Record<string, unknown>
    return normalizeTrackCard(
      {
        album_id: raw.album_id ?? null,
        album_title: raw.album_title ?? null,
        artist_id: raw.artist_id ?? null,
        artist_name: raw.artist_name ?? null,
        audio_url: raw.audio_url ?? null,
        cover_large: (record.cover_large as null | string) ?? null,
        cover_medium: (record.cover_medium as null | string) ?? null,
        cover_small: (record.cover_small as null | string) ?? null,
        cover_url: raw.cover_url ?? null,
        coverUrl: (record.coverUrl as null | string) ?? null,
        duration_seconds: raw.duration_seconds ?? 0,
        id: raw.id,
        image_url: (record.image_url as null | string) ?? null,
        imageUrl: (record.imageUrl as null | string) ?? null,
        reason: raw.reason ?? null,
        reason_code: raw.reason_code ?? null,
        reasonCode: raw.reasonCode ?? null,
        thumbnail: (record.thumbnail as null | string) ?? null,
        title: raw.title,
        title_fa: raw.title_fa ?? null,
        titleFa: raw.titleFa ?? null,
        track_cover_url: (record.track_cover_url as null | string) ?? null,
      },
      { assumePlayable: true, sourceSection: id },
    )
  }

  return {
    id,
    items: (section.items ?? [])
      .filter((item) => Boolean(item?.id && item?.title))
      .map(normalizeRecItem),
    reason: section.reason ?? null,
    reason_code: section.reason_code ?? null,
    reasonCode: section.reasonCode ?? null,
    seedTrack: section.seed_track?.id ? normalizeRecItem(section.seed_track) : null,
    subtitle,
    title,
    title_fa: section.title_fa ?? null,
    titleFa: section.titleFa ?? null,
    type: section.type ?? 'track',
  }
}

function toQueuePlaybackTrack(item: HomeSectionItem): ReturnType<typeof buildPlaybackTrack> {
  const track = buildPlaybackTrack(item)
  if (!isResolvedStreamUrl(item.audio_url)) {
    return { ...track, streamUrl: '' }
  }
  return track
}
