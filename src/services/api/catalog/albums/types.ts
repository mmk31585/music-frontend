import { z } from 'zod'

import { IdSchema } from '../common'

export const AlbumArtistSchema = z.object({
  artist_id: IdSchema.optional().nullable().default(null),
  name: z.string().nullable().optional().transform((v) => v ?? ''),
  position: z.number().optional(),
  role: z.string().optional(),
  slug: z.string().optional(),
})

export type AlbumArtist = z.infer<typeof AlbumArtistSchema>

export const AlbumTrackSchema = z.object({
  album_id: IdSchema.optional().nullable().default(null),
  album_title: z.string().optional().nullable().default(null),
  artist_id: IdSchema.optional().nullable().default(null),
  artist_name: z.string().optional().nullable().default(null),
  audio_url: z.string().optional().nullable().default(null),
  cover_url: z.string().optional().nullable().default(null),
  created_at: z.string().optional().nullable().default(null),
  disc_number: z.number().optional().nullable().default(null),
  duration_seconds: z.number().nullable().optional().transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)),
  explicit: z.boolean().nullable().optional().transform((v) => Boolean(v)),
  genres: z.array(z.any()).nullable().optional().transform((v) => v ?? []),
  hls_url: z.string().optional().nullable().default(null),
  id: IdSchema,
  is_public: z.boolean().nullable().optional().transform((v) => v ?? true),
  play_count: z.number().nullable().optional().transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)),
  published_at: z.string().optional().nullable().default(null),
  slug: z.string().optional(),
  title: z.string().nullable().optional().transform((v) => v ?? ''),
  track_number: z.number().optional().nullable().default(null),
  updated_at: z.string().optional().nullable().default(null),
})

export type AlbumTrack = z.infer<typeof AlbumTrackSchema>

export const AlbumSchema = z.object({
  album_type: z.string().optional().nullable().default(null),
  artist_id: IdSchema.optional().nullable().default(null),
  artist_name: z.string().optional().nullable().default(null),
  artists: z.array(AlbumArtistSchema).optional().nullable().default([]),
  cover_media_id: z.string().optional().nullable().default(null),
  cover_url: z.string().optional().nullable().default(null),
  created_at: z.string().optional().nullable().default(null),
  description: z.string().optional().nullable().default(null),
  genre: z.string().optional().nullable().default(null),
  id: IdSchema,
  label: z.string().optional().nullable().default(null),
  release_date: z.string().optional().nullable().default(null),
  release_type: z.string().optional().nullable().default(null),
  slug: z.string().optional(),
  title: z.string().nullable().optional().transform((v) => v ?? ''),
  total_duration_seconds: z.number().optional().nullable().default(null),
  track_count: z.number().nullable().optional().transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)),
  updated_at: z.string().optional().nullable().default(null),
})

export type Album = {
  album_type: null | string
  artist_id: null | number | string
  artist_name: null | string
  artists?: AlbumArtist[]
  cover_media_id: null | string
  cover_url: null | string
  created_at: null | string
  description?: null | string
  genre?: null | string
  id: number | string
  label?: null | string
  release_date: null | string
  release_type?: null | string
  slug?: string
  title: string
  total_duration_seconds?: null | number
  track_count: number
  updated_at: null | string
}

export interface AlbumArtistRequest {
  artist_id: number | string
  position?: number
  role?: string
}

export interface AlbumCreatePayload {
  album_type?: null | string
  artist_id?: number | string
  artists?: AlbumArtistRequest[]
  cover_media_id?: null | string
  cover_url?: null | string
  release_date?: null | string
  title: string
}

export interface AlbumUpdatePayload {
  album_type?: null | string
  artist_id?: null | number | string
  artists?: AlbumArtistRequest[]
  cover_media_id?: null | string
  cover_url?: null | string
  release_date?: null | string
  title?: null | string
}
