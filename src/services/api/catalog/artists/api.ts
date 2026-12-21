import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables'

import { ArtistApiRoutes } from './enums'
import {
  type Artist,
  type ArtistAlbum,
  ArtistAlbumSchema,
  type ArtistCreatePayload,
  type ArtistOverview,
  ArtistOverviewSchema,
  ArtistSchema,
  type ArtistTrack,
  ArtistTrackSchema,
  type ArtistUpdatePayload,
  type RelatedArtist,
  RelatedArtistSchema,
} from './types'

export const useArtistsApi = () => {
  // ==================== PUBLIC ====================

  const getArtists = async (config?: UseRequestConfig<Artist[]>) => {
    return useRequest<Artist, true>(
      ArtistApiRoutes.LIST,
      { method: 'GET' },
      {
        schema: ArtistSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getArtist = async (id: number | string, config?: UseRequestConfig<Artist>) => {
    return useRequest<Artist>(
      ArtistApiRoutes.GET.replace(':artistId', String(id)),
      { method: 'GET' },
      {
        schema: ArtistSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getArtistOverview = async (
    id: number | string,
    config?: UseRequestConfig<ArtistOverview>,
  ) => {
    return useRequest<ArtistOverview>(
      ArtistApiRoutes.OVERVIEW.replace(':artistId', String(id)),
      { method: 'GET' },
      {
        schema: ArtistOverviewSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getArtistSingles = async (
    id: number | string,
    config?: UseRequestConfig<ArtistAlbum[]>,
  ) => {
    return useRequest<ArtistAlbum, true>(
      ArtistApiRoutes.SINGLES.replace(':artistId', String(id)),
      { method: 'GET' },
      {
        schema: ArtistAlbumSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getArtistAppearsOn = async (
    id: number | string,
    config?: UseRequestConfig<ArtistTrack[]>,
  ) => {
    return useRequest<ArtistTrack, true>(
      ArtistApiRoutes.APPEARS_ON.replace(':artistId', String(id)),
      { method: 'GET' },
      {
        schema: ArtistTrackSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getArtistRelated = async (
    id: number | string,
    config?: UseRequestConfig<RelatedArtist[]>,
  ) => {
    return useRequest<RelatedArtist, true>(
      ArtistApiRoutes.RELATED.replace(':artistId', String(id)),
      { method: 'GET' },
      {
        schema: RelatedArtistSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getArtistTopTracks = async (
    id: number | string,
    config?: UseRequestConfig<ArtistTrack[]>,
  ) => {
    return useRequest<ArtistTrack, true>(
      ArtistApiRoutes.TOP_TRACKS.replace(':artistId', String(id)),
      { method: 'GET' },
      {
        schema: ArtistTrackSchema,
        silent: true,
        ...config,
      },
    )
  }

  // ==================== ADMIN ====================

  const adminGetArtists = async (
    config?: UseRequestConfig<Artist[]> & { params?: Record<string, number | string> },
  ) => {
    const { params, ...reqConfig } = config ?? {}
    return useRequest<Artist, true>(
      ArtistApiRoutes.ADMIN_LIST,
      { method: 'GET', params },
      {
        schema: ArtistSchema,
        silent: true,
        ...reqConfig,
      },
    )
  }

  const searchArtists = async (q: string, config?: UseRequestConfig<Artist[]>) => {
    return useRequest<Artist, true>(
      `${ArtistApiRoutes.LIST}?q=${encodeURIComponent(q)}`,
      { method: 'GET' },
      {
        schema: ArtistSchema,
        silent: true,
        ...config,
      },
    )
  }

  const adminCreateArtist = async (
    payload: ArtistCreatePayload,
    config?: UseRequestConfig<Artist>,
  ) => {
    return useRequest<Artist>(
      ArtistApiRoutes.ADMIN_CREATE,
      {
        data: {
          avatar_media_id: payload.avatar_media_id ?? null,
          banner_media_id: payload.banner_media_id ?? null,
          bio: payload.bio ?? null,
          country: payload.country ?? null,
          image_url: payload.image_url ?? null,
          is_verified: payload.is_verified ?? null,
          monthly_listeners: payload.monthly_listeners ?? null,
          name: payload.name,
        },
        method: 'POST',
      },
      {
        schema: ArtistSchema,
        silent: false,
        ...config,
      },
    )
  }

  const adminUpdateArtist = async (
    id: number | string,
    payload: ArtistUpdatePayload,
    config?: UseRequestConfig<Artist>,
  ) => {
    return useRequest<Artist>(
      ArtistApiRoutes.ADMIN_UPDATE.replace(':artistId', String(id)),
      {
        data: {
          avatar_media_id: payload.avatar_media_id ?? null,
          banner_media_id: payload.banner_media_id ?? null,
          bio: payload.bio ?? null,
          country: payload.country ?? null,
          image_url: payload.image_url ?? null,
          is_verified: payload.is_verified ?? null,
          monthly_listeners: payload.monthly_listeners ?? null,
          name: payload.name ?? null,
        },
        method: 'PATCH',
      },
      {
        schema: ArtistSchema,
        silent: false,
        ...config,
      },
    )
  }

  const adminDeleteArtist = async (id: number | string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      ArtistApiRoutes.ADMIN_DELETE.replace(':artistId', String(id)),
      { method: 'DELETE' },
      {
        silent: false,
        ...config,
      },
    )
  }

  const adminEnrichArtist = async (
    id: number | string,
    config?: UseRequestConfig<{ data: Artist }>,
  ) => {
    return useRequest<{ data: Artist }>(
      ArtistApiRoutes.ADMIN_ENRICH.replace(':artistId', String(id)),
      { method: 'POST' },
      {
        silent: false,
        ...config,
      },
    )
  }

  const adminEnrichAllArtists = async (config?: UseRequestConfig<unknown>) => {
    return useRequest<unknown>(
      ArtistApiRoutes.ADMIN_ENRICH_ALL,
      { method: 'POST' },
      {
        silent: false,
        ...config,
      },
    )
  }

  return {
    adminCreateArtist,
    adminDeleteArtist,
    adminEnrichAllArtists,
    adminEnrichArtist,
    // Admin
    adminGetArtists,
    adminUpdateArtist,
    getArtist,
    getArtistAppearsOn,
    getArtistOverview,
    getArtistRelated,
    // Public
    getArtists,
    getArtistSingles,
    getArtistTopTracks,
    searchArtists,
  }
}
