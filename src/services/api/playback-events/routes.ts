import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { PlaybackEventsApiRoutes } from './enums'
import {
  type BackendPlaybackEventPayload,
  type PlaybackEventResponse,
  PlaybackEventResponseSchema,
} from './types'

export const usePlaybackEventsApi = () => {
  /**
   * Send a single playback event.
   * Backend: POST /events → PlaybackEventResponse
   */
  const sendEvent = async (
    event: BackendPlaybackEventPayload,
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

  return {
    sendEvent,
  }
}
