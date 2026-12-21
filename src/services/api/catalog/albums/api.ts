import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables'

import { AlbumApiRoutes } from './enums'
import {
  type Album,
  type AlbumArtist,
  AlbumArtistSchema,
  type AlbumCreatePayload,
  AlbumSchema,
  type AlbumTrack,
  AlbumTrackSchema,
  type AlbumUpdatePayload,
} from './types'

export const useAlbumsApi = () => {
  // ==================== PUBLIC ====================

  const getAlbums = async (
    params?: Record<string, number | string>,
    config?: UseRequestConfig<Album[]>,
  ) => {
    return useRequest<Album, true>(
      AlbumApiRoutes.LIST,
      { method: 'GET', params },
      {
        schema: AlbumSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getAlbum = async (id: number | string, config?: UseRequestConfig<Album>) => {
    return useRequest<Album>(
      AlbumApiRoutes.GET.replace(':albumId', String(id)),
      { method: 'GET' },
      {
        schema: AlbumSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getAlbumTracks = async (
    id: number | string,
    params?: Record<string, number | string>,
    config?: UseRequestConfig<AlbumTrack[]>,
  ) => {
    return useRequest<AlbumTrack, true>(
      AlbumApiRoutes.TRACKS.replace(':albumId', String(id)),
      { method: 'GET', params },
      {
        schema: AlbumTrackSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getAlbumArtists = async (
    id: number | string,
    config?: UseRequestConfig<AlbumArtist[]>,
  ) => {
    return useRequest<AlbumArtist, true>(
      AlbumApiRoutes.ARTISTS.replace(':albumId', String(id)),
      { method: 'GET' },
      {
        schema: AlbumArtistSchema,
        silent: true,
        ...config,
      },
    )
  }

  // ==================== ADMIN ====================

  const adminGetAlbums = async (
    config?: UseRequestConfig<Album[]> & { params?: Record<string, number | string> },
  ) => {
    const { params, ...reqConfig } = config ?? {}
    return useRequest<Album, true>(
      AlbumApiRoutes.ADMIN_LIST,
      { method: 'GET', params },
      {
        schema: AlbumSchema,
        silent: true,
        ...reqConfig,
      },
    )
  }

  const adminCreateAlbum = async (
    payload: AlbumCreatePayload,
    config?: UseRequestConfig<Album>,
  ) => {
    return useRequest<Album>(
      AlbumApiRoutes.ADMIN_CREATE,
      {
        data: {
          album_type: payload.album_type ?? null,
          artist_id: payload.artist_id ?? null,
          artists:
            payload.artists?.map((a) => ({
              artist_id: a.artist_id,
              position: a.position ?? 0,
              role: a.role ?? 'primary',
            })) ?? [],
          cover_media_id: payload.cover_media_id ?? null,
          cover_url: payload.cover_url ?? null,
          release_date: payload.release_date ?? null,
          title: payload.title,
        },
        method: 'POST',
      },
      {
        schema: AlbumSchema,
        silent: false,
        ...config,
      },
    )
  }

  const adminUpdateAlbum = async (
    id: number | string,
    payload: AlbumUpdatePayload,
    config?: UseRequestConfig<Album>,
  ) => {
    const data: Record<string, unknown> = {
      album_type: payload.album_type ?? null,
      artist_id: payload.artist_id ?? null,
      cover_media_id: payload.cover_media_id ?? null,
      cover_url: payload.cover_url ?? null,
      release_date: payload.release_date ?? null,
      title: payload.title ?? null,
    }
    if (payload.artists && payload.artists.length > 0) {
      data.artists = payload.artists.map((a) => ({
        artist_id: a.artist_id,
        position: a.position ?? 0,
        role: a.role ?? 'primary',
      }))
    }
    return useRequest<Album>(
      AlbumApiRoutes.ADMIN_UPDATE.replace(':albumId', String(id)),
      {
        data,
        method: 'PATCH',
      },
      {
        schema: AlbumSchema,
        silent: false,
        ...config,
      },
    )
  }

  const adminDeleteAlbum = async (id: number | string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      AlbumApiRoutes.ADMIN_DELETE.replace(':albumId', String(id)),
      { method: 'DELETE' },
      {
        silent: false,
        ...config,
      },
    )
  }

  const adminEnrichAlbum = async (
    id: number | string,
    config?: UseRequestConfig<{ data: Album }>,
  ) => {
    return useRequest<{ data: Album }>(
      AlbumApiRoutes.ADMIN_ENRICH.replace(':albumId', String(id)),
      { method: 'POST' },
      {
        silent: false,
        ...config,
      },
    )
  }

  const adminEnrichAllAlbums = async (config?: UseRequestConfig<unknown>) => {
    return useRequest<unknown>(
      AlbumApiRoutes.ADMIN_ENRICH_ALL,
      { method: 'POST' },
      {
        silent: false,
        ...config,
      },
    )
  }

  return {
    adminCreateAlbum,
    adminDeleteAlbum,
    adminEnrichAlbum,
    adminEnrichAllAlbums,
    // Admin
    adminGetAlbums,
    adminUpdateAlbum,
    getAlbum,
    getAlbumArtists,
    // Public
    getAlbums,
    getAlbumTracks,
  }
}
