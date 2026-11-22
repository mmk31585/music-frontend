/**
 * Persian/Arabic character normalization map for typo-tolerant search.
 * Maps visually similar characters to a canonical form.
 */
const PERSIAN_NORMALIZE: Record<string, string> = {
  آ: 'ا',
  أ: 'ا',
  ٱ: 'ا',
  ؤ: 'و',
  // Other common Persian substitutions
  إ: 'ا',
  ئ: 'ی',
  // Heh variants → standard ه
  ة: 'ه',
  // Kaf variants → standard ک
  ك: 'ک',
  ڪ: 'ک',
  ګ: 'ک',
  ۀ: 'ه',
  ى: 'ی',
  // Yeh variants → standard ی
  ي: 'ی',
  ۍ: 'ی',
  ێ: 'ی',
  ے: 'ی',
  ۓ: 'ی',
}

type SearchResultWithPlaylists = SearchResult & { playlists: PlaylistListItem[] }

import { computed, ref } from 'vue'

import type { PlaylistListItem } from '@/services/api/playlist'

import { type SearchResult, useSearchApi } from '@/services/api/catalog/search'

export function useCatalogSearch() {
  const { searchCatalog } = useSearchApi()

  type SearchType = 'albums' | 'all' | 'artists' | 'tracks'
  const query = ref('')
  const type = ref<SearchType>('all')
  const results = ref<SearchResultWithPlaylists>({
    albums: [],
    artists: [],
    playlists: [],
    tracks: [],
  })

  const loading = ref(false)
  const error = ref<any>(null)

  const hasQuery = computed(() => query.value.trim().length > 0)
  const totalResults = computed(
    () =>
      results.value.tracks.length +
      results.value.artists.length +
      results.value.albums.length +
      results.value.playlists.length,
  )
  const hasResults = computed(() => totalResults.value > 0)

  async function runSearch() {
    const raw = query.value.trim()
    // Normalize Persian characters for typo-tolerant search
    const q = normalizePersianQuery(raw)

    if (!q) {
      results.value = {
        albums: [],
        artists: [],
        playlists: [],
        tracks: [],
      }
      return results.value
    }

    // Keep the original query in the input but send normalized version to API
    loading.value = true
    error.value = null

    try {
      const response = await searchCatalog({
        limit: 30,
        query: q,
        type: type.value,
      })

      results.value = response as SearchResultWithPlaylists
      return response
    } catch (err) {
      error.value = err
      throw err
    } finally {
      loading.value = false
    }
  }

  function clearSearch() {
    query.value = ''
    results.value = {
      albums: [],
      artists: [],
      playlists: [],
      tracks: [],
    }
    error.value = null
  }

  return {
    clearSearch,
    error,
    hasQuery,
    hasResults,
    loading,
    query,
    results,
    runSearch,
    totalResults,
    type,
  }
}

/** Normalize a Persian search query for typo-tolerant matching. */
function normalizePersianQuery(q: string): string {
  let normalized = ''
  for (const ch of q) {
    normalized += PERSIAN_NORMALIZE[ch] ?? ch
  }
  return normalized.trim()
}
