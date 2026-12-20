import { useRequest } from '@/composables/useRequest'

import { type PlaybackTrack, PlaybackTrackSchema } from './types'

export const usePlayerApi = () => {
  const getPlaybackTrack = async (id: string) => {
    return useRequest<PlaybackTrack>(
      `/player/tracks/${id}`,
      {
        method: 'GET',
      },
      {
        schema: PlaybackTrackSchema,
        silent: true,
      },
    )
  }

  const getTrackStreamUrl = (id: string) => {
    const apiBase = String(import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')
    const streamMode =
      (import.meta.env as Record<string, string | undefined>).VITE_STREAM_MODE || 'proxy'
    if (streamMode === 'redirect') {
      return `${apiBase}/player/tracks/${id}/stream`
    }
    return `${apiBase}/public/media/audio/${id}`
  }

  return {
    getPlaybackTrack,
    getTrackStreamUrl,
  }
}

export type { PlaybackTrack }
