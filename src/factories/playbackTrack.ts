import type { PlaybackTrack } from '@/services/api/player/types'

import { isFreshPresignedUrl, isPresignedUrl } from '@/utils/coverFallback'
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
  artists?: Array<{
    artist_id?: null | number | string
    artistId?: null | number | string
    id?: null | number | string
    name?: null | string
    position?: null | number
    role?: null | string
  }>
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

  const candidateStream = input.audio_url || input.streamUrl || ''
  const isPresigned = isPresignedUrl(candidateStream)
  const canUseDirectStream = candidateStream && (!isPresigned || isFreshPresignedUrl(candidateStream))
  const rawStreamUrl = canUseDirectStream ? candidateStream : getTrackStreamUrl(id)
  const streamUrl = normalizeMediaUrl(rawStreamUrl) || rawStreamUrl
  const coverUrl = normalizeMediaUrl(input.coverUrl || input.cover_url || null)

  const rawAlbumId = input.albumId ?? input.album_id
  const firstArtistId = Array.isArray(input.artists)
    ? input.artists
        .slice()
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
        .map((a) => a.artist_id ?? a.artistId ?? a.id)
        .find((v) => v != null && v !== '')
    : null
  const rawArtistId = input.artistId ?? input.artist_id ?? firstArtistId
  const fallbackArtist = input.artistName || input.artist_name || input.artist || 'Unknown artist'

  return {
    albumId: rawAlbumId != null && rawAlbumId !== '' ? String(rawAlbumId) : null,
    albumTitle: input.albumTitle || input.album_title || null,
    artistId: rawArtistId != null && rawArtistId !== '' ? String(rawArtistId) : null,
    artistName: formatArtists(input.artists, fallbackArtist),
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

function formatArtists(
  artists: PlaybackTrackInput['artists'],
  fallback: string,
): string {
  if (!Array.isArray(artists) || artists.length === 0) return fallback
  const valid = artists
    .filter((a) => a && typeof a.name === 'string' && a.name.trim().length > 0)
    .slice()
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
  if (valid.length === 0) return fallback

  const unique = (list: typeof valid) => [...new Set(list.map((a) => a.name!.trim()))]
  const primary = unique(
    valid.filter((a) => {
      const r = (a.role ?? '').trim().toLowerCase()
      return !r || r === 'primary' || r === 'main'
    }),
  )
  const featured = unique(
    valid.filter((a) => {
      const r = (a.role ?? '').trim().toLowerCase()
      return r === 'featured' || r === 'feat'
    }),
  )
  const others = unique(
    valid.filter((a) => {
      const r = (a.role ?? '').trim().toLowerCase()
      return r && r !== 'primary' && r !== 'main' && r !== 'featured' && r !== 'feat'
    }),
  )
  const mainNames = primary.length > 0 ? [...primary, ...others] : others

  if (mainNames.length > 0 && featured.length > 0) {
    return `${mainNames.join(', ')} feat. ${featured.join(', ')}`
  }
  if (mainNames.length > 0) return mainNames.join(', ')
  if (featured.length > 0) return featured.join(', ')
  return fallback
}

function getTrackStreamUrl(id: string) {
  return `${API_BASE}/player/tracks/${id}/stream`
}
