import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { RecommendationApiRoutes } from './enums'
import {
  type DiscoverWeeklyResponse,
  DiscoverWeeklyResponseSchema,
  type HomeFeedResponse,
  HomeFeedResponseSchema,
  type ListeningStats,
  ListeningStatsSchema,
  type RecommendationResponse,
  RecommendationResponseSchema,
} from './types'

export const useRecommendationsApi = () => {
  const getPopular = async (
    params?: { limit?: number },
    config?: UseRequestConfig<RecommendationResponse>,
  ) => {
    return useRequest<RecommendationResponse>(
      RecommendationApiRoutes.POPULAR,
      {
        method: 'GET',
        params,
      },
      {
        schema: RecommendationResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getBest = async (
    params?: { limit?: number },
    config?: UseRequestConfig<RecommendationResponse>,
  ) => {
    return useRequest<RecommendationResponse>(
      RecommendationApiRoutes.BEST,
      {
        method: 'GET',
        params,
      },
      {
        schema: RecommendationResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getRecent = async (
    params?: { limit?: number },
    config?: UseRequestConfig<RecommendationResponse>,
  ) => {
    return useRequest<RecommendationResponse>(
      RecommendationApiRoutes.RECENT,
      {
        method: 'GET',
        params,
      },
      {
        schema: RecommendationResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getForYou = async (
    params?: { hour?: number; limit?: number; refresh?: string },
    config?: UseRequestConfig<RecommendationResponse>,
  ) => {
    return useRequest<RecommendationResponse>(
      RecommendationApiRoutes.FOR_YOU,
      {
        method: 'GET',
        params,
      },
      {
        schema: RecommendationResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getByArtist = async (
    artistId: string,
    params?: { limit?: number },
    config?: UseRequestConfig<RecommendationResponse>,
  ) => {
    return useRequest<RecommendationResponse>(
      RecommendationApiRoutes.BY_ARTIST.replace(':artistId', encodeURIComponent(artistId)),
      {
        method: 'GET',
        params,
      },
      {
        schema: RecommendationResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getByGenre = async (
    genre: string,
    params?: { limit?: number },
    config?: UseRequestConfig<RecommendationResponse>,
  ) => {
    return useRequest<RecommendationResponse>(
      RecommendationApiRoutes.BY_GENRE.replace(':genre', encodeURIComponent(genre)),
      {
        method: 'GET',
        params,
      },
      {
        schema: RecommendationResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getSimilar = async (
    trackId: string,
    params?: { exclude?: string; hour?: number; limit?: number; refresh?: string },
    config?: UseRequestConfig<RecommendationResponse>,
  ) => {
    return useRequest<RecommendationResponse>(
      RecommendationApiRoutes.SIMILAR.replace(':trackId', trackId),
      {
        method: 'GET',
        params,
      },
      {
        schema: RecommendationResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getPersonalized = async (
    params?: { hour?: number; limit?: number; refresh?: string },
    config?: UseRequestConfig<RecommendationResponse>,
  ) => {
    return useRequest<RecommendationResponse>(
      RecommendationApiRoutes.PERSONALIZED,
      {
        method: 'GET',
        params,
      },
      {
        schema: RecommendationResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getHomeFeed = async (
    params?: { hour?: number; refresh?: string },
    config?: UseRequestConfig<HomeFeedResponse>,
  ) => {
    return useRequest<HomeFeedResponse>(
      RecommendationApiRoutes.HOME,
      {
        method: 'GET',
        params,
      },
      {
        schema: HomeFeedResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getDiscoverWeekly = async (config?: UseRequestConfig<DiscoverWeeklyResponse>) => {
    return useRequest<DiscoverWeeklyResponse>(
      RecommendationApiRoutes.DISCOVER_WEEKLY,
      { method: 'GET' },
      {
        schema: DiscoverWeeklyResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getListeningStats = async (
    params?: { period?: string },
    config?: UseRequestConfig<ListeningStats>,
  ) => {
    return useRequest<ListeningStats>(
      RecommendationApiRoutes.STATS,
      { method: 'GET', params },
      {
        schema: ListeningStatsSchema,
        silent: true,
        ...config,
      },
    )
  }

  return {
    getBest,
    getByArtist,
    getByGenre,
    getDiscoverWeekly,
    getForYou,
    getHomeFeed,
    getListeningStats,
    getPersonalized,
    getPopular,
    getRecent,
    getSimilar,
  }
}
