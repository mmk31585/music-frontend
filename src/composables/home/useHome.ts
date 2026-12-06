import { computed, onUnmounted, ref } from 'vue'

import { useHomeApi } from '@/services/api/home'
import { type HomeSectionItem, type HomeSectionState, useHomeStore } from '@/stores/home'
import { useUserAuthStore } from '@/stores/user-auth'

const SECTION_TIMEOUT_MS = 12000
const RETRY_DELAY_MS = 1000
const MAX_RETRIES = 2

const KNOWN_SECTIONS = [
  'new_releases',
  'popular',
  'featured',
  'recently_played',
] as const

export interface UseHomeResult {
  fetchAll: (force?: boolean) => Promise<void>
  hasError: boolean
  isLoading: boolean
  refresh: (sectionId: string) => Promise<void>
  sections: Record<string, UseHomeSectionResult>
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

export function useHome(): UseHomeResult {
  const homeApi = useHomeApi()
  const auth = useUserAuthStore()
  const store = useHomeStore()

  // Set identity based on auth status
  store.setIdentity(auth.isAuthenticated ? 'user' : 'guest')

  const abortControllers = new Map<string, AbortController>()
  // Sequence number per section — incremented on each fetch so a stale
  // response from an earlier request can never overwrite a newer one.
  const sectionSeq = new Map<string, number>()
  const retryCounts = new Map<string, number>()
  const isLoadingRef = ref(false)
  const hasErrorRef = ref(false)

  const sectionResults = ref<Record<string, UseHomeSectionResult>>({})

  // Initialize section results
  KNOWN_SECTIONS.forEach((sid) => {
    const cached = store.getSection(sid)
    sectionResults.value[sid] = createSectionResult(sid, cached)
  })

  function abortSection(sectionId: string): void {
    const controller = abortControllers.get(sectionId)
    if (controller) {
      controller.abort()
      abortControllers.delete(sectionId)
    }
  }

  function abortAll(): void {
    for (const sectionId of abortControllers.keys()) {
      abortSection(sectionId)
    }
    abortControllers.clear()
  }

  onUnmounted(abortAll)

  function createSectionResult(
    sectionId: string,
    cached: ReturnType<typeof store.getSection>,
  ): UseHomeSectionResult {
    const stateRef = ref<HomeSectionState>(cached?.state ?? 'loading')
    const itemsRef = ref<HomeSectionItem[]>(cached?.items ?? [])
    const errorRef = ref<null | string>(cached?.error ?? null)
    const isRefreshingRef = ref(cached?.isRefreshing ?? false)
    const cursorRef = ref(cached?.cursor ?? null)
    const hasMoreRef = ref(cached?.hasMore ?? false)

    async function fetchSection(force = false): Promise<void> {
      abortSection(sectionId)

      if (!force && !store.isSectionExpired(sectionId)) {
        const c = store.getSection(sectionId)
        if (c && c.state === 'success') {
          stateRef.value = c.state
          itemsRef.value = c.items
          errorRef.value = null
          return
        }
      }

      // Increment sequence for this fetch attempt
      const seq = (sectionSeq.get(sectionId) ?? 0) + 1
      sectionSeq.set(sectionId, seq)

      // Guest users have no recently played history
      if (sectionId === 'recently_played' && (!auth.isAuthenticated || auth.isGuest)) {
        stateRef.value = 'empty'
        itemsRef.value = []
        store.setSectionSuccess(sectionId, [], null, false)
        isLoadingRef.value = false
        return
      }

      store.setSectionLoading(sectionId)
      stateRef.value = 'loading'
      errorRef.value = null
      isRefreshingRef.value = cached?.state === 'success'
      isLoadingRef.value = true

      const controller = new AbortController()
      abortControllers.set(sectionId, controller)

      let config: () => Promise<unknown>
        switch (sectionId) {
        case 'featured':
          config = () => homeApi.getFeatured()
          break
        case 'new_releases':
          config = () => homeApi.getNewReleases()
          break
        case 'popular':
          config = () => homeApi.getPopular()
          break
        case 'recently_played':
          config = () => homeApi.getRecentlyPlayed()
          break
        default:
          store.setSectionError(sectionId, 'Unknown section')
          stateRef.value = 'error'
          errorRef.value = 'Unknown section'
          isLoadingRef.value = false
          return
      }

      const timeoutId = setTimeout(() => {
        controller.abort()
      }, SECTION_TIMEOUT_MS)

      try {
        const response = await config()
        clearTimeout(timeoutId)

        // If this section has been re-fetched since this request started,
        // discard the stale response — it must not overwrite newer data.
        if (sectionSeq.get(sectionId) !== seq) {
          return
        }

        abortControllers.delete(sectionId)
        retryCounts.delete(sectionId)

        if (!response || !response.section) {
          throw new Error('Invalid response')
        }

        const section = response.section
        const items = (section.items || []).filter(
          (item: HomeSectionItem) => item.id && item.title,
        )

        // Mark stale if cache is older than threshold
        if (store.isSectionStale(sectionId)) {
          store.markStale(sectionId)
          stateRef.value = 'stale'
        }

        store.setSectionSuccess(
          sectionId,
          items,
          section.cursor ?? null,
          section.has_more ?? false,
        )

        stateRef.value = items.length > 0 ? 'success' : 'empty'
        itemsRef.value = items
        errorRef.value = null
        cursorRef.value = section.cursor ?? null
        hasMoreRef.value = section.has_more ?? false
        isRefreshingRef.value = false
        hasErrorRef.value = false
      } catch (err: unknown) {
        clearTimeout(timeoutId)

        // If this section has been re-fetched, ignore the error from this request
        if (sectionSeq.get(sectionId) !== seq) {
          return
        }

        if ((err as DOMException)?.name === 'AbortError') {
          abortControllers.delete(sectionId)
          return
        }

        const retryCount = (retryCounts.get(sectionId) || 0) + 1
        retryCounts.set(sectionId, retryCount)

        if (retryCount <= MAX_RETRIES) {
          setTimeout(() => {
            void fetchSection(true)
          }, RETRY_DELAY_MS * retryCount)
          return
        }

        retryCounts.delete(sectionId)
        abortControllers.delete(sectionId)

        const msg = err instanceof Error ? err.message : 'Failed to load section'
        store.setSectionError(sectionId, msg)
        stateRef.value = 'error'
        errorRef.value = msg
        hasErrorRef.value = true
      } finally {
        isLoadingRef.value = false
      }
    }

    async function retrySection(): Promise<void> {
      retryCounts.delete(sectionId)
      await fetchSection(true)
    }

    return {
      cursor: computed(() => cursorRef.value),
      error: computed(() => errorRef.value),
      fetch: fetchSection,
      hasMore: computed(() => hasMoreRef.value),
      isRefreshing: computed(() => isRefreshingRef.value),
      items: computed(() => itemsRef.value),
      retry: retrySection,
      sectionId,
      state: computed(() => stateRef.value),
    }
  }

  async function fetchAll(force = false): Promise<void> {
    isLoadingRef.value = true
    await Promise.all(KNOWN_SECTIONS.map((id) => sectionResults.value[id].fetch(force)))
    isLoadingRef.value = false
  }

  async function refresh(sectionId: string): Promise<void> {
    await sectionResults.value[sectionId]?.fetch(true)
  }

  return {
    fetchAll,
    hasError: computed(() => hasErrorRef.value),
    isLoading: computed(() => isLoadingRef.value),
    refresh,
    sections: computed(() => sectionResults.value),
  }
}
