import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { type HomeSection, type HomeSectionItem } from '@/services/api/home/types'

export const HOME_CACHE_TTL = 5 * 60 * 1000 // 5 minutes
export const STALE_THRESHOLD = 2 * 60 * 1000 // 2 minutes

export type HomeSectionState =
  | 'loading'
  | 'success'
  | 'empty'
  | 'error'
  | 'unavailable'
  | 'refreshing'
  | 'stale'

export interface HomeSectionData {
  sectionId: string
  items: HomeSectionItem[]
  state: HomeSectionState
  error: string | null
  lastFetched: number | null
  isRefreshing: boolean
  cursor: string | null
  hasMore: boolean
}

interface CachedSectionData {
  items: HomeSectionItem[]
  lastFetched: number
  cursor: string | null
  hasMore: boolean
}

interface HomeCache {
  [sectionId: string]: CachedSectionData
}

export const useHomeStore = defineStore('home', () => {
  const sections = ref<Map<string, HomeSectionData>>(new Map())
  const identity = ref<'guest' | 'user' | null>(null)
  const isOnline = ref(true)

  function setIdentity(id: 'guest' | 'user'): void {
    // Wipe personal cache on identity change
    if (identity.value && identity.value !== id) {
      wipePersonalCache()
    }
    identity.value = id
  }

  function wipePersonalCache(): void {
    const keysToDelete: string[] = []
    for (const [key] of sections.value) {
      // Only wipe user-specific sections, keep guest-agnostic ones
      keysToDelete.push(key)
    }
    keysToDelete.forEach((key) => sections.value.delete(key))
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
      sectionId,
      items: data.items ?? existing?.items ?? [],
      lastFetched: data.lastFetched ?? Date.now(),
    } as HomeSectionData)
  }

  function setSectionError(sectionId: string, error: string): void {
    const existing = sections.value.get(sectionId)
    sections.value.set(sectionId, {
      ...existing,
      sectionId,
      state: 'error',
      error,
      items: existing?.items ?? [],
      lastFetched: existing?.lastFetched ?? null,
    } as HomeSectionData)
  }

  function setSectionLoading(sectionId: string): void {
    const existing = sections.value.get(sectionId)
    sections.value.set(sectionId, {
      ...existing,
      sectionId,
      state: existing?.state === 'success' ? 'refreshing' : 'loading',
      items: existing?.items ?? [],
      lastFetched: existing?.lastFetched ?? null,
      isRefreshing: existing?.state === 'success',
    } as HomeSectionData)
  }

  function setSectionEmpty(sectionId: string): void {
    const existing = sections.value.get(sectionId)
    sections.value.set(sectionId, {
      ...existing,
      sectionId,
      state: 'empty',
      items: [],
      error: null,
      lastFetched: Date.now(),
    } as HomeSectionData)
  }

  function setSectionSuccess(
    sectionId: string,
    items: HomeSectionItem[],
    cursor: string | null,
    hasMore: boolean,
  ): void {
    sections.value.set(sectionId, {
      sectionId,
      items,
      state: items.length > 0 ? 'success' : 'empty',
      error: null,
      lastFetched: Date.now(),
      isRefreshing: false,
      cursor,
      hasMore,
    } as HomeSectionData)
  }

  function markStale(sectionId: string): void {
    const existing = sections.value.get(sectionId)
    if (existing && existing.state === 'success') {
      sections.value.set(sectionId, {
        ...existing,
        state: 'stale',
      })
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
  }

  function clearAll(): void {
    sections.value.clear()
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
