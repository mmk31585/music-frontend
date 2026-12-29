import { z } from 'zod'

import { IdSchema } from '@/services/api/catalog/common'
import { GenreSchema } from '@/services/api/catalog/genres'

export const TrackCardResponseSchema = z.object({
  album_id: z.string().nullable().optional().default(null),
  album_title: z.string().nullable().optional().default(null),
  artist_id: z.string().nullable().optional().default(null),
  artist_name: z.string().nullable().optional().default(null),
  audio_url: z.string().nullable().optional().default(null),
  cover_large: z.string().nullable().optional().default(null),
  cover_medium: z.string().nullable().optional().default(null),
  cover_small: z.string().nullable().optional().default(null),
  cover_url: z.string().nullable().optional().default(null),
  coverUrl: z.string().nullable().optional().default(null),
  duration_ms: z.number().nullable().optional().default(null),
  duration_seconds: z.number().nullable().optional().default(null),
  explicit: z.boolean().optional().default(false),
  genres: z.array(GenreSchema).optional().default([]),
  id: IdSchema.optional(),
  image_url: z.string().nullable().optional().default(null),
  imageUrl: z.string().nullable().optional().default(null),
  last_played_at: z.string().nullable().optional().default(null),
  play_count: z.number().optional().default(0),
  playable: z.boolean().optional(),
  published_at: z.string().nullable().optional().default(null),
  thumbnail: z.string().nullable().optional().default(null),
  title: z.string().catch(''),
  track_cover_url: z.string().nullable().optional().default(null),
  track_id: IdSchema.optional(),
})

export interface HomeSectionItem {
  [key: string]: unknown
  album_id?: null | number | string
  album_title?: null | string
  artist_id?: null | number | string
  artist_name?: null | string
  audio_url?: null | string
  cover_large?: null | string
  cover_medium?: null | string
  cover_small?: null | string
  cover_url?: null | string
  coverUrl?: null | string
  duration_ms?: null | number
  duration_seconds?: number
  explicit?: boolean
  featured_title?: null | string
  genres?: Array<z.infer<typeof GenreSchema>>
  id: number | string
  image_url?: null | string
  imageUrl?: null | string
  is_public?: boolean
  last_played_at?: null | string
  play_count?: number
  playable?: boolean
  published_at?: null | string
  reason?: null | string
  reason_code?: null | string
  reasonCode?: null | string
  source_section?: string
  thumbnail?: null | string
  title: string
  title_fa?: null | string
  titleFa?: null | string
  track_cover_url?: null | string
}

export type TrackCardResponse = z.infer<typeof TrackCardResponseSchema>

export const HomeSectionItemSchema = z.object({
  album_id: IdSchema.optional().nullable().default(null),
  album_title: z.string().optional().nullable().default(null),
  artist_id: IdSchema.optional().nullable().default(null),
  artist_name: z.string().optional().nullable().default(null),
  audio_url: z.string().optional().nullable().default(null),
  cover_large: z.string().optional().nullable().default(null),
  cover_medium: z.string().optional().nullable().default(null),
  cover_small: z.string().optional().nullable().default(null),
  cover_url: z.string().optional().nullable().default(null),
  duration_ms: z.number().optional().nullable().default(null),
  duration_seconds: z.number().optional().default(0),
  explicit: z.boolean().optional().default(false),
  featured_title: z.string().optional().nullable().default(null),
  genres: z.array(GenreSchema).optional().default([]),
  id: IdSchema,
  is_public: z.boolean().optional().default(true),
  last_played_at: z.string().optional().nullable().default(null),
  play_count: z.number().optional().default(0),
  playable: z.boolean().optional(),
  published_at: z.string().optional().nullable().default(null),
  source_section: z.string().optional(),
  title: z.string(),
})

export interface NormalizeTrackCardOptions {
  /** Treat omitted playable flag as playable (used for list endpoints like popular/new-releases). */
  assumePlayable?: boolean
  featuredTitle?: null | string
  sourceSection?: string
}

/**
 * Normalize backend TrackCardResponse / LibraryTrackItem / TrackItem shapes
 * into the unified HomeSectionItem model used across home sections and TrackCard.
 */
