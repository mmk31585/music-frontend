import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'
import { apiReplaceParams } from '@/utils/api-replace-params'

import { HistoryApiRoutes } from './enums'
import {
  type HistoryItem,
  HistoryItemSchema,
  type HistoryResponse,
  HistoryResponseSchema,
} from './types'

export interface RecordPlayPayload {
  completed: boolean
  duration: number
  session_id?: string
  track_duration_ms?: number
  track_id: string
}

export interface RecentlyPlayedParams {
  limit?: number
}

export const useHistoryApi = () => {
  /**
   * Record that the user played a track. Triggers gamification (XP, challenges, badges).
   * Backend: POST /history/record → ListeningHistoryItem
   */
  const recordPlay = async (payload: RecordPlayPayload, config?: UseRequestConfig<HistoryItem>) => {
    return useRequest<HistoryItem>(
      HistoryApiRoutes.RECORD,
      {
        data: payload,
        method: 'POST',
      },
      {
        schema: HistoryItemSchema,
        silent: true,
        ...config,
      },
    )
  }

  /**
   * Get paginated listening history.
   * Backend: GET /history → HistoryResponse { items, pagination }
   */
  const getHistory = async (
    params?: { limit?: number; offset?: number },
    config?: UseRequestConfig<HistoryResponse>,
  ) => {
    return useRequest<HistoryResponse>(
      HistoryApiRoutes.LIST,
      {
        method: 'GET',
        params,
      },
      {
        schema: HistoryResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  /**
   * Get recently played tracks for the authenticated user.
   * Backend: GET /library/history/recent → HistoryResponse
   */
  const getRecentlyPlayed = async (
    params?: RecentlyPlayedParams,
    config?: UseRequestConfig<HistoryResponse>,
  ) => {
    return useRequest<HistoryResponse>(
      HistoryApiRoutes.RECENTLY_PLAYED,
      {
        method: 'GET',
        params,
      },
      {
        schema: HistoryResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  /**
   * Delete a single history entry.
   * Backend: DELETE /history/:id → 204
   */
  const deleteHistoryItem = async (id: string) => {
    return useRequest<void>(apiReplaceParams(HistoryApiRoutes.DELETE_ITEM, { id }), {
      method: 'DELETE',
    })
  }

  /**
   * Clear all listening history for the current user.
   * Backend: DELETE /history → 204
   */
  const clearAllHistory = async () => {
    return useRequest<void>(HistoryApiRoutes.CLEAR_ALL, { method: 'DELETE' })
  }

  return {
    clearAllHistory,
    deleteHistoryItem,
    getHistory,
    getRecentlyPlayed,
    recordPlay,
  }
}
