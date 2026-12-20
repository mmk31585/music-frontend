import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { SearchApiRoutes } from './enums'
import { type SearchParams, type SearchResult, SearchResultSchema } from './types'

export const useSearchApi = () => {
  const search = async (params: SearchParams, config?: UseRequestConfig<SearchResult>) => {
    return useRequest<SearchResult>(
      SearchApiRoutes.SEARCH,
      {
        method: 'GET',
        params: {
          limit: params.limit ?? 20,
          q: params.query,
          type: params.type ?? 'all',
          genre: params.genre,
        },
      },
      {
        schema: SearchResultSchema,
        silent: true,
        ...config,
      },
    )
  }

  return {
    search,
  }
}
