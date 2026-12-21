import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { BrowseApiRoutes } from './enums'
import {
  type BrowseAlbum,
  BrowseAlbumSchema,
  type BrowseAlbumsParams,
  type BrowseArtist,
  BrowseArtistSchema,
  type BrowseArtistsParams,
  type BrowseGenre,
  BrowseGenreSchema,
  type BrowseListResult,
  type BrowseOverview,
  BrowseOverviewSchema,
  type BrowseYearsResponse,
  BrowseYearsResponseSchema,
} from './types'

function toListResult<T>(
  raw: unknown,
  fallbackLimit: number,
  fallbackOffset: number,
): BrowseListResult<T> {
  if (Array.isArray(raw)) {
    return {
      has_more: raw.length >= fallbackLimit,
      items: raw as T[],
      limit: fallbackLimit,
      offset: fallbackOffset,
      total: fallbackOffset + raw.length,
    }
  }

  if (raw && typeof raw === 'object') {
    const obj = raw as {
      has_more?: boolean
      items?: T[]
      limit?: number
      offset?: number
      total?: number
      total_count?: number
    }
    const items = Array.isArray(obj.items) ? obj.items : []
    const limit = typeof obj.limit === 'number' ? obj.limit : fallbackLimit
    const offset = typeof obj.offset === 'number' ? obj.offset : fallbackOffset
    const total =
      typeof obj.total === 'number'
        ? obj.total
        : typeof obj.total_count === 'number'
          ? obj.total_count
          : offset + items.length
    const hasMore =
      typeof obj.has_more === 'boolean'
        ? obj.has_more
        : typeof obj.total === 'number' || typeof obj.total_count === 'number'
          ? offset + items.length < total
          : items.length >= limit

    return {
      has_more: hasMore,
      items,
      limit,
      offset,
      total,
    }
  }

  return {
    has_more: false,
    items: [],
    limit: fallbackLimit,
    offset: fallbackOffset,
    total: 0,
  }
}

export const useBrowseApi = () => {
  const getOverview = async (config?: UseRequestConfig<BrowseOverview>) => {
    return useRequest<BrowseOverview>(
      BrowseApiRoutes.OVERVIEW,
      { method: 'GET' },
      {
        schema: BrowseOverviewSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getGenres = async (config?: UseRequestConfig<BrowseGenre[]>) => {
    const res = await useRequest<BrowseGenre, true>(
      BrowseApiRoutes.GENRES,
      { method: 'GET' },
      {
        schema: BrowseGenreSchema,
        silent: true,
        ...config,
      },
    )
    if (Array.isArray(res)) return res
    if (res && typeof res === 'object' && Array.isArray((res as { items?: BrowseGenre[] }).items)) {
      return (res as { items: BrowseGenre[] }).items
    }
    return []
  }

  const getYears = async (config?: UseRequestConfig<BrowseYearsResponse>) => {
    const res = await useRequest<BrowseYearsResponse>(
      BrowseApiRoutes.YEARS,
      { method: 'GET' },
      {
        schema: BrowseYearsResponseSchema,
        silent: true,
        ...config,
      },
    )
    return res ?? { decades: [], years: [] }
  }

  const getAlbums = async (
    params?: BrowseAlbumsParams,
    config?: UseRequestConfig<BrowseAlbum[]>,
  ): Promise<BrowseListResult<BrowseAlbum>> => {
    const limit = params?.limit ?? 20
    const offset = params?.offset ?? 0
    const cleanParams: Record<string, number | string> = { limit, offset }

    if (params?.genre) cleanParams.genre = params.genre
    if (params?.decade != null && params.decade !== '') cleanParams.decade = params.decade
    if (params?.year != null && params.year !== '') cleanParams.year = params.year
    if (params?.sort) cleanParams.sort = params.sort
    if (params?.page != null) cleanParams.page = params.page

    const res = await useRequest<BrowseAlbum, true>(
      BrowseApiRoutes.ALBUMS,
      { method: 'GET', params: cleanParams },
      {
        schema: BrowseAlbumSchema,
        silent: true,
        ...config,
      },
    )

    return toListResult<BrowseAlbum>(res, limit, offset)
  }

  const getArtists = async (
    params?: BrowseArtistsParams,
    config?: UseRequestConfig<BrowseArtist[]>,
  ): Promise<BrowseListResult<BrowseArtist>> => {
    const limit = params?.limit ?? 12
    const offset = params?.offset ?? 0
    const cleanParams: Record<string, number | string> = { limit, offset }

    if (params?.genre) cleanParams.genre = params.genre
    if (params?.sort) cleanParams.sort = params.sort
    if (params?.page != null) cleanParams.page = params.page

    const res = await useRequest<BrowseArtist, true>(
      BrowseApiRoutes.ARTISTS,
      { method: 'GET', params: cleanParams },
      {
        schema: BrowseArtistSchema,
        silent: true,
        ...config,
      },
    )

    return toListResult<BrowseArtist>(res, limit, offset)
  }

  return {
    getAlbums,
    getArtists,
    getGenres,
    getOverview,
    getYears,
  }
}
