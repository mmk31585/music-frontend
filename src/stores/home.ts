import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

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

export const useHomeStore = defineStore('home', () => {
  const sections = ref<Map<string, HomeSectionData>>(new Map())
  const identity = ref<'guest' | 'user'>('guest')
  const isOnline = ref(true)

  // Load persisted cache on init
  const persisted = loadCache()

  function getCacheForIdentity(): HomeCache {
    return identity.value === 'guest' ? persisted.guest : persisted.user
  }

  function persistCache(): void {
    const cache = loadCache()
    cache[identity.value] = Object.fromEntries(sections.value.entries()) as HomeCache
    saveCache(cache)
  }

  function setIdentity(id: 'guest' | 'user'): void {
    // Wipe personal cache when switching between guest and user identities.
    // First assignment (null -> guest/user) does not wipe since there's nothing cached yet.
    if (identity.value !== id) {
      wipePersonalCache()
    }
    identity.value = id
    // Load sections for the new identity from persisted cache
    const cache = getCacheForIdentity()
    for (const [key, data] of Object.entries(cache)) {
      sections.value.set(key, {
        cursor: data.cursor,
        error: null,
        hasMore: data.hasMore,
        isRefreshing: false,
        items: data.items,
        lastFetched: data.lastFetched,
        sectionId: key,
        state: 'success',
      })
    }
  }

  function wipePersonalCache(): void {
    const keysToDelete: string[] = []
    for (const [key] of sections.value) {
      keysToDelete.push(key)
    }
    keysToDelete.forEach((key) => sections.value.delete(key))
    // Clear persisted cache for current identity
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
      ...existing,
      error,
      items: existing?.items ?? [],
      lastFetched: existing?.lastFetched ?? null,
      sectionId,
      state: 'error',
    } as HomeSectionData)
    persistCache()
  }

  function setSectionLoading(sectionId: string): void {
    const existing = sections.value.get(sectionId)
    sections.value.set(sectionId, {
      ...existing,
      isRefreshing: existing?.state === 'success',
      items: existing?.items ?? [],
      lastFetched: existing?.lastFetched ?? null,
      sectionId,
      state: existing?.state === 'success' ? 'refreshing' : 'loading',
    } as HomeSectionData)
    persistCache()
  }

  function setSectionEmpty(sectionId: string): void {
    const existing = sections.value.get(sectionId)
    sections.value.set(sectionId, {
      ...existing,
      error: null,
      items: [],
      lastFetched: Date.now(),
      sectionId,
      state: 'empty',
    } as HomeSectionData)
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
    } as HomeSectionData)
    persistCache()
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

  function clearSection(sectionId: string): void {
    sections.value.delete(sectionId)
    persistCache()
  }

  function clearAll(): void {
    sections.value.clear()
    persistCache()
  }

  const allSections = computed(() => sections.value)
  const sectionCount = computed(() => sections.value.size)

  return {
    allSections,
    clearAll,
    clearSection,
    getSection,
    identity,
    isOnline,
    isSectionExpired,
    isSectionStale,
    markStale,
    sectionCount,
    setIdentity,
    setSection,
    setSectionEmpty,
    setSectionError,
    setSectionLoading,
    setSectionSuccess,
    wipePersonalCache,
  }
})
