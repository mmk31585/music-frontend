import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { ReactionsApiRoutes } from './enums'
import {
  type CountsResponse,
  CountsResponseSchema,
  type Reaction,
  type ReactRequest,
} from './types'

export const useReactionsApi = () => {
  const react = async (payload: ReactRequest, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      ReactionsApiRoutes.REACT,
      { data: payload, method: 'POST' },
      { silent: false, ...config },
    )
  }

  const removeReaction = async (
    targetType: string,
    targetId: string,
    config?: UseRequestConfig<void>,
  ) => {
    return useRequest<void>(
      ReactionsApiRoutes.REMOVE.replace(':targetType', targetType).replace(':targetId', targetId),
      { method: 'DELETE' },
      { silent: false, ...config },
    )
  }

  const getUserReaction = async (
    targetType: string,
    targetId: string,
    config?: UseRequestConfig<{ reaction: null | Reaction }>,
  ) => {
    return useRequest<{ reaction: null | Reaction }>(
      ReactionsApiRoutes.USER_REACTION.replace(':targetType', targetType).replace(
        ':targetId',
        targetId,
      ),
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  const getCounts = async (
    targetType: string,
    targetId: string,
    config?: UseRequestConfig<CountsResponse>,
  ) => {
    return useRequest<CountsResponse>(
      ReactionsApiRoutes.COUNTS.replace(':targetType', targetType).replace(':targetId', targetId),
      { method: 'GET' },
      { schema: CountsResponseSchema, silent: true, ...config },
    )
  }

  const getLikedTracks = async (
    params?: { limit?: number; offset?: number; user_id?: string },
    config?: UseRequestConfig<{ items: any[] }>,
  ) => {
    return useRequest<{ items: any[] }>(
      ReactionsApiRoutes.LIKED_TRACKS,
      { method: 'GET', params },
      { silent: true, ...config },
    )
  }

  const getLikedAlbums = async (
    params?: { limit?: number; offset?: number; user_id?: string },
    config?: UseRequestConfig<{ items: any[] }>,
  ) => {
    return useRequest<{ items: any[] }>(
      ReactionsApiRoutes.LIKED_ALBUMS,
      { method: 'GET', params },
      { silent: true, ...config },
    )
  }

  return { getCounts, getLikedAlbums, getLikedTracks, getUserReaction, react, removeReaction }
}
