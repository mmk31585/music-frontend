import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { HomeSectionItem } from '@/services/api/home/types'
import type { HomeFeedSection } from '@/services/api/recommendation'

export const HOME_CACHE_TTL = 5 * 60 * 1000 // 5 minutes
export const STALE_THRESHOLD = 2 * 60 * 1000 // 2 minutes

const HOME_CACHE_KEY = 'moja_home_cache'

export interface HomeSectionData {
  cursor: null | string
  error: null | string
  hasMore: boolean
  isRefreshing: boolean
  items: HomeSectionItem[]
  lastFetched: null | number
  sectionId: string
  state: HomeSectionState
}

export type HomeSectionState =
  | 'empty'
  | 'error'
  | 'loading'
  | 'refreshing'
  | 'stale'
  | 'success'
  | 'unavailable'

interface CachedSectionData {
  cursor: null | string
  hasMore: boolean
  items: HomeSectionItem[]
  lastFetched: number
}

interface HomeCache {
  [sectionId: string]: CachedSectionData
}

interface PersistedHomeCache {
  guest: HomeCache
  user: HomeCache
}

function emptyCache(): PersistedHomeCache {
  return { guest: {}, user: {} }
}

function isExpiredPresignedUrl(raw: unknown): boolean {
  if (typeof raw !== 'string' || !raw) return false
  const lower = raw.toLowerCase()
  return lower.includes('x-amz-expires=') || lower.includes('x-amz-signature=')
}

function loadCache(): PersistedHomeCache {
  if (typeof window === 'undefined' || !window.localStorage) return emptyCache()
  try {
    const raw = window.localStorage.getItem(HOME_CACHE_KEY)
    if (!raw) return emptyCache()
    const parsed = JSON.parse(raw) as Partial<PersistedHomeCache>
    return {
      guest: parsed.guest ?? {},
      user: parsed.user ?? {},
    }
  } catch {
    return emptyCache()
  }
}

function saveCache(cache: PersistedHomeCache): void {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.setItem(HOME_CACHE_KEY, JSON.stringify(cache))
  } catch {
    // Storage unavailable — in-memory only
  }
}

function stripExpiredCovers(items: HomeSectionItem[]): HomeSectionItem[] {
  return items.map((item) => {
    const coverSmall = item.cover_small
    const coverUrl = item.cover_url
    const clearSmall = isExpiredPresignedUrl(coverSmall)
    const clearUrl = isExpiredPresignedUrl(coverUrl)
    if (!clearSmall && !clearUrl) return item
    return {
      ...item,
      ...(clearSmall ? { cover_small: null } : {}),
      ...(clearUrl ? { cover_url: null } : {}),
    }
  })
}

