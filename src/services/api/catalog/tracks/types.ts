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

export const TrackStatusSchema = z.enum(['draft', 'needs_review', 'approved', 'published'])

export type TrackStatus = z.infer<typeof TrackStatusSchema>

export const TrackSchema = z.object({
  album_id: IdSchema.optional().nullable().default(null),
  artist_id: IdSchema.optional().nullable().default(null),
  artist_name: z.string().optional().nullable().default(null),
  artists: z.array(TrackArtistSchema).nullable().optional().transform((v) => v ?? []),
  audio_media_id: z.string().optional().nullable().default(null),
  audio_url: z.string().optional().nullable().default(null),
  cover_media_id: z.string().optional().nullable().default(null),
  cover_url: z.string().optional().nullable().default(null),
  created_at: z.string().optional().nullable().default(null),
  duration_seconds: z.number().nullable().optional().transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)),
  explicit: z.boolean().nullable().optional().transform((v) => Boolean(v)),
  genres: z.array(GenreSchema).nullable().optional().catch([]).transform((v) => v ?? []),
  id: IdSchema,
  is_public: z.boolean().nullable().optional().transform((v) => v ?? true),
  play_count: z.number().nullable().optional().transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)),
  published_at: z.string().optional().nullable().default(null),
  slug: z.string().optional(),
  status: TrackStatusSchema.optional().catch(undefined),
  title: z.string().nullable().optional().transform((v) => v ?? ''),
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
  published_at?: null | string
  slug?: string
  status?: TrackStatus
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
  status?: null | TrackStatus
  title: string
  track_number?: null | number
}

export interface TrackUpdatePayload {
  album_id?: null | number | string
  artist_id?: null | number | string
  artists?: TrackArtistRequest[]
  audio_media_id?: null | string
  audio_url?: null | string
  /** @deprecated Use `cleared_fields` */
  clear_fields?: string[]
  /** Names of nullable DB columns to set to NULL (backend UpdateRequest.ClearedFields) */
  cleared_fields?: string[]
  cover_media_id?: null | string
  cover_url?: null | string
  duration_seconds?: null | number
  explicit?: boolean | null
  genre_ids?: Array<number | string>
  is_public?: boolean | null
  status?: null | TrackStatus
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
    ...(payload.status ? { status: payload.status } : {}),
    title: payload.title,
    track_number: payload.track_number ?? null,
  }
}

export const TrackLookupCardSchema = z.object({
  album_id: z.string().nullable().optional().default(null),
  album_title: z.string().nullable().optional().default(null),
  artist_id: z.string().nullable().optional().default(null),
  artist_name: z.string().nullable().optional().default(null),
  audio_url: z.string().nullable().optional().default(null),
  cover_large: z.string().nullable().optional().default(null),
  cover_medium: z.string().nullable().optional().default(null),
  cover_small: z.string().nullable().optional().default(null),
  cover_url: z.string().nullable().optional().default(null),
  duration_ms: z.number().nullable().optional().default(null),
  duration_seconds: z.number().nullable().optional().default(null),
  explicit: z.boolean().optional().default(false),
  id: IdSchema,
  play_count: z.number().optional().default(0),
  playable: z.boolean().optional().default(false),
  published_at: z.string().nullable().optional().default(null),
  title: z.string().catch(''),
})

export const TrackLookupRequestSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(50),
})

export type TrackLookupRequest = z.infer<typeof TrackLookupRequestSchema>

export const TrackLookupResultSchema = z.object({
  card: TrackLookupCardSchema.nullable().optional().default(null),
  id: z.string(),
  reason: z.string().optional().nullable().default(null),
  status: z.enum(['ok', 'unavailable', 'not_found']),
})

export type TrackLookupResult = z.infer<typeof TrackLookupResultSchema>

export const TrackLookupResponseSchema = z.object({
  results: z
    .array(TrackLookupResultSchema)
    .nullable()
    .optional()
    .transform((val) => val ?? []),
})

export type TrackLookupResponse = z.infer<typeof TrackLookupResponseSchema>
