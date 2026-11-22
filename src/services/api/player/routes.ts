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
    const origin = String(
      import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
    ).replace(/\/$/, '')

    // In redirect mode, the stream URL comes from the API (presigned URL).
    // In proxy mode, fall back to the public media proxy endpoint.
    const streamMode = import.meta.env.VITE_STREAM_MODE || 'proxy'
    if (streamMode === 'redirect') {
      // Redirect mode: stream URL is provided by the API via streamUrl field.
      // This fallback should rarely be used since BuildPlaybackResponse returns
      // the presigned URL directly. Use public media as last resort.
      return `${origin}/public/media/audio/${id}`
    }
    // Proxy mode: public media endpoint proxies bytes, no auth required.
    return `${origin}/public/media/audio/${id}`
  }

  return {
    getPlaybackTrack,
    getTrackStreamUrl,
  }
}

export type { PlaybackTrack }
