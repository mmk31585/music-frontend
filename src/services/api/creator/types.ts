import { z } from 'zod'

export const CreatorStatsSchema = z.object({
  estimated_revenue: z.number().default(0),
  last_calculated: z.string().optional().nullable().default(null),
  total_albums: z.number().default(0),
  total_followers: z.number().default(0),
  total_playlists: z.number().default(0),
  total_plays: z.number().default(0),
  total_tracks: z.number().default(0),
  unique_listeners: z.number().default(0),
  user_id: z.string().catch(''),
})

export const CreatorDailyStatSchema = z.object({
  date: z.string().catch(''),
  follows: z.number().default(0),
  id: z.string().catch(''),
  likes: z.number().default(0),
  listeners: z.number().default(0),
  plays: z.number().default(0),
  revenue_cents: z.number().default(0),
  shares: z.number().default(0),
  user_id: z.string().catch(''),
})

export const TrackStatsSchema = z.object({
  created_at: z.string().optional().nullable().default(null),
  duration: z.number().default(0),
  title: z.string().catch(''),
  total_likes: z.number().default(0),
  total_plays: z.number().default(0),
  track_id: z.string().catch(''),
})

export const OverviewResponseSchema = z.object({
  data: CreatorStatsSchema.nullable().optional(),
  error: z.string().nullable().optional(),
  success: z.boolean(),
})

export const DailyStatsResponseSchema = z.object({
  data: z.array(CreatorDailyStatSchema).optional(),
  error: z.string().nullable().optional(),
  success: z.boolean(),
})

export const TrackStatsResponseSchema = z.object({
  data: z.array(TrackStatsSchema).optional(),
  error: z.string().nullable().optional(),
  success: z.boolean(),
})

// --- Zod schemas for remaining creator data types ---

export const EarningsBreakdownSchema = z.object({
  last_payout: z.number(),
  last_payout_date: z.string().optional(),
  pending_payout: z.number(),
  stream_revenue: z.number(),
  subscription_revenue: z.number(),
  tip_revenue: z.number(),
  total_revenue: z.number(),
})

export const PayoutSchema = z.object({
  amount: z.number(),
  created_at: z.string(),
  id: z.string(),
  method: z.string(),
  paid_at: z.string().optional(),
  status: z.string(),
  user_id: z.string(),
})

export const PayoutMethodSchema = z.object({
  details: z.string(),
  id: z.string(),
  is_active: z.boolean(),
  type: z.string(),
  user_id: z.string(),
})

export const TopListenerSchema = z.object({
  avatar_url: z.string().optional(),
  play_count: z.number(),
  user_id: z.string(),
  username: z.string(),
})

export const GeographicStatSchema = z.object({
  city: z.string(),
  country: z.string(),
  listeners: z.number(),
  plays: z.number(),
})

export const AudienceOverviewSchema = z.object({
  new_listeners_7d: z.number(),
  repeat_rate: z.number(),
  total_listeners: z.number(),
})

export const AudienceDataSchema = z.object({
  geographics: z.array(GeographicStatSchema),
  overview: AudienceOverviewSchema,
  top_listeners: z.array(TopListenerSchema),
})

export const AlbumStatsSchema = z.object({
  cover_url: z.string().optional(),
  id: z.string(),
  release_year: z.number(),
  title: z.string(),
  total_plays: z.number(),
  track_count: z.number(),
})

export const CreatorPlaylistItemSchema = z.object({
  cover_url: z.string().optional(),
  id: z.string(),
  is_public: z.boolean(),
  name: z.string(),
  track_count: z.number(),
})

export const CreatorContentDataSchema = z.object({
  albums: z.array(AlbumStatsSchema),
  playlists: z.array(CreatorPlaylistItemSchema),
  tracks: z.array(TrackStatsSchema),
})

// --- TypeScript interfaces (inferred from Zod schemas where possible) ---

export type AlbumStats = z.infer<typeof AlbumStatsSchema>
export interface AlbumUpdateRequest {
  album_type?: string
  description?: string
  genre_ids?: string[]
  persian_title?: string
  release_date?: string
  title?: string
}
export type AudienceData = z.infer<typeof AudienceDataSchema>
export type AudienceOverview = z.infer<typeof AudienceOverviewSchema>
export type CreatorContentData = z.infer<typeof CreatorContentDataSchema>
export type CreatorDailyStat = z.infer<typeof CreatorDailyStatSchema>
export type CreatorPlaylistItem = z.infer<typeof CreatorPlaylistItemSchema>
export type CreatorStats = z.infer<typeof CreatorStatsSchema>
export type DailyStatsResponse = z.infer<typeof DailyStatsResponseSchema>
export type EarningsBreakdown = z.infer<typeof EarningsBreakdownSchema>

export type GeographicStat = z.infer<typeof GeographicStatSchema>

export type OverviewResponse = z.infer<typeof OverviewResponseSchema>

export type Payout = z.infer<typeof PayoutSchema>
export type PayoutMethod = z.infer<typeof PayoutMethodSchema>
export type TopListener = z.infer<typeof TopListenerSchema>
export type TrackStats = z.infer<typeof TrackStatsSchema>
export type TrackStatsResponse = z.infer<typeof TrackStatsResponseSchema>
export interface TrackUpdateRequest {
  explicit?: boolean
  genre_ids?: string[]
  lyrics?: string
  persian_title?: string
  title?: string
  track_number?: number
}
