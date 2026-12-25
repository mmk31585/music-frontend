import { z } from 'zod'

import { AlbumSchema } from '@/services/api/catalog/albums/types'
import { ArtistSchema } from '@/services/api/catalog/artists/types'
import { IdSchema } from '@/services/api/catalog/common'

export const BrowseGenreSchema = z.object({
  album_count: z.number().optional().default(0),
  artist_count: z.number().optional().default(0),
  color: z.string().optional().nullable().default(null),
  cover_url: z.string().optional().nullable().default(null),
  created_at: z.string().optional().nullable().default(null),
  id: IdSchema.optional(),
  name: z.string(),
  slug: z.string(),
  track_count: z.number().optional().default(0),
})

export type BrowseGenre = z.infer<typeof BrowseGenreSchema>

export const BrowseYearItemSchema = z.object({
  album_count: z.number().optional().default(0),
  count: z.number().optional().default(0),
  track_count: z.number().optional().default(0),
  year: z.coerce.number().int(),
})

export type BrowseYearItem = z.infer<typeof BrowseYearItemSchema>

export const BrowseDecadeItemSchema = z.object({
  album_count: z.number().optional().default(0),
  count: z.number().optional().default(0),
  decade: z.coerce.number().int(),
  label: z.string().optional().nullable().default(null),
  track_count: z.number().optional().default(0),
  years: z
    .array(
      z.preprocess(
        (v) =>
          typeof v === 'number' || typeof v === 'string'
            ? { album_count: 0, count: 0, track_count: 0, year: Number(v) }
            : v,
        BrowseYearItemSchema,
      ),
    )
    .optional()
    .default([]),
})

export type BrowseDecadeItem = z.infer<typeof BrowseDecadeItemSchema>

function normalizeYearsPayload(raw: unknown): {
  decades: BrowseDecadeItem[]
  years: BrowseYearItem[]
} {
  const decades: BrowseDecadeItem[] = []
  const years: BrowseYearItem[] = []

  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'number' || typeof item === 'string') {
        const num = Number(item)
        if (Number.isFinite(num) && num > 0) {
          years.push({ album_count: 0, count: 0, track_count: 0, year: num })
        }
      } else if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>
        if ('decade' in obj) {
          const parsed = BrowseDecadeItemSchema.safeParse(obj)
          if (parsed.success) decades.push(parsed.data)
        } else if ('year' in obj) {
          const parsed = BrowseYearItemSchema.safeParse(obj)
          if (parsed.success) years.push(parsed.data)
        }
      }
    }
  } else if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    if (Array.isArray(obj.decades)) {
      for (const d of obj.decades) {
        const parsed = BrowseDecadeItemSchema.safeParse(d)
        if (parsed.success) decades.push(parsed.data)
      }
    }
    if (Array.isArray(obj.years)) {
      for (const y of obj.years) {
        if (typeof y === 'number' || typeof y === 'string') {
          const num = Number(y)
          if (Number.isFinite(num) && num > 0) {
            years.push({ album_count: 0, count: 0, track_count: 0, year: num })
          }
        } else {
          const parsed = BrowseYearItemSchema.safeParse(y)
          if (parsed.success) years.push(parsed.data)
        }
      }
    }
  }

  // Derive decades from years if backend only returned flat years
  if (decades.length === 0 && years.length > 0) {
    const map = new Map<number, BrowseDecadeItem>()
    for (const y of years) {
      const decade = Math.floor(y.year / 10) * 10
      const existing = map.get(decade)
      if (existing) {
        existing.album_count += y.album_count
        existing.count += y.count || y.album_count || y.track_count
        existing.track_count += y.track_count
        existing.years.push(y)
      } else {
        map.set(decade, {
          album_count: y.album_count,
          count: y.count || y.album_count || y.track_count,
          decade,
          label: null,
          track_count: y.track_count,
          years: [y],
        })
      }
    }
    decades.push(...Array.from(map.values()).sort((a, b) => b.decade - a.decade))
  }

  // Derive flat years from decades if backend only returned nested years
  if (years.length === 0 && decades.length > 0) {
    for (const d of decades) {
      for (const y of d.years) {
        years.push(y)
      }
    }
    years.sort((a, b) => b.year - a.year)
  }

  return { decades, years }
}

export const BrowseYearsResponseSchema = z.preprocess(
  (value) => normalizeYearsPayload(value),
  z.object({
    decades: z.array(BrowseDecadeItemSchema).default([]),
    years: z.array(BrowseYearItemSchema).default([]),
  }),
)

export type BrowseYearsResponse = z.infer<typeof BrowseYearsResponseSchema>

export const BrowseAlbumSchema = AlbumSchema.extend({
  play_count: z.number().optional().default(0),
  year: z.number().optional().nullable().default(null),
})

export type BrowseAlbum = z.infer<typeof BrowseAlbumSchema>

export const BrowseArtistSchema = ArtistSchema.extend({
  album_count: z.number().optional().default(0),
  genre: z.string().optional().nullable().default(null),
  track_count: z.number().optional().default(0),
})

export type BrowseArtist = z.infer<typeof BrowseArtistSchema>

export type BrowseAlbumSort = 'newest' | 'oldest' | 'popular' | 'title'

export interface BrowseAlbumsParams {
  decade?: number | string
  genre?: string
  limit?: number
  offset?: number
  page?: number
  sort?: BrowseAlbumSort
  year?: number | string
}

export interface BrowseArtistsParams {
  genre?: string
  limit?: number
  offset?: number
  page?: number
  sort?: 'name' | 'popular'
}

export interface BrowseListResult<T> {
  has_more: boolean
  items: T[]
  limit: number
  offset: number
  total: number
}

export const BrowseOverviewSchema = z.object({
  albums: z
    .array(BrowseAlbumSchema)
    .nullable()
    .optional()
    .transform((v) => v ?? []),
  artists: z
    .array(BrowseArtistSchema)
    .nullable()
    .optional()
    .transform((v) => v ?? []),
  decades: z
    .array(BrowseDecadeItemSchema)
    .nullable()
    .optional()
    .transform((v) => v ?? []),
  genres: z
    .array(BrowseGenreSchema)
    .nullable()
    .optional()
    .transform((v) => v ?? []),
  years: z
    .array(BrowseYearItemSchema)
    .nullable()
    .optional()
    .transform((v) => v ?? []),
})

export type BrowseOverview = z.infer<typeof BrowseOverviewSchema>
