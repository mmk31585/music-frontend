import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { FeaturedApiRoutes } from './enums'
import {
  type CreateFeaturedRequest,
  type FeaturedAdminListResponse,
  FeaturedAdminListResponseSchema,
  type FeaturedTrackResponse,
  FeaturedTrackResponseSchema,
  type UpdateFeaturedRequest,
} from './types'

export const useFeaturedApi = () => {
  /**
   * List featured tracks (admin).
   * Backend: GET /admin/featured?limit=&offset=&status=&live=&expired=
   */
  const listFeatured = async (
    params?: {
      expired?: boolean
      limit?: number
      live?: boolean
      offset?: number
      search?: string
      status?: string
    },
    config?: UseRequestConfig<FeaturedAdminListResponse>,
  ) => {
    return useRequest<FeaturedAdminListResponse>(
      FeaturedApiRoutes.LIST,
      { method: 'GET', params },
      {
        schema: FeaturedAdminListResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  /**
   * Get a featured track by ID (admin).
   * Backend: GET /admin/featured/:id
   */
  const getFeatured = async (
    id: string,
    config?: UseRequestConfig<FeaturedTrackResponse>,
  ) => {
    return useRequest<FeaturedTrackResponse>(
      FeaturedApiRoutes.GET_BY_ID.replace(':id', id),
      { method: 'GET' },
      {
        schema: FeaturedTrackResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  /**
   * Create a featured track (admin).
   * Backend: POST /admin/featured
   */
  const createFeatured = async (
    payload: CreateFeaturedRequest,
    config?: UseRequestConfig<FeaturedTrackResponse>,
  ) => {
    return useRequest<FeaturedTrackResponse>(
      FeaturedApiRoutes.CREATE,
      {
        data: payload,
        method: 'POST',
      },
      {
        schema: FeaturedTrackResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  /**
   * Update a featured track (admin).
   * Backend: PATCH /admin/featured/:id
   */
  const updateFeatured = async (
    id: string,
    payload: UpdateFeaturedRequest,
    config?: UseRequestConfig<FeaturedTrackResponse>,
  ) => {
    return useRequest<FeaturedTrackResponse>(
      FeaturedApiRoutes.UPDATE.replace(':id', id),
      {
        data: payload,
        method: 'PATCH',
      },
      {
        schema: FeaturedTrackResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  /**
   * Soft-delete a featured track (admin).
   * Backend: DELETE /admin/featured/:id (204 No Content)
   */
  const deleteFeatured = async (
    id: string,
    config?: UseRequestConfig<unknown>,
  ) => {
    return useRequest<unknown>(
      FeaturedApiRoutes.DELETE.replace(':id', id),
      { method: 'DELETE' },
      {
        silent: true,
        ...config,
      },
    )
  }

  return {
    createFeatured,
    deleteFeatured,
    getFeatured,
    listFeatured,
    updateFeatured,
  }
}