export const useHomeStore = defineStore('home', () => {
  const sections = ref<Map<string, HomeSectionData>>(new Map())
  const identity = ref<'guest' | 'user'>('guest')
  const isOnline = ref(true)
  const featuredKind = ref<'featured' | 'starter_picks'>('featured')

  const isLoading = ref(false)
  const hasError = ref(false)

  const personalizedSections = ref<HomeFeedSection[]>([])
  const personalizedLoading = ref(false)
  const personalizedError = ref<null | string>(null)
  const personalizedFetched = ref(false)
  const personalizedLastFetched = ref<null | number>(null)
  const shelfRotationOffset = ref(0)

  function persistCache(): void {
    const cache = loadCache()
    const nextIdentityCache: HomeCache = {}
    for (const [key, data] of sections.value.entries()) {
      if (
        (data.state === 'success' || data.state === 'stale') &&
        data.items.length > 0 &&
        data.lastFetched != null
      ) {
        nextIdentityCache[key] = {
          cursor: data.cursor,
          hasMore: data.hasMore,
          items: data.items,
          lastFetched: data.lastFetched,
        }
      }
    }
    cache[identity.value] = nextIdentityCache
    saveCache(cache)
  }

  function resetPersonalized(): void {
    personalizedSections.value = []
    personalizedLoading.value = false
    personalizedError.value = null
    personalizedFetched.value = false
    personalizedLastFetched.value = null
    shelfRotationOffset.value = 0
  }

  function bumpShelfRotation(): void {
    shelfRotationOffset.value += 1
  }

  function invalidatePersonalized(): void {
    personalizedFetched.value = false
    personalizedLastFetched.value = null
  }

  function setIdentity(id: 'guest' | 'user'): void {
    if (identity.value === id) {
      return
    }
    // Wipe personal cache when switching between guest and user identities.
    wipePersonalCache()
    resetPersonalized()
    featuredKind.value = 'featured'
    identity.value = id

    // Load sections for the new identity from persisted cache,
    // dropping expired presigned S3 cover URLs so they never render dead 403s.
    const cache = loadCache()[id]
    const now = Date.now()
    for (const [key, data] of Object.entries(cache)) {
      if (!data || !Array.isArray(data.items) || data.items.length === 0) continue
      const isExpired = !data.lastFetched || now - data.lastFetched > HOME_CACHE_TTL
      if (isExpired) continue
      sections.value.set(key, {
        cursor: data.cursor ?? null,
        error: null,
        hasMore: Boolean(data.hasMore),
        isRefreshing: false,
        items: stripExpiredCovers(data.items),
        lastFetched: data.lastFetched ?? null,
        sectionId: key,
        state: 'stale',
      })
    }
  }

  function wipePersonalCache(): void {
    sections.value.clear()
    const cache = loadCache()
    cache[identity.value] = {}
    saveCache(cache)
  }

  function getSection(sectionId: string): HomeSectionData | null {
    return sections.value.get(sectionId) || null
  }

  function setSection(
    sectionId: string,
    data: Partial<HomeSectionData> & { items?: HomeSectionItem[] },
  ): void {
    const existing = sections.value.get(sectionId)
    sections.value.set(sectionId, {
      cursor: null,
      error: null,
      hasMore: false,
      isRefreshing: false,
      ...existing,
      ...data,
      items: data.items ?? existing?.items ?? [],
      lastFetched: data.lastFetched ?? Date.now(),
      sectionId,
    } as HomeSectionData)
    persistCache()
  }

  function setSectionError(sectionId: string, error: string): void {
    const existing = sections.value.get(sectionId)
    sections.value.set(sectionId, {
      cursor: existing?.cursor ?? null,
      error,
      hasMore: existing?.hasMore ?? false,
      isRefreshing: false,
      items: existing?.items ?? [],
      lastFetched: existing?.lastFetched ?? null,
      sectionId,
      state: 'error',
    })
    persistCache()
  }

  function setSectionUnavailable(sectionId: string, error: null | string = null): void {
    const existing = sections.value.get(sectionId)
    sections.value.set(sectionId, {
      cursor: null,
      error,
      hasMore: false,
      isRefreshing: false,
      items: existing?.items ?? [],
      lastFetched: Date.now(),
      sectionId,
      state: 'unavailable',
    })
  }

  function setSectionLoading(sectionId: string): void {
    const existing = sections.value.get(sectionId)
    const hasExistingItems = Boolean(existing && existing.items.length > 0 && existing.state === 'success')
    sections.value.set(sectionId, {
      cursor: existing?.cursor ?? null,
      error: null,
      hasMore: existing?.hasMore ?? false,
      isRefreshing: hasExistingItems,
      items: existing?.items ?? [],
      lastFetched: existing?.lastFetched ?? null,
      sectionId,
      state: hasExistingItems ? 'refreshing' : 'loading',
    })
  }

  function setSectionEmpty(sectionId: string): void {
    sections.value.set(sectionId, {
      cursor: null,
      error: null,
      hasMore: false,
      isRefreshing: false,
      items: [],
      lastFetched: Date.now(),
      sectionId,
      state: 'empty',
    })
    persistCache()
  }

  function setSectionSuccess(
    sectionId: string,
    items: HomeSectionItem[],
    cursor: null | string,
    hasMore: boolean,
  ): void {
    sections.value.set(sectionId, {
      cursor,
      error: null,
      hasMore,
      isRefreshing: false,
      items,
      lastFetched: Date.now(),
      sectionId,
      state: items.length > 0 ? 'success' : 'empty',
    })
    persistCache()
  }

  function setFeaturedKind(kind: 'featured' | 'starter_picks'): void {
    featuredKind.value = kind
  }

  function setPersonalizedState(payload: {
    error?: null | string
    fetched?: boolean
    loading?: boolean
    sections?: HomeFeedSection[]
  }): void {
    if (payload.sections !== undefined) {
      personalizedSections.value = payload.sections
      personalizedLastFetched.value = Date.now()
    }
    if (payload.loading !== undefined) personalizedLoading.value = payload.loading
    if (payload.error !== undefined) personalizedError.value = payload.error
    if (payload.fetched !== undefined) personalizedFetched.value = payload.fetched
  }

  function markStale(sectionId: string): void {
    const existing = sections.value.get(sectionId)
    if (existing && existing.state === 'success') {
      sections.value.set(sectionId, {
        ...existing,
        state: 'stale',
      })
      persistCache()
    }
  }

  function isSectionStale(sectionId: string): boolean {
    const section = sections.value.get(sectionId)
    if (!section || !section.lastFetched) return true
    return Date.now() - section.lastFetched > STALE_THRESHOLD
  }

  function isSectionExpired(sectionId: string): boolean {
    const section = sections.value.get(sectionId)
    if (!section || !section.lastFetched) return true
    return Date.now() - section.lastFetched > HOME_CACHE_TTL
  }

  function isPersonalizedExpired(): boolean {
    if (!personalizedLastFetched.value) return true
    return Date.now() - personalizedLastFetched.value > HOME_CACHE_TTL
  }

  function clearSection(sectionId: string): void {
    sections.value.delete(sectionId)
    persistCache()
  }

  function clearAll(): void {
    sections.value.clear()
    resetPersonalized()
    persistCache()
  }

  const allSections = computed(() => sections.value)
  const sectionCount = computed(() => sections.value.size)

  return {
    allSections,
    bumpShelfRotation,
    clearAll,
    clearSection,
    featuredKind,
    getSection,
    hasError,
    identity,
    invalidatePersonalized,
    isLoading,
    isOnline,
    isPersonalizedExpired,
    isSectionExpired,
    isSectionStale,
    markStale,
    personalizedError,
    personalizedFetched,
    personalizedLastFetched,
    personalizedLoading,
    personalizedSections,
    resetPersonalized,
    sectionCount,
    setFeaturedKind,
    setIdentity,
    setPersonalizedState,
    setSection,
    setSectionEmpty,
    setSectionError,
    setSectionLoading,
    setSectionSuccess,
    setSectionUnavailable,
    shelfRotationOffset,
    wipePersonalCache,
  }
})
