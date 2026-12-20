import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import type {
  ContentVersion,
  Contribution,
  ContributionHistoryItem,
  ContributorStats,
  CreateContributionPayload,
  PaginatedResponse,
  ReviewContributionPayload,
} from './types'

import { ContributionApiRoutes } from './enums'

interface RawUnwrappedPaginated<T> {
  items?: T[]
  page?: number
  page_size?: number
  total?: number
}

function normalizePaginated<T>(
  raw: null | PaginatedResponse<T> | RawUnwrappedPaginated<T> | undefined,
): PaginatedResponse<T> {
  if (!raw || typeof raw !== 'object') {
    return { data: [], meta: { page: 1, page_size: 20, total: 0 } }
  }
  if ('data' in raw && Array.isArray(raw.data) && 'meta' in raw && raw.meta) {
    return {
      data: raw.data,
      meta: {
        page: Number(raw.meta.page ?? 1),
        page_size: Number(raw.meta.page_size ?? 20),
        total: Number(raw.meta.total ?? raw.data.length),
      },
    }
  }
  const unwrapped = raw as RawUnwrappedPaginated<T>
  const items = Array.isArray(unwrapped.items) ? unwrapped.items : []
  return {
    data: items,
    meta: {
      page: Number(unwrapped.page ?? 1),
      page_size: Number(unwrapped.page_size ?? 20),
      total: Number(unwrapped.total ?? items.length),
    },
  }
}

export const useContributionApi = () => {
  const create = async (
    payload: CreateContributionPayload,
    config?: UseRequestConfig<Contribution>,
  ) => {
    return useRequest<Contribution>(
      ContributionApiRoutes.CREATE,
      { data: payload, method: 'POST' },
      { silent: false, ...config },
    )
  }

  const listMy = async (
    params?: { page?: number; page_size?: number },
    config?: UseRequestConfig<PaginatedResponse<Contribution>>,
  ): Promise<PaginatedResponse<Contribution>> => {
    const res = await useRequest<PaginatedResponse<Contribution>>(
      ContributionApiRoutes.LIST_MY,
      { method: 'GET', params },
      { silent: true, ...config },
    )
    return normalizePaginated<Contribution>(res)
  }

  const listPending = async (
    params?: { page?: number; page_size?: number; q?: string; type?: string },
    config?: UseRequestConfig<PaginatedResponse<Contribution>>,
  ): Promise<PaginatedResponse<Contribution>> => {
    const res = await useRequest<PaginatedResponse<Contribution>>(
      ContributionApiRoutes.LIST_PENDING,
      { method: 'GET', params },
      { silent: true, ...config },
    )
    return normalizePaginated<Contribution>(res)
  }

  const getById = async (id: string, config?: UseRequestConfig<Contribution>) => {
    return useRequest<Contribution>(
      ContributionApiRoutes.GET_BY_ID.replace(':id', id),
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  const review = async (
    id: string,
    payload: ReviewContributionPayload,
    config?: UseRequestConfig<Contribution>,
  ) => {
    return useRequest<Contribution>(
      ContributionApiRoutes.REVIEW.replace(':id', id),
      { data: payload, method: 'POST' },
      { silent: false, ...config },
    )
  }

  const getHistory = async (id: string, config?: UseRequestConfig<ContributionHistoryItem[]>) => {
    return useRequest<ContributionHistoryItem[]>(
      ContributionApiRoutes.HISTORY.replace(':id', id),
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  const getLeaderboard = async (
    params?: { limit?: number },
    config?: UseRequestConfig<ContributorStats[]>,
  ) => {
    return useRequest<ContributorStats[]>(
      ContributionApiRoutes.LEADERBOARD,
      { method: 'GET', params },
      { silent: true, ...config },
    )
  }

  const getByTarget = async (
    targetType: string,
    targetId: string,
    config?: UseRequestConfig<Contribution[]>,
  ) => {
    return useRequest<Contribution[]>(
      ContributionApiRoutes.BY_TARGET.replace(':targetType', targetType).replace(
        ':targetId',
        targetId,
      ),
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  const getVersions = async (
    targetType: string,
    targetId: string,
    config?: UseRequestConfig<ContentVersion[]>,
  ) => {
    return useRequest<ContentVersion[]>(
      ContributionApiRoutes.VERSIONS.replace(':targetType', targetType).replace(
        ':targetId',
        targetId,
      ),
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  const apply = async (id: string, config?: UseRequestConfig<Contribution>) => {
    return useRequest<Contribution>(
      ContributionApiRoutes.APPLY.replace(':id', id),
      { method: 'POST' },
      { silent: false, ...config },
    )
  }

  const adminListContributions = async (
    params?: { page?: number; page_size?: number; q?: string; status?: string; type?: string },
    config?: UseRequestConfig<PaginatedResponse<Contribution>>,
  ): Promise<PaginatedResponse<Contribution>> => {
    const res = await useRequest<PaginatedResponse<Contribution>>(
      ContributionApiRoutes.ADMIN_LIST,
      { method: 'GET', params },
      { silent: true, ...config },
    )
    return normalizePaginated<Contribution>(res)
  }

  return {
    adminListContributions,
    apply,
    create,
    getById,
    getByTarget,
    getHistory,
    getLeaderboard,
    getVersions,
    listMy,
    listPending,
    review,
  }
}
