import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { LyricsApiRoutes } from './enums'
import {
  type CreateLyricsPayload,
  type Lyrics,
  LyricsSchema,
  type UpdateLyricsPayload,
} from './types'

export const useLyricsApi = () => {
  const getTrackLyrics = async (
    trackId: number | string,
    lang?: string,
    config?: UseRequestConfig<Lyrics>,
  ) => {
    const query = lang ? `?lang=${encodeURIComponent(lang)}` : ''

    return useRequest<Lyrics>(
      `${LyricsApiRoutes.GET_TRACK_LYRICS.replace(':trackId', String(trackId))}${query}`,
      { method: 'GET' },
      {
        schema: LyricsSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getLyricsByTrackID = async (
    trackId: number | string,
    config?: UseRequestConfig<Lyrics[]>,
  ) => {
    return useRequest<Lyrics, true>(
      LyricsApiRoutes.GET_TRACK_LYRICS_ALL.replace(':trackId', String(trackId)),
      { method: 'GET' },
      {
        schema: LyricsSchema,
        silent: true,
        ...config,
      },
    )
  }

  const adminCreateLyrics = async (
    payload: CreateLyricsPayload,
    config?: UseRequestConfig<Lyrics>,
  ) => {
    return useRequest<Lyrics>(
      LyricsApiRoutes.ADMIN_CREATE,
      {
        data: payload,
        method: 'POST',
      },
      {
        schema: LyricsSchema,
        silent: false,
        ...config,
      },
    )
  }

  const adminUpdateLyrics = async (
    id: number | string,
    payload: UpdateLyricsPayload,
    config?: UseRequestConfig<Lyrics>,
  ) => {
    return useRequest<Lyrics>(
      LyricsApiRoutes.ADMIN_UPDATE.replace(':id', String(id)),
      {
        data: payload,
        method: 'PUT',
      },
      {
        schema: LyricsSchema,
        silent: false,
        ...config,
      },
    )
  }

  const fetchLrcLyrics = async (trackId: number | string, config?: UseRequestConfig<Lyrics>) => {
    return useRequest<Lyrics>(
      LyricsApiRoutes.ADMIN_FETCH_LRC.replace(':trackId', String(trackId)),
      { method: 'POST' },
      {
        schema: LyricsSchema,
        silent: false,
        ...config,
      },
    )
  }

  /**
   * Fetches lyrics using a pipeline:
   * 1. Tries LRCLIB (internet)
   * 2. If not found, falls back to AI generation via ML service
   *
   * Response sources:
   * - `lrclib` — lyrics were found on LRCLIB and saved
   * - `ai` — AI generation enqueued (poll track lyrics after ~30s)
   * - `none` — neither source had results
   */
  const fetchOrGenerateLyrics = async (trackId: number | string, config?: UseRequestConfig) => {
    return useRequest<{
      data?: Lyrics
      job_id?: string
      message?: string
      source: 'ai' | 'lrclib' | 'none' | 'openrouter'
      success: boolean
      track_id?: string
    }>(
      LyricsApiRoutes.ADMIN_FETCH_OR_GENERATE.replace(':trackId', String(trackId)),
      { method: 'POST' },
      {
        silent: false,
        ...config,
      },
    )
  }

  /**
   * Polls the AI lyrics generation status for a track.
   * Returns progress info while AI is working, or completed lyrics when done.
   */
  const aiStatus = async (trackId: number | string, config?: UseRequestConfig) => {
    return useRequest<{
      job_id?: string
      lyrics?: Lyrics
      message?: string
      progress_pct?: number
      source?: string
      status:
        | 'callback_pending'
        | 'completed'
        | 'downloading'
        | 'failed'
        | 'formatting'
        | 'not_found'
        | 'queued'
        | 'transcribing'
        | 'unavailable'
      success: boolean
      track_id?: string
    }>(
      LyricsApiRoutes.ADMIN_AI_STATUS.replace(':trackId', String(trackId)),
      { method: 'GET' },
      {
        silent: true,
        ...config,
      },
    )
  }

  const adminDeleteLyrics = async (id: number | string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      LyricsApiRoutes.ADMIN_DELETE.replace(':id', String(id)),
      { method: 'DELETE' },
      {
        silent: false,
        ...config,
      },
    )
  }

  /**
   * Syncs plain text lyrics to LRC format using OpenRouter AI.
   * Sends plain text, receives synced LRC lyrics.
   */
  const syncWithAI = async (
    payload: {
      artist_name?: string
      plain_text: string
      track_id: string
      track_title?: string
    },
    config?: UseRequestConfig,
  ) => {
    return useRequest<{
      data?: Lyrics
      message?: string
      source: 'none' | 'openrouter'
      success: boolean
    }>(
      LyricsApiRoutes.ADMIN_SYNC_AI,
      { data: payload, method: 'POST', timeout: 180000 }, // 3min for slow AI models
      {
        silent: false,
        ...config,
      },
    )
  }

  /**
   * Reviews and fixes existing LRC lyrics using OpenRouter AI.
   * Sends existing LRC, receives fixed LRC content.
   */
  const reviewWithAI = async (
    payload: {
      artist_name?: string
      existing_lrc: string
      track_id: string
      track_title?: string
    },
    config?: UseRequestConfig,
  ) => {
    return useRequest<{
      data?: {
        content: string
        type: string
      }
      language?: string
      message?: string
      source: 'none' | 'openrouter'
      success: boolean
    }>(
      LyricsApiRoutes.ADMIN_REVIEW_AI,
      { data: payload, method: 'POST', timeout: 180000 }, // 3min for slow AI models
      {
        silent: false,
        ...config,
      },
    )
  }

  return {
    adminCreateLyrics,
    adminDeleteLyrics,
    adminUpdateLyrics,
    aiStatus,
    fetchLrcLyrics,
    fetchOrGenerateLyrics,
    getLyricsByTrackID,
    getTrackLyrics,
    reviewWithAI,
    syncWithAI,
  }
}
