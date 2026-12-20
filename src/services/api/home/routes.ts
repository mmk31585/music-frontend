import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { HomeApiRoutes } from './enums'
import {
  type FeaturedListResponse,
  FeaturedListResponseSchema,
  type HomeSection,
  type HomeSectionItem,
  type HomeSectionResponse,
  HomeSectionResponseSchema,
  type HomeSectionsResponse,
  HomeSectionsResponseSchema,
  type NewReleasesResponse,
  NewReleasesResponseSchema,
  normalizeTrackCard,
  type PopularResponse,
  PopularResponseSchema,
  type RecentlyPlayedResponse,
  RecentlyPlayedResponseSchema,
  type TrackLookupRequest,
  type TrackLookupResponse,
  TrackLookupResponseSchema,
} from './types'

export interface NormalizedHomeSectionResult {
  has_more: boolean
  items: HomeSectionItem[]
  kind: HomeSection['kind']
  next_cursor: null | string
  section: Omit<HomeSection, 'items'> & { items: HomeSectionItem[] }
}

export const useHomeApi = () => {
  /**
   * Get all home sections in one request (legacy contract if mounted).
   */
  const getSections = async (config?: UseRequestConfig<HomeSectionsResponse>) => {
    return useRequest<HomeSectionsResponse>(
      HomeApiRoutes.SECTIONS,
      { method: 'GET' },
      {
        schema: HomeSectionsResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  /**
   * Get a single home section by ID (legacy contract if mounted).
   */
  const getSection = async (id: string, config?: UseRequestConfig<HomeSectionResponse>) => {
    return useRequest<HomeSectionResponse>(
      `${HomeApiRoutes.SECTIONS}/${id}`,
      { method: 'GET' },
      {
        schema: HomeSectionResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  /**
   * Get new releases.
   * Backend: GET /tracks/new-releases → { items: TrackCardResponse[], has_more, next_cursor? }
   */
  const getNewReleases = async (
    params?: { cursor?: string; limit?: number; scope?: 'home' },
    config?: UseRequestConfig<NewReleasesResponse>,
  ): Promise<NormalizedHomeSectionResult> => {
    const data = await useRequest<NewReleasesResponse>(
      HomeApiRoutes.NEW_RELEASES,
      { method: 'GET', params },
      {
        schema: NewReleasesResponseSchema,
        silent: true,
        ...config,
      },
    )

    const items = (data?.items ?? [])
      .filter((raw) => Boolean(raw && (raw.id || raw.track_id) && raw.title))
      .map((raw) => normalizeTrackCard(raw, { assumePlayable: true, sourceSection: 'new_releases' }))

    const nextCursor = data?.next_cursor ?? null
    const hasMore = Boolean(data?.has_more)

    return {
      has_more: hasMore,
      items,
      kind: 'new_releases',
      next_cursor: nextCursor,
      section: {
        cursor: nextCursor,
        has_more: hasMore,
        id: 'new_releases',
        items,
        kind: 'new_releases',
        title: 'جدیدترین‌ها',
        total: items.length,
      },
    }
  }

  /**
   * Get popular tracks.
   * Backend: GET /tracks/popular → TrackCardResponse[]
   */
  const getPopular = async (
    params?: { limit?: number },
    config?: UseRequestConfig<PopularResponse>,
  ): Promise<NormalizedHomeSectionResult> => {
    const data = await useRequest<PopularResponse>(
      HomeApiRoutes.POPULAR,
      { method: 'GET', params },
      {
        schema: PopularResponseSchema,
        silent: true,
        ...config,
      },
    )

    const items = (data ?? [])
      .filter((raw) => Boolean(raw && (raw.id || raw.track_id) && raw.title))
      .map((raw) => normalizeTrackCard(raw, { assumePlayable: true, sourceSection: 'popular' }))

    return {
      has_more: false,
      items,
      kind: 'popular',
      next_cursor: null,
      section: {
        cursor: null,
        has_more: false,
        id: 'popular',
        items,
        kind: 'popular',
        title: 'محبوب‌ها',
        total: items.length,
      },
    }
  }

  /**
   * Get featured tracks (or starter picks fallback from backend).
   * Backend: GET /tracks/featured → { items: { card: TrackCardResponse, ... }[], has_more, next_cursor?, kind }
   */
  const getFeatured = async (
    params?: { cursor?: string; limit?: number },
    config?: UseRequestConfig<FeaturedListResponse>,
  ): Promise<NormalizedHomeSectionResult> => {
    const data = await useRequest<FeaturedListResponse>(
      HomeApiRoutes.FEATURED,
      { method: 'GET', params },
      {
        schema: FeaturedListResponseSchema,
        silent: true,
        ...config,
      },
    )

    const rawKind = data?.kind === 'starter_picks' ? 'starter_picks' : 'featured'
    const items = (data?.items ?? [])
      .filter((entry) => Boolean(entry?.card && (entry.card.id || entry.card.track_id) && entry.card.title))
      .map((entry) =>
        normalizeTrackCard(entry.card!, {
          assumePlayable: true,
          featuredTitle: entry.title ?? null,
          sourceSection: rawKind,
        }),
      )

    const nextCursor = data?.next_cursor ?? null
    const hasMore = Boolean(data?.has_more)

    return {
      has_more: hasMore,
      items,
      kind: rawKind,
      next_cursor: nextCursor,
      section: {
        cursor: nextCursor,
        has_more: hasMore,
        id: 'featured',
        items,
        kind: rawKind,
        title: rawKind === 'starter_picks' ? 'پیشنهادهای شروع' : 'منتخب',
        total: items.length,
      },
    }
  }

  /**
   * Get recently played tracks.
   * Supports both `{ items: TrackCardResponse[], has_more? }` and `TrackCardResponse[]`.
   */
  const getRecentlyPlayed = async (
    params?: { limit?: number },
    config?: UseRequestConfig<RecentlyPlayedResponse>,
  ): Promise<NormalizedHomeSectionResult> => {
    const data = await useRequest<RecentlyPlayedResponse>(
      HomeApiRoutes.RECENTLY_PLAYED,
      { method: 'GET', params },
      {
        schema: RecentlyPlayedResponseSchema,
        silent: true,
        ...config,
      },
    )

    const items = (data?.items ?? [])
      .filter((raw) => Boolean(raw && (raw.id || raw.track_id) && raw.title))
      .map((raw) =>
        normalizeTrackCard(raw, { assumePlayable: true, sourceSection: 'recently_played' }),
      )

    const nextCursor = data?.next_cursor ?? null
    const hasMore = Boolean(data?.has_more)

    return {
      has_more: hasMore,
      items,
      kind: 'recently_played',
      next_cursor: nextCursor,
      section: {
        cursor: nextCursor,
        has_more: hasMore,
        id: 'recently_played',
        items,
        kind: 'recently_played',
        title: 'اخیراً گوش داده‌اید',
        total: items.length,
      },
    }
  }

  /**
   * Batch lookup tracks by IDs (used to resolve guest history IDs to cards).
   * Backend: POST /tracks/lookup → { results: LookupResult[] }
   */
  const lookupTracks = async (
    payload: TrackLookupRequest,
    config?: UseRequestConfig<TrackLookupResponse>,
  ) => {
    return useRequest<TrackLookupResponse>(
      '/tracks/lookup',
      {
        data: { ids: payload.ids },
        method: 'POST',
      },
      {
        schema: TrackLookupResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  return {
    getFeatured,
    getNewReleases,
    getPopular,
    getRecentlyPlayed,
    getSection,
    getSections,
    lookupTracks,
  }
}
