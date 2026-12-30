import { z } from 'zod'

import { IdSchema } from '../common'

export const ArtistSchema = z.object({
  avatar_media_id: z.string().optional().nullable().default(null),
  banner_media_id: z.string().optional().nullable().default(null),
  bio: z.string().optional().nullable(),
  country: z.string().optional().nullable().default(null),
  created_at: z.string().optional().nullable().default(null),
  id: IdSchema,
  image_url: z.string().optional().nullable(),
  is_verified: z.boolean().nullable().optional().transform((v) => Boolean(v)),
  monthly_listeners: z.number().nullable().optional().transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)),
  name: z.string().nullable().optional().transform((v) => v ?? ''),
  slug: z.string().optional(),
  updated_at: z.string().optional().nullable().default(null),
})

export type Artist = z.infer<typeof ArtistSchema>

export const ArtistAlbumSchema = z.object({
  album_type: z.string().optional().nullable().default(null),
  artist_id: IdSchema.optional().nullable().default(null),
  artist_name: z.string().optional().nullable().default(null),
  artist_role: z.string().optional().nullable().default(null),
  cover_media_id: z.string().optional().nullable().default(null),
  cover_url: z.string().optional().nullable().default(null),
  created_at: z.string().optional().nullable().default(null),
  id: IdSchema,
  release_date: z.string().optional().nullable().default(null),
  slug: z.string().optional(),
  title: z.string().nullable().optional().transform((v) => v ?? ''),
  track_count: z.number().nullable().optional().transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)),
  updated_at: z.string().optional().nullable().default(null),
})

export type ArtistAlbum = z.infer<typeof ArtistAlbumSchema>

export const ArtistTrackSchema = z.object({
  album_id: IdSchema.optional().nullable().default(null),
  artist_id: IdSchema.optional().nullable().default(null),
  artist_name: z.string().optional().nullable().default(null),
  artist_position: z.number().optional().nullable().default(null),
  artist_role: z.string().optional().nullable().default(null),
  audio_media_id: z.string().optional().nullable().default(null),
  audio_url: z.string().optional().nullable().default(null),
  cover_media_id: z.string().optional().nullable().default(null),
  cover_url: z.string().optional().nullable().default(null),
  created_at: z.string().optional().nullable().default(null),
  duration_seconds: z.number().nullable().optional().transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)),
  explicit: z.boolean().nullable().optional().transform((v) => Boolean(v)),
  genres: z.array(z.any()).nullable().optional().transform((v) => v ?? []),
  id: IdSchema,
  is_public: z.boolean().nullable().optional().transform((v) => v ?? true),
  play_count: z.number().nullable().optional().transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)),
  published_at: z.string().optional().nullable().default(null),
  slug: z.string().optional(),
  title: z.string().nullable().optional().transform((v) => v ?? ''),
  track_number: z.number().optional().nullable().default(null),
  updated_at: z.string().optional().nullable().default(null),
})

export type ArtistTrack = z.infer<typeof ArtistTrackSchema>

export const RelatedArtistSchema = ArtistSchema.extend({
  related_at: z.string().optional().nullable().default(null),
  related_score: z.number().optional().default(0),
  related_source: z.string().optional().nullable().default(null),
})

export const ArtistOverviewSchema = z.object({
  albums: z
    .array(ArtistAlbumSchema)
    .nullable()
    .optional()
    .transform((v) => v ?? []),
  appears_on: z
    .array(ArtistTrackSchema)
    .nullable()
    .optional()
    .transform((v) => v ?? []),
  artist: ArtistSchema.nullable().optional().default(null),
  follower_count: z
    .number()
    .nullable()
    .optional()
    .transform((v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0)),
  related_artists: z
    .array(RelatedArtistSchema)
    .nullable()
    .optional()
    .transform((v) => v ?? []),
  singles: z
    .array(ArtistAlbumSchema)
    .nullable()
    .optional()
    .transform((v) => v ?? []),
  top_tracks: z
    .array(ArtistTrackSchema)
    .nullable()
    .optional()
    .transform((v) => v ?? []),
})

export type ArtistOverview = z.infer<typeof ArtistOverviewSchema>

export interface ArtistCreatePayload {
  avatar_media_id?: null | string
  banner_media_id?: null | string
  bio?: null | string
  country?: null | string
  image_url?: null | string
  is_verified?: boolean | null
  monthly_listeners?: null | number
  name: string
}

export interface ArtistUpdatePayload {
  avatar_media_id?: null | string
  banner_media_id?: null | string
  bio?: null | string
  country?: null | string
  image_url?: null | string
  is_verified?: boolean | null
  monthly_listeners?: null | number
  name?: null | string
}

export type RelatedArtist = z.infer<typeof RelatedArtistSchema>
