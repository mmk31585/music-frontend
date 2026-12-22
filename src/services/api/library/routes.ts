import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { LibraryApiRoutes } from './enums'
import {
  type AddPlayHistoryPayload,
  AddPlayHistoryPayloadSchema,
  type LibraryAlbum,
  type LibraryAlbumLikePayload,
  LibraryAlbumLikePayloadSchema,
  LibraryAlbumSchema,
  type LibraryArtist,
  type LibraryArtistFollowPayload,
  LibraryArtistFollowPayloadSchema,
  LibraryArtistSchema,
  type LibraryTrack,
  type LibraryTrackLikePayload,
  LibraryTrackLikePayloadSchema,
  LibraryTrackSchema,
  type PlayHistoryItem,
  PlayHistoryItemSchema,
} from './types'

export const useLibraryApi = () => {
  const getLikedTracks = async (params?: { limit?: number; page?: number }, config?: UseRequestConfig<LibraryTrack[]>) => {
    return useRequest<LibraryTrack, true>(
      LibraryApiRoutes.TRACKS,
      { method: 'GET', params: params ? { limit: params.limit, ...(params.page !== undefined ? { page: params.page } : {}) } : undefined },
      {
        schema: LibraryTrackSchema,
        silent: true,
        ...config,
      },
    )
  }

  const likeTrack = async (payload: LibraryTrackLikePayload, config?: UseRequestConfig<void>) => {
    LibraryTrackLikePayloadSchema.parse(payload)

    return useRequest<void>(
      LibraryApiRoutes.LIKE_TRACK,
      {
        data: payload,
        method: 'POST',
      },
      {
        silent: false,
        ...config,
      },
    )
  }

  const unlikeTrack = async (trackId: number | string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      LibraryApiRoutes.UNLIKE_TRACK.replace(':trackId', String(trackId)),
      {
        method: 'DELETE',
      },
      {
        silent: false,
        ...config,
      },
    )
  }

  const getLikedAlbums = async (params?: { limit?: number; page?: number }, config?: UseRequestConfig<LibraryAlbum[]>) => {
    return useRequest<LibraryAlbum, true>(
      LibraryApiRoutes.ALBUMS,
      { method: 'GET', params: params ? { limit: params.limit, ...(params.page !== undefined ? { page: params.page } : {}) } : undefined },
      {
        schema: LibraryAlbumSchema,
        silent: true,
        ...config,
      },
    )
  }

  const likeAlbum = async (payload: LibraryAlbumLikePayload, config?: UseRequestConfig<void>) => {
    LibraryAlbumLikePayloadSchema.parse(payload)

    return useRequest<void>(
      LibraryApiRoutes.LIKE_ALBUM,
      {
        data: payload,
        method: 'POST',
      },
      {
        silent: false,
        ...config,
      },
    )
  }

  const unlikeAlbum = async (albumId: number | string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      LibraryApiRoutes.UNLIKE_ALBUM.replace(':albumId', String(albumId)),
      {
        method: 'DELETE',
      },
      {
        silent: false,
        ...config,
      },
    )
  }

  const getFollowedArtists = async (params?: { limit?: number; page?: number }, config?: UseRequestConfig<LibraryArtist[]>) => {
    return useRequest<LibraryArtist, true>(
      LibraryApiRoutes.ARTISTS,
      { method: 'GET', params: params ? { limit: params.limit, ...(params.page !== undefined ? { page: params.page } : {}) } : undefined },
      {
        schema: LibraryArtistSchema,
        silent: true,
        ...config,
      },
    )
  }

  const followArtist = async (
    payload: LibraryArtistFollowPayload,
    config?: UseRequestConfig<void>,
  ) => {
    LibraryArtistFollowPayloadSchema.parse(payload)

    return useRequest<void>(
      LibraryApiRoutes.FOLLOW_ARTIST,
      {
        data: payload,
        method: 'POST',
      },
      {
        silent: false,
        ...config,
      },
    )
  }

  const unfollowArtist = async (artistId: number | string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      LibraryApiRoutes.UNFOLLOW_ARTIST.replace(':artistId', String(artistId)),
      {
        method: 'DELETE',
      },
      {
        silent: false,
        ...config,
      },
    )
  }

  const addPlayHistory = async (
    payload: AddPlayHistoryPayload,
    config?: UseRequestConfig<void>,
  ) => {
    AddPlayHistoryPayloadSchema.parse(payload)

    return useRequest<void>(
      LibraryApiRoutes.HISTORY,
      {
        data: payload,
        method: 'POST',
      },
      {
        silent: true,
        ...config,
      },
    )
  }

  const getPlayHistory = async (config?: UseRequestConfig<PlayHistoryItem[]>) => {
    return useRequest<PlayHistoryItem, true>(
      LibraryApiRoutes.HISTORY,
      { method: 'GET' },
      {
        schema: PlayHistoryItemSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getRecentlyPlayed = async (params?: { limit?: number }, config?: UseRequestConfig<PlayHistoryItem[]>) => {
    const query = params ? `?limit=${params.limit}` : ''
    return useRequest<PlayHistoryItem, true>(
      `${LibraryApiRoutes.RECENTLY_PLAYED}${query}`,
      { method: 'GET' },
      {
        schema: PlayHistoryItemSchema,
        silent: true,
        ...config,
      },
    )
  }

  return {
    addPlayHistory,
    followArtist,
    getFollowedArtists,

    getLikedAlbums,
    getLikedTracks,
    getPlayHistory,

    getRecentlyPlayed,
    likeAlbum,
    likeTrack,

    unfollowArtist,
    unlikeAlbum,
    unlikeTrack,
  }
}
