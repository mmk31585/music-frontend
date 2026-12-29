import { z } from 'zod'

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

const StartRadioResponseSchema = z
  .object({
    session_id: z.union([z.string(), z.number()]).nullable().optional().transform((v) => (v == null ? '' : String(v))),
    tracks: z.array(z.any()).nullable().optional().transform((v) => v ?? []),
  })
  .passthrough()

const NextBatchResponseSchema = z
  .object({
    has_more: z.boolean().nullable().optional().transform((v) => Boolean(v)),
    tracks: z.array(z.any()).nullable().optional().transform((v) => v ?? []),
  })
  .passthrough()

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
      { schema: StartRadioResponseSchema as z.ZodType<StartRadioResponse>, silent: true, ...config },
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
      { schema: NextBatchResponseSchema as z.ZodType<NextBatchResponse>, silent: true, ...config },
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
