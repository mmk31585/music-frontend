import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { AIApiRoutes } from './enums'
import {
  type AIPlaylistResponse,
  AIPlaylistResponseSchema,
  type AnalyzeMoodPayload,
  type EmbeddingPayload,
  type EmbeddingResponse,
  EmbeddingResponseSchema,
  type GeneratePlaylistPayload,
  type MoodResponse,
  MoodResponseSchema,
  type TrackMeta,
} from './types'

export const useAIApi = () => {
  const generatePlaylist = async (
    payload: GeneratePlaylistPayload,
    config?: UseRequestConfig<AIPlaylistResponse>,
  ) => {
    return useRequest<AIPlaylistResponse>(
      AIApiRoutes.GENERATE_PLAYLIST,
      { data: payload, method: 'POST' },
      { schema: AIPlaylistResponseSchema, silent: false, ...config },
    )
  }

  const analyzeMood = async (
    payload: AnalyzeMoodPayload,
    config?: UseRequestConfig<MoodResponse>,
  ) => {
    return useRequest<MoodResponse>(
      AIApiRoutes.ANALYZE_MOOD,
      { data: payload, method: 'POST' },
      { schema: MoodResponseSchema, silent: false, ...config },
    )
  }

  const getMood = async (trackId: string, config?: UseRequestConfig<MoodResponse>) => {
    return useRequest<MoodResponse>(
      AIApiRoutes.GET_MOOD.replace(':trackId', trackId),
      { method: 'GET' },
      { schema: MoodResponseSchema, silent: true, ...config },
    )
  }

  const generateEmbedding = async (
    payload: EmbeddingPayload,
    config?: UseRequestConfig<EmbeddingResponse[]>,
  ) => {
    return useRequest<EmbeddingResponse[]>(
      AIApiRoutes.GENERATE_EMBEDDING,
      { data: payload, method: 'POST' },
      { schema: EmbeddingResponseSchema, silent: false, ...config },
    )
  }

  const similarByMood = async (
    trackId: string,
    mood?: string,
    config?: UseRequestConfig<TrackMeta[]>,
  ) => {
    const params: Record<string, string> = {}
    if (mood) params.mood = mood
    return useRequest<TrackMeta[]>(
      AIApiRoutes.SIMILAR_BY_MOOD.replace(':trackId', trackId),
      { method: 'GET', params },
      { silent: true, ...config },
    )
  }

  const similarByEmbedding = async (trackId: string, config?: UseRequestConfig<TrackMeta[]>) => {
    return useRequest<TrackMeta[]>(
      AIApiRoutes.SIMILAR_BY_EMBEDDING.replace(':trackId', trackId),
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  return {
    analyzeMood,
    generateEmbedding,
    generatePlaylist,
    getMood,
    similarByEmbedding,
    similarByMood,
  }
}
