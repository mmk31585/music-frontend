import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { QueueApiRoutes } from './enums'
import {
  type AddTrackPayload,
  type AddTrackResponse,
  AddTrackResponseSchema,
  type QueueResponse,
  QueueResponseSchema,
  type ReorderQueuePayload,
} from './types'

export const useQueueApi = () => {
  const getQueue = async (config?: UseRequestConfig<QueueResponse>) => {
    return useRequest<QueueResponse>(
      QueueApiRoutes.GET,
      { method: 'GET' },
      { schema: QueueResponseSchema, silent: true, ...config },
    )
  }

  const addTrack = async (
    payload: AddTrackPayload,
    config?: UseRequestConfig<AddTrackResponse>,
  ) => {
    return useRequest<AddTrackResponse>(
      QueueApiRoutes.ADD_TRACK,
      { data: payload, method: 'POST' },
      { schema: AddTrackResponseSchema, silent: false, ...config },
    )
  }

  const removeTrack = async (id: string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      QueueApiRoutes.REMOVE_TRACK.replace(':id', id),
      { method: 'DELETE' },
      { silent: false, ...config },
    )
  }

  const reorder = async (payload: ReorderQueuePayload, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      QueueApiRoutes.REORDER,
      { data: payload, method: 'PUT' },
      { silent: false, ...config },
    )
  }

  const clear = async (config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      QueueApiRoutes.CLEAR,
      { method: 'DELETE' },
      { silent: false, ...config },
    )
  }

  return {
    addTrack,
    clear,
    getQueue,
    removeTrack,
    reorder,
  }
}
