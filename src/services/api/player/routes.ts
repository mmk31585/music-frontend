import { useRequest } from '@/composables/useRequest'
import { getPresignedExpiresAt, isPresignedUrl } from '@/utils/coverFallback'
import { normalizeMediaUrl } from '@/utils/helpers'

import { type PlaybackTrack, PlaybackTrackSchema } from './types'

const PLAYBACK_CACHE_TTL_MS = 5 * 60 * 1000
const PLAYBACK_CACHE_MAX_ENTRIES = 100
const PRESIGN_EXPIRY_BUFFER_MS = 60_000

interface CachedPlaybackEntry {
  expiresAt: number
  track: PlaybackTrack
}

const playbackTrackCache = new Map<string, CachedPlaybackEntry>()
const inFlightPlaybackRequests = new Map<string, Promise<PlaybackTrack>>()

export function clearPlaybackTrackCache(): void {
  playbackTrackCache.clear()
  inFlightPlaybackRequests.clear()
}

function getCachedPlaybackTrack(id: string): null | PlaybackTrack {
  const entry = playbackTrackCache.get(id)
  if (!entry) return null
  if (Date.now() >= entry.expiresAt) {
    playbackTrackCache.delete(id)
    return null
  }
  return entry.track
}

function setCachedPlaybackTrack(id: string, track: PlaybackTrack): void {
  const now = Date.now()
  let expiresAt = now + PLAYBACK_CACHE_TTL_MS

  if (isPresignedUrl(track.streamUrl)) {
    const streamExpiresAt = getPresignedExpiresAt(track.streamUrl)
    if (streamExpiresAt === null || streamExpiresAt - now <= PRESIGN_EXPIRY_BUFFER_MS) {
      return
    }
    expiresAt = Math.min(expiresAt, streamExpiresAt - PRESIGN_EXPIRY_BUFFER_MS)
  }

  if (playbackTrackCache.size >= PLAYBACK_CACHE_MAX_ENTRIES) {
    const oldestKey = playbackTrackCache.keys().next().value
    if (oldestKey !== undefined) playbackTrackCache.delete(oldestKey)
  }
  playbackTrackCache.set(id, { expiresAt, track })
}

export const usePlayerApi = () => {
  const getPlaybackTrack = async (id: string): Promise<PlaybackTrack> => {
    const cached = getCachedPlaybackTrack(id)
    if (cached) return cached

    const inFlight = inFlightPlaybackRequests.get(id)
    if (inFlight) return inFlight

    const promise = useRequest<PlaybackTrack>(
      `/player/tracks/${id}`,
      {
        method: 'GET',
      },
      {
        schema: PlaybackTrackSchema,
        silent: true,
      },
    )
      .then((track) => {
        const normalized: PlaybackTrack = {
          ...track,
          coverUrl: normalizeMediaUrl(track.coverUrl),
          streamUrl: normalizeMediaUrl(track.streamUrl) || track.streamUrl,
        }
        setCachedPlaybackTrack(id, normalized)
        return normalized
      })
      .finally(() => {
        inFlightPlaybackRequests.delete(id)
      })

    inFlightPlaybackRequests.set(id, promise)
    return promise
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
