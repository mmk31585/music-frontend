import { useRequest } from '@/composables/useRequest'
import { apiReplaceParams } from '@/utils/api-replace-params'

import { PlayerApiRoutes } from './enums'
import { type PlaybackTrack, PlaybackTrackSchema } from './types'

import { useUserAuthStore } from '@/stores/user-auth'

function buildStreamUrl(path: string) {
  const origin = getApiOrigin()

  return `${origin}${path}`
}

function getApiOrigin() {
  return String(import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1').replace(
    /\/$/,
    '',
  )
}

export const usePlayerApi = () => {
  const getPlaybackTrack = async (id: string) => {
    return useRequest<PlaybackTrack>(
      apiReplaceParams(PlayerApiRoutes.GET_PLAYBACK_TRACK, { id }),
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
    const url = buildStreamUrl(apiReplaceParams(PlayerApiRoutes.STREAM_TRACK, { id }))
    const authStore = useUserAuthStore()
    const token = authStore.token
    if (token) {
      return `${url}?token=${encodeURIComponent(token)}`
    }
    return url
  }

  return {
    getPlaybackTrack,
    getTrackStreamUrl,
  }
}

export type { PlaybackTrack }
