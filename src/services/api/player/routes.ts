import { useRequest } from '@/composables/useRequest'

import { type PlaybackTrack, PlaybackTrackSchema } from './types'

export const usePlayerApi = () => {
  const getPlaybackTrack = async (id: string) => {
    return useRequest<PlaybackTrack>(
      `/api/v1/player/tracks/${id}`,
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
    // Public media endpoint — no auth required, supports Range/206 for seeking
    const origin = String(
      import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
    ).replace(/\/$/, '')
    return `${origin}/public/media/audio/${id}`
  }

  return {
    getPlaybackTrack,
    getTrackStreamUrl,
  }
}

export type { PlaybackTrack }
