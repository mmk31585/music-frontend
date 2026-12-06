import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { PlaybackEventsApiRoutes } from './enums'
import {
  type PlaybackEvent,
  PlaybackEventSchema,
  type PlaybackEventRequest,
  PlaybackEventRequestSchema,
  type PlaybackEventResponse,
  PlaybackEventResponseSchema,
} from './types'

export const usePlaybackEventsApi = () => {
  /**
   * Send a single playback event.
   * Backend: POST /playback-events → PlaybackEventResponse
   */
  const sendEvent = async (
    event: PlaybackEvent,
    config?: UseRequestConfig<PlaybackEventResponse>,
  ) => {
    return useRequest<PlaybackEventResponse>(
      PlaybackEventsApiRoutes.EVENTS,
      {
        data: event,
        method: 'POST',
      },
      {
        schema: PlaybackEventResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  /**
   * Send a batch of playback events.
   * Backend: POST /playback-events/batch → PlaybackEventResponse
   */
  const sendBatch = async (
    payload: PlaybackEventRequest,
    config?: UseRequestConfig<PlaybackEventResponse>,
  ) => {
    return useRequest<PlaybackEventResponse>(
      PlaybackEventsApiRoutes.EVENTS_BATCH,
      {
        data: payload,
        method: 'POST',
      },
      {
        schema: PlaybackEventResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  return {
    sendBatch,
    sendEvent,
  }
}
