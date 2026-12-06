import { z } from 'zod'

import { IdSchema } from '../common'
import { GenreSchema } from '../genres'

export const TrackArtistRequestSchema = z.object({
  artist_id: IdSchema,
  position: z.number().int().nonnegative().optional(),
  role: z.string(),
})

const TrackArtistSchema = z.object({
  artist_id: IdSchema.optional().nullable().default(null),
  name: z.string(),
  position: z.number().optional(),
  role: z.string().optional(),
  slug: z.string().optional(),
})

export const TrackSchema = z.object({
  album_id: IdSchema.optional().nullable().default(null),
  artist_id: IdSchema.optional().nullable().default(null),
  artist_name: z.string().optional().nullable().default(null),
  artists: z.array(TrackArtistSchema).optional().default([]),
  audio_media_id: z.string().optional().nullable().default(null),
  audio_url: z.string().optional().nullable().default(null),
  cover_media_id: z.string().optional().nullable().default(null),
  cover_url: z.string().optional().nullable().default(null),
  created_at: z.string().optional().nullable().default(null),
  duration_seconds: z.number().default(0),
  explicit: z.boolean().default(false),
  genres: z.array(GenreSchema).optional().default([]),
  id: IdSchema,
  is_public: z.boolean().optional().default(true),
  play_count: z.number().default(0),
  slug: z.string().optional(),
  title: z.string(),
  track_number: z.number().optional().nullable().default(null),
  updated_at: z.string().optional().nullable().default(null),
})

export type Track = {
  album_id: null | number | string
  album_title?: null | string
  artist_id: null | number | string
  artist_name: null | string
  artists?: Array<{
    artist_id: null | number | string
    name: string
    position?: number
    role?: string
    slug?: string
  }>
  audio_media_id: null | string
  audio_url: null | string
  cover_media_id: null | string
  cover_url: null | string
  created_at: null | string
  duration_seconds: number
  explicit: boolean
  genres: any[]
  id: number | string
  is_public: boolean
  play_count: number
  slug?: string
  title: string
  track_number: null | number
  updated_at: null | string
}
export type TrackArtistRequest = z.infer<typeof TrackArtistRequestSchema>

export interface TrackCreatePayload {
  album_id?: null | number | string
  artist_id: number | string
  artist_ids?: Array<number | string>
  artists?: TrackArtistRequest[]
  audio_media_id?: null | string
  audio_url?: null | string
  cover_media_id?: null | string
  cover_url?: null | string
  credits?: TrackArtistRequest[]
  duration_seconds?: null | number
  explicit?: boolean | null
  genre_ids?: Array<number | string>
  is_public?: boolean
  title: string
  track_number?: null | number
}

export interface TrackUpdatePayload {
  album_id?: null | number | string
  artist_id?: null | number | string
  artists?: TrackArtistRequest[]
  audio_media_id?: null | string
  audio_url?: null | string
  /** Names of nullable fields to set to NULL (backend uses these to distinguish 'clear' from 'absent') */
  clear_fields?: string[]
  cover_media_id?: null | string
  cover_url?: null | string
  duration_seconds?: null | number
  explicit?: boolean | null
  genre_ids?: Array<number | string>
  is_public?: boolean | null
  title?: null | string
  track_number?: null | number
}

export interface TrackUploadPayload extends TrackCreatePayload {
  audioFile: File
}

export function toTrackMutationPayload(
  payload: Partial<Track> & {
    artist_ids?: Array<number | string>
    genre_ids?: Array<number | string>
  },
): TrackCreatePayload {
  if (!payload.title) {
    throw new Error('title is required')
  }

  if (!payload.artist_id) {
    throw new Error('artist_id is required')
  }

  return {
    album_id: payload.album_id ?? null,
    artist_id: payload.artist_id,
    artist_ids: payload.artist_ids ?? [],
    artists: payload.artist_id
      ? [
          {
            artist_id: payload.artist_id,
            position: 0,
            role: 'primary',
          },
        ]
      : [],
    audio_media_id: payload.audio_media_id ?? null,
    audio_url: payload.audio_url ?? null,
    cover_media_id: payload.cover_media_id ?? null,
    cover_url: payload.cover_url ?? null,
    duration_seconds: payload.duration_seconds ?? 0,
    explicit: payload.explicit ?? false,
    genre_ids: payload.genre_ids ?? [],
    title: payload.title,
    track_number: payload.track_number ?? null,
  }
}

export const TrackLookupRequestSchema = z.object({
  track_ids: z.array(z.string().uuid()).nonempty(),
})

export type TrackLookupRequest = z.infer<typeof TrackLookupRequestSchema>

export const TrackLookupResponseSchema = z.object({
  tracks: z.array(TrackSchema).default([]),
  not_found: z.array(z.string().uuid()).default([]),
})

export type TrackLookupResponse = z.infer<typeof TrackLookupResponseSchema>
