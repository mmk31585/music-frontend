import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { HomeApiRoutes } from './enums'
import {
  type HomeSection,
  type HomeSectionResponse,
  HomeSectionResponseSchema,
  type HomeSectionsResponse,
  HomeSectionsResponseSchema,
  type TrackLookupRequest,
  TrackLookupRequestSchema,
  type TrackLookupResponse,
  TrackLookupResponseSchema,
} from './types'

export const useHomeApi = () => {
  /**
   * Get all home sections in one request.
   * Backend: GET /home/sections → HomeSectionsResponse
   */
  const getSections = async (
    config?: UseRequestConfig<HomeSectionsResponse>,
  ) => {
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
   * Get a single home section by ID.
   * Backend: GET /home/sections/:id → HomeSectionResponse
   */
  const getSection = async (
    id: string,
    config?: UseRequestConfig<HomeSectionResponse>,
  ) => {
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
   * Get new releases section.
   * Backend: GET /home/new-releases → HomeSectionResponse
   */
  const getNewReleases = async (
    config?: UseRequestConfig<HomeSectionResponse>,
  ) => {
    return useRequest<HomeSectionResponse>(
      HomeApiRoutes.NEW_RELEASES,
      { method: 'GET' },
      {
        schema: HomeSectionResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  /**
   * Get popular tracks section.
   * Backend: GET /home/popular → HomeSectionResponse
   */
  const getPopular = async (
    config?: UseRequestConfig<HomeSectionResponse>,
  ) => {
    return useRequest<HomeSectionResponse>(
      HomeApiRoutes.POPULAR,
      { method: 'GET' },
      {
        schema: HomeSectionResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  /**
   * Get featured tracks section.
   * Backend: GET /home/featured → HomeSectionResponse
   */
  const getFeatured = async (
    config?: UseRequestConfig<HomeSectionResponse>,
  ) => {
    return useRequest<HomeSectionResponse>(
      HomeApiRoutes.FEATURED,
      { method: 'GET' },
      {
        schema: HomeSectionResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  /**
   * Get recently played section.
   * Backend: GET /home/recently-played → HomeSectionResponse
   */
  const getRecentlyPlayed = async (
    config?: UseRequestConfig<HomeSectionResponse>,
  ) => {
    return useRequest<HomeSectionResponse>(
      HomeApiRoutes.RECENTLY_PLAYED,
      { method: 'GET' },
      {
        schema: HomeSectionResponseSchema,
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
    payload: TrackLookupRequest,
    config?: UseRequestConfig<TrackLookupResponse>,
  ) => {
    return useRequest<TrackLookupResponse>(
      '/tracks/lookup',
      {
        data: payload,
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
