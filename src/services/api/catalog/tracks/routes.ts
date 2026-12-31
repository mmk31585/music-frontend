import type { AxiosRequestConfig } from 'axios'

import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'
import { type UploadResponse, UploadResponseSchema } from '@/services/api/media'

import { TrackApiRoutes } from './enums'
import {
  type Track,
  type TrackCreatePayload,
  type TrackLookupResponse,
  TrackLookupResponseSchema,
  TrackSchema,
  type TrackUpdatePayload,
} from './types'

export const useTracksApi = () => {
  const getTracks = async (
    params?: Record<string, number | string>,
    config?: UseRequestConfig<Track[]>,
  ) => {
    return useRequest<Track, true>(
      TrackApiRoutes.LIST,
      { method: 'GET', params },
      {
        schema: TrackSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getTrack = async (id: number | string, config?: UseRequestConfig<Track>) => {
    return useRequest<Track>(
      TrackApiRoutes.GET.replace(':trackId', String(id)),
      { method: 'GET' },
      {
        schema: TrackSchema,
        silent: true,
        ...config,
      },
    )
  }

  const adminGetTracks = async (
    config?: UseRequestConfig<Track[]> & { params?: Record<string, number | string> },
  ) => {
    const { params, ...reqConfig } = config ?? {}
    return useRequest<Track, true>(
      TrackApiRoutes.ADMIN_LIST,
      { method: 'GET', params },
      {
        schema: TrackSchema,
        silent: true,
        ...reqConfig,
      },
    )
  }

  const adminCreateTrack = async (
    payload: TrackCreatePayload,
    config?: UseRequestConfig<Track>,
  ) => {
    return useRequest<Track>(
      TrackApiRoutes.ADMIN_CREATE,
      {
        data: payload,
        method: 'POST',
      },
      {
        schema: TrackSchema,
        silent: false,
        ...config,
      },
    )
  }

  const adminUploadTrackAudio = async (
    file: File,
    config?: UseRequestConfig<UploadResponse>,
    requestConfig?: Pick<AxiosRequestConfig, 'onUploadProgress' | 'signal'>,
  ) => {
    const formData = new FormData()
    formData.append('trackAudio', file)

    return useRequest<UploadResponse>(
      TrackApiRoutes.ADMIN_UPLOAD,
      {
        data: formData,
        method: 'POST',
        ...requestConfig,
      },
      {
        schema: UploadResponseSchema,
        silent: false,
        ...config,
      },
    )
  }

  const adminUploadTrackCover = async (
    file: File,
    config?: UseRequestConfig<UploadResponse>,
    requestConfig?: Pick<AxiosRequestConfig, 'onUploadProgress' | 'signal'>,
  ) => {
    const formData = new FormData()
    formData.append('trackCover', file)

    return useRequest<UploadResponse>(
      TrackApiRoutes.ADMIN_UPLOAD,
      {
        data: formData,
        method: 'POST',
        ...requestConfig,
      },
      {
        schema: UploadResponseSchema,
        silent: false,
        ...config,
      },
    )
  }

  const adminUpdateTrack = async (
    id: number | string,
    payload: TrackUpdatePayload,
    config?: UseRequestConfig<Track>,
  ) => {
    return useRequest<Track>(
      TrackApiRoutes.ADMIN_UPDATE.replace(':trackId', String(id)),
      {
        data: payload,
        method: 'PATCH',
      },
      {
        schema: TrackSchema,
        silent: false,
        ...config,
      },
    )
  }

  const adminDeleteTrack = async (id: number | string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      TrackApiRoutes.ADMIN_DELETE.replace(':trackId', String(id)),
      { method: 'DELETE' },
      {
        silent: false,
        ...config,
      },
    )
  }

  const adminPublishTrack = async (id: number | string, config?: UseRequestConfig<Track>) => {
    return useRequest<Track>(
      TrackApiRoutes.ADMIN_PUBLISH.replace(':trackId', String(id)),
      { method: 'PATCH' },
      {
        schema: TrackSchema,
        silent: false,
        ...config,
      },
    )
  }

  const getRandomTracks = async (
    params?: { exclude?: string; limit?: number },
    config?: UseRequestConfig<Track[]>,
  ) => {
    return useRequest<Track, true>(
      TrackApiRoutes.RANDOM,
      { method: 'GET', params },
      {
        schema: TrackSchema,
        silent: true,
        ...config,
      },
    )
  }

  /**
   * Batch lookup tracks by IDs (used to resolve guest history IDs to cards).
   * Backend: POST /tracks/lookup → TrackLookupResponse
   */
  const lookupTracks = async (
    payload: { ids: string[] },
    config?: UseRequestConfig<TrackLookupResponse>,
  ) => {
    return useRequest<TrackLookupResponse>(
      TrackApiRoutes.LOOKUP,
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

  const adminEnrichTrack = async (
    id: number | string,
    scope?: 'all' | 'artist' | 'cover' | 'lyrics',
    config?: UseRequestConfig<unknown>,
  ) => {
    const query = scope && scope !== 'all' ? `?scope=${scope}` : ''
    return useRequest<unknown>(
      `${TrackApiRoutes.ADMIN_ENRICH.replace(':trackId', String(id))}${query}`,
      { method: 'POST' },
      {
        silent: false,
        ...config,
      },
    )
  }

  const adminEnrichAllTracks = async (config?: UseRequestConfig<unknown>) => {
    return useRequest<unknown>(
      TrackApiRoutes.ADMIN_ENRICH_ALL,
      { method: 'POST' },
      {
        silent: false,
        ...config,
      },
    )
  }

  return {
    adminCreateTrack,
    adminDeleteTrack,
    adminEnrichAllTracks,
    adminEnrichTrack,
    adminGetTracks,
    adminPublishTrack,
    adminUpdateTrack,
    adminUploadTrackAudio,
    adminUploadTrackCover,
    getRandomTracks,
    getTrack,
    getTracks,
    lookupTracks,
  }
}
