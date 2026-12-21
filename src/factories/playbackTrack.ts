import type { PlaybackTrack } from '@/services/api/player/types'

import { normalizeMediaUrl } from '@/utils/helpers'

const API_BASE = String(import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')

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

  const rawStreamUrl = input.audio_url || input.streamUrl || getTrackStreamUrl(id)
  const streamUrl = normalizeMediaUrl(rawStreamUrl) || rawStreamUrl
  const coverUrl = normalizeMediaUrl(input.coverUrl || input.cover_url || null)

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
  const streamMode =
    (import.meta.env as Record<string, string | undefined>).VITE_STREAM_MODE || 'proxy'
  if (streamMode === 'redirect') {
    return `${API_BASE}/player/tracks/${id}/stream`
  }
  return `${API_BASE}/public/media/audio/${id}`
}
