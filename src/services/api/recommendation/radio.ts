import type { UseRequestConfig } from '@/plugins/client/types'
import type { PlaybackTrack } from '@/services/api/player'

import { useRequest } from '@/composables/useRequest'

export interface NextBatchResponse {
  has_more: boolean
  tracks: PlaybackTrack[]
}

export interface RadioSession {
  seed_track_id: string
  session_id: string
}

export interface StartRadioResponse {
  session_id: string
  tracks: PlaybackTrack[]
}

export const useRadioApi = () => {
  const startRadio = async (
    seedTrackId: string,
    seedType?: string,
    config?: UseRequestConfig<StartRadioResponse>,
  ): Promise<StartRadioResponse> => {
    return useRequest<StartRadioResponse>(
      '/radio/start',
      {
        data: { seed_track_id: seedTrackId, seed_type: seedType || 'track' },
        method: 'POST',
      },
      { silent: true, ...config },
    )
  }

  const getNextRadioBatch = async (
    sessionId: string,
    count?: number,
    config?: UseRequestConfig<NextBatchResponse>,
  ): Promise<NextBatchResponse> => {
    const params: Record<string, number | string> = {}
    if (count) params.count = count
    return useRequest<NextBatchResponse>(
      `/radio/${sessionId}/next`,
      {
        method: 'GET',
        params,
      },
      { ...config },
    )
  }

  const endRadio = async (sessionId: string, config?: UseRequestConfig<any>): Promise<void> => {
    await useRequest(`/radio/${sessionId}/end`, { method: 'POST' }, { silent: true, ...config })
  }

  return {
    endRadio,
    getNextRadioBatch,
    startRadio,
  }
}
