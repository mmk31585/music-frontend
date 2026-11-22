import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables'

import { GenreApiRoutes } from './enums'
import { type Genre, type GenreCreatePayload, GenreSchema, type GenreUpdatePayload } from './types'

export const useGenresApi = () => {
  // ==================== PUBLIC ====================

  const getGenres = async (config?: UseRequestConfig<Genre[]>) => {
    return useRequest<Genre, true>(
      GenreApiRoutes.LIST,
      { method: 'GET' },
      {
        schema: GenreSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getGenre = async (id: number | string, config?: UseRequestConfig<Genre>) => {
    return useRequest<Genre>(
      GenreApiRoutes.GET.replace(':genreId', String(id)),
      { method: 'GET' },
      {
        schema: GenreSchema,
        silent: true,
        ...config,
      },
    )
  }

  // ==================== ADMIN ====================

  const adminGetGenres = async (config?: UseRequestConfig<Genre[]>) => {
    return useRequest<Genre, true>(
      GenreApiRoutes.ADMIN_LIST,
      { method: 'GET' },
      {
        schema: GenreSchema,
        silent: true,
        ...config,
      },
    )
  }

  const adminCreateGenre = async (
    payload: GenreCreatePayload,
    config?: UseRequestConfig<Genre>,
  ) => {
    return useRequest<Genre>(
      GenreApiRoutes.ADMIN_CREATE,
      {
        data: { name: payload.name },
        method: 'POST',
      },
      {
        schema: GenreSchema,
        silent: false,
        ...config,
      },
    )
  }

  const adminUpdateGenre = async (
    id: number | string,
    payload: GenreUpdatePayload,
    config?: UseRequestConfig<Genre>,
  ) => {
    return useRequest<Genre>(
      GenreApiRoutes.ADMIN_UPDATE.replace(':genreId', String(id)),
      {
        data: { name: payload.name },
        method: 'PATCH',
      },
      {
        schema: GenreSchema,
        silent: false,
        ...config,
      },
    )
  }

  const adminDeleteGenre = async (id: number | string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      GenreApiRoutes.ADMIN_DELETE.replace(':genreId', String(id)),
      { method: 'DELETE' },
      {
        silent: false,
        ...config,
      },
    )
  }

  return {
    adminCreateGenre,
    adminDeleteGenre,
    // Admin
    adminGetGenres,
    adminUpdateGenre,
    getGenre,
    // Public
    getGenres,
  }
}
