import { z } from 'zod'

import { IdSchema } from '../common'

const AlbumArtistSchema = z.object({
  artist_id: IdSchema.optional().nullable().default(null),
  name: z.string(),
  position: z.number().optional(),
  role: z.string().optional(),
  slug: z.string().optional(),
})

export const AlbumSchema = z.object({
  album_type: z.string().optional().nullable().default(null),
  artist_id: IdSchema.optional().nullable().default(null),
  artist_name: z.string().optional().nullable().default(null),
  artists: z.array(AlbumArtistSchema).optional().nullable().default([]),
  cover_media_id: z.string().optional().nullable().default(null),
  cover_url: z.string().optional().nullable().default(null),
  created_at: z.string().optional().nullable().default(null),
  id: IdSchema,
  release_date: z.string().optional().nullable().default(null),
  slug: z.string().optional(),
  title: z.string(),
  track_count: z.number().default(0),
  updated_at: z.string().optional().nullable().default(null),
})

export type Album = {
  album_type: null | string
  artist_id: null | number | string
  artist_name: null | string
  artists?: Array<{
    artist_id: null | number | string
    name: string
    position?: number
    role?: string
    slug?: string
  }>
  cover_media_id: null | string
  cover_url: null | string
  created_at: null | string
  genre?: null | string
  id: number | string
  release_date: null | string
  slug?: string
  title: string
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
