import type { PlaybackTrack } from '@/services/api/player/types'

const STREAM_ORIGIN = String(
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
).replace(/\/$/, '')

// Resolve STREAM_ORIGIN to an absolute URL. If VITE_API_BASE_URL is relative
// (e.g. "/api/v1"), resolve it against the backend origin (port 8080) so audio
// requests go directly to the backend instead of through the Vite dev proxy
// which may not proxy /public/media/* paths.
function resolveStreamOrigin(origin: string): string {
  if (origin.startsWith('/')) {
    return `http://localhost:8080${origin}`
  }
  if (origin.startsWith('http://') || origin.startsWith('https://')) {
    return origin
  }
  return `http://localhost:8080${origin}`
}

const STREAM_BASE = resolveStreamOrigin(STREAM_ORIGIN)

/**
 * Input shape accepted by the factory.
 * Supports the common API response patterns (snake_case, camelCase, mixed).
 */
export interface PlaybackTrackInput {
  /** Unused fields are ignored (allows passing raw API data) */
  [key: string]: unknown
  /** Common aliases: album_id, albumId */
  album_id?: null | number | string
  /** Common aliases: album_title, albumTitle */
  album_title?: null | string
  albumId?: null | number | string
  albumTitle?: null | string
  artist?: null | string
  /** Common aliases: artist_id, artistId */
  artist_id?: null | number | string
  /** Common aliases: artist, artist_name, artistName */
  artist_name?: null | string
  artistId?: null | number | string
  artistName?: null | string
  /** Common aliases: audio_url, streamUrl */
  audio_url?: null | string
  /** Common aliases: cover_url, coverUrl */
  cover_url?: null | string
  coverUrl?: null | string
  duration?: null | number
  /** Common aliases: duration_seconds, durationSeconds, duration */
  duration_seconds?: null | number
  durationSeconds?: null | number
  id: number | string
  streamUrl?: null | string
  title?: null | string
}

/**
 * Build a validated PlaybackTrack from various API response shapes.
 *
 * Normalizes snake_case / camelCase / mixed input into the PlaybackTrack schema.
 * Falls back to `getTrackStreamUrl(id)` when no stream URL is provided.
 */
export function buildPlaybackTrack(input: PlaybackTrackInput): PlaybackTrack {
  const id = String(input.id)

  let streamUrl = input.audio_url || input.streamUrl || getTrackStreamUrl(id)

  // In dev mode, route audio through Vite proxy to avoid CORS issues.
  // Vite proxies http://localhost:3000/uploads/... → http://localhost:8080/uploads/...
  if (import.meta.env.DEV && streamUrl) {
    if (streamUrl.startsWith('/api/v1/')) {
      // API path like /api/v1/public/media/audio/:id won't work without audio_url.
      // Set to empty so the player shows a proper error instead of a 404.
      streamUrl = ''
    } else if (streamUrl.startsWith('http://localhost:8080/')) {
      streamUrl = streamUrl.replace('http://localhost:8080/', 'http://localhost:3000/')
    }
  }

  // Also route cover images through Vite proxy in dev mode.
  let coverUrl = input.coverUrl || input.cover_url || null
  if (import.meta.env.DEV && coverUrl && coverUrl.startsWith('http://localhost:8080/')) {
    coverUrl = coverUrl.replace('http://localhost:8080/', 'http://localhost:3000/')
  }

  if (import.meta.env.DEV) {
    console.debug('[playbackTrack] buildPlaybackTrack', {
      audio_url: input.audio_url,
      hasAudioUrl: !!input.audio_url,
      id,
      inputKeys: Object.keys(input),
      source: input.streamUrl ? 'streamUrl' : input.audio_url ? 'audio_url' : 'getTrackStreamUrl',
      streamUrl,
    })
  }

  const rawAlbumId = input.albumId ?? input.album_id
  const rawArtistId = input.artistId ?? input.artist_id

  return {
    albumId: rawAlbumId != null && rawAlbumId !== '' ? String(rawAlbumId) : null,
    albumTitle: input.albumTitle || input.album_title || null,
    artistId: rawArtistId != null && rawArtistId !== '' ? String(rawArtistId) : null,
    artistName: input.artistName || input.artist_name || input.artist || 'Unknown artist',
    coverUrl,
    durationSeconds: input.durationSeconds ?? input.duration_seconds ?? input.duration ?? null,
    id,
    streamUrl,
    title: input.title ?? 'Unknown Track',
  }
}

/**
 * Convenience wrapper: map an array of raw API items to PlaybackTrack[].
 */
export function mapToPlaybackTracks(items: PlaybackTrackInput[]): PlaybackTrack[] {
  return items.map(buildPlaybackTrack)
}

function getTrackStreamUrl(id: string) {
  // In redirect mode, the stream URL is provided by the API via streamUrl field.
  // This fallback should rarely be used since BuildPlaybackResponse returns
  // the presigned URL directly. Use public media as last resort.
  return `${STREAM_BASE}/public/media/audio/${id}`
}