export function normalizeTrackCard(
  raw: Partial<TrackCardResponse> & {
    coverUrl?: null | string
    id?: number | string
    image_url?: null | string
    imageUrl?: null | string
    reason?: null | string
    reason_code?: null | string
    reasonCode?: null | string
    thumbnail?: null | string
    title_fa?: null | string
    titleFa?: null | string
    track_cover_url?: null | string
    track_id?: number | string
  },
  options: NormalizeTrackCardOptions = {},
): HomeSectionItem {
  const { assumePlayable = true, featuredTitle = null, sourceSection } = options
  const id = raw.id ?? raw.track_id ?? ''
  const coverUrl =
    raw.cover_medium ||
    raw.cover_large ||
    raw.cover_small ||
    raw.cover_url ||
    raw.coverUrl ||
    raw.track_cover_url ||
    raw.thumbnail ||
    raw.image_url ||
    raw.imageUrl ||
    null
  const durationSeconds =
    raw.duration_ms != null
      ? Math.max(0, Math.round(raw.duration_ms / 1000))
      : raw.duration_seconds != null
        ? Math.max(0, Math.round(raw.duration_seconds))
        : 0

  return {
    album_id: raw.album_id ?? null,
    album_title: raw.album_title ?? null,
    artist_id: raw.artist_id ?? null,
    artist_name: raw.artist_name ?? null,
    audio_url: raw.audio_url ?? null,
    cover_large: raw.cover_large ?? null,
    cover_medium: raw.cover_medium ?? null,
    cover_small: raw.cover_small ?? null,
    cover_url: coverUrl,
    duration_ms: raw.duration_ms ?? null,
    duration_seconds: durationSeconds,
    explicit: raw.explicit ?? false,
    featured_title: featuredTitle,
    genres: raw.genres ?? [],
    id: String(id),
    is_public: true,
    last_played_at: raw.last_played_at ?? null,
    play_count: raw.play_count ?? 0,
    playable: assumePlayable ? true : (raw.playable ?? false),
    published_at: raw.published_at ?? null,
    reason: raw.reason ?? null,
    reason_code: raw.reason_code ?? null,
    reasonCode: raw.reasonCode ?? null,
    source_section: sourceSection,
    title: raw.title ?? '',
    title_fa: raw.title_fa ?? null,
    titleFa: raw.titleFa ?? null,
  }
}

export const HomeSectionKindSchema = z.enum([
  'starter_picks',
  'new_releases',
  'popular',
  'featured',
  'recently_played',
  'personalized',
])

export type HomeSectionKind = z.infer<typeof HomeSectionKindSchema>

export const HomeSectionSchema = z.object({
  cursor: z.string().optional().nullable(),
  has_more: z.boolean().default(false),
  id: z.string(),
  items: z.array(HomeSectionItemSchema).default([]),
  kind: HomeSectionKindSchema,
  title: z.string(),
  total: z.number().default(0),
})

export type HomeSection = z.infer<typeof HomeSectionSchema>

// ── Actual backend endpoint schemas ──────────────────────────────────────────

/** GET /tracks/new-releases → { items, has_more, next_cursor? } */
export const NewReleasesResponseSchema = z.preprocess(
  (value) => (value && typeof value === 'object' ? value : {}),
  z.object({
    has_more: z.boolean().optional().default(false),
    items: z
      .array(TrackCardResponseSchema)
      .nullable()
      .optional()
      .transform((val) => val ?? []),
    next_cursor: z.string().nullable().optional().default(null),
  }),
)

export type NewReleasesResponse = z.infer<typeof NewReleasesResponseSchema>

/** GET /tracks/popular → TrackCardResponse[] (or null marshaled as {} when empty) */
export const PopularResponseSchema = z.preprocess((value) => {
  if (Array.isArray(value)) return value
  if (value && typeof value === 'object' && Array.isArray((value as { items?: unknown }).items)) {
    return (value as { items: unknown[] }).items
  }
  return []
}, z.array(TrackCardResponseSchema))

export type PopularResponse = z.infer<typeof PopularResponseSchema>

/** GET /tracks/featured → { items: FeaturedTrackResponse[], has_more, next_cursor?, kind? } */
export const FeaturedTrackEntrySchema = z.object({
  card: TrackCardResponseSchema.nullable().optional(),
  end_at: z.string().nullable().optional().default(null),
  featured_id: z.string().optional().default(''),
  priority: z.number().optional().default(0),
  start_at: z.string().nullable().optional().default(null),
  title: z.string().nullable().optional().default(null),
})

export type FeaturedTrackEntry = z.infer<typeof FeaturedTrackEntrySchema>

export const FeaturedListResponseSchema = z.preprocess(
  (value) => (value && typeof value === 'object' ? value : {}),
  z.object({
    has_more: z.boolean().optional().default(false),
    items: z
      .array(FeaturedTrackEntrySchema)
      .nullable()
      .optional()
      .transform((val) => val ?? []),
    kind: z.string().nullable().optional().default('featured'),
    next_cursor: z.string().nullable().optional().default(null),
  }),
)

export type FeaturedListResponse = z.infer<typeof FeaturedListResponseSchema>

/** GET /home/recently-played → { items: TrackCardResponse[], has_more? } | TrackCardResponse[] */
export const RecentlyPlayedResponseSchema = z.preprocess(
  (value) => {
    if (Array.isArray(value)) {
      return { has_more: false, items: value }
    }
    if (value && typeof value === 'object') {
      const obj = value as { has_more?: unknown; items?: unknown; next_cursor?: unknown }
      return {
        has_more: Boolean(obj.has_more),
        items: Array.isArray(obj.items) ? obj.items : [],
        next_cursor: typeof obj.next_cursor === 'string' ? obj.next_cursor : null,
      }
    }
    return { has_more: false, items: [], next_cursor: null }
  },
  z.object({
    has_more: z.boolean().optional().default(false),
    items: z.array(TrackCardResponseSchema).default([]),
    next_cursor: z.string().nullable().optional().default(null),
  }),
)

export type RecentlyPlayedResponse = z.infer<typeof RecentlyPlayedResponseSchema>

// ── POST /tracks/lookup ──────────────────────────────────────────────────────

export const TrackLookupRequestSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(50),
})

export type TrackLookupRequest = z.infer<typeof TrackLookupRequestSchema>

export const TrackLookupResultSchema = z.object({
  card: TrackCardResponseSchema.nullable().optional().default(null),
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
