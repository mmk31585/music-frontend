import { z } from 'zod'

const IdSchema = z.union([z.string(), z.number()])

// ── Track summary (embedded in VideoItem) ──────────────────────────────

export const TrackSummarySchema = z.object({
  artist_name: z.string().nullable().optional(),
  cover_url: z.string().nullable().optional(),
  duration_seconds: z.number().nullable().optional(),
  id: IdSchema,
  title: z.string(),
})

export type TrackSummary = z.infer<typeof TrackSummarySchema>

// ── Video uploader ────────────────────────────────────────────────────

export const UploaderSchema = z.object({
  avatar_url: z.string().nullable().optional(),
  id: IdSchema,
  username: z.string(),
})

// ── Video item (from explore endpoint) ─────────────────────────────────

export const VideoItemSchema = z.object({
  aspect_ratio: z.string(),
  created_at: z.string(),
  description: z.string(),
  duration_ms: z.number(),
  final_video_path: z.string().nullable().optional(),
  final_video_url: z.string().nullable().optional(),
  id: IdSchema,
  is_approved: z.boolean().optional(),
  is_liked: z.boolean().optional().default(false),
  /** Backend may send is_public / is_approved booleans */
  is_public: z.boolean().optional(),
  like_count: z.number(),
  status: z.enum(['processing', 'ready', 'failed']).optional(),
  /** Backend may send thumbnail_path / final_video_path instead of _url */
  thumbnail_path: z.string().nullable().optional(),
  thumbnail_url: z.string().nullable().optional(),
  title: z.string(),
  track: TrackSummarySchema.optional(),
  /** Track cover art URL — used as fallback poster when video has no thumbnail */
  track_cover_url: z.string().nullable().optional(),
  track_end_ms: z.number().optional(),
  track_id: z.string().optional(),
  track_start_ms: z.number().optional(),
  type: z.enum(['official_mv', 'user_edit']),
  updated_at: z.string().optional(),
  uploader: UploaderSchema.optional(),
  /** Backend may send uploader_id (string) instead of uploader object */
  uploader_id: z.union([z.string(), z.number()]).optional(),
  view_count: z.number(),
})

export type VideoItem = z.infer<typeof VideoItemSchema>

// ── Explore response ───────────────────────────────────────────────────

export const ExploreResponseSchema = z.object({
  count: z.number(),
  items: z.array(VideoItemSchema),
  limit: z.number(),
  offset: z.number(),
})

export type ExploreResponse = z.infer<typeof ExploreResponseSchema>

// ── Music status response ──────────────────────────────────────────────

export const MusicStatusResponseSchema = z.object({
  current_track_id: z.string().nullable().optional(),
  playing: z.boolean(),
  updated_at: z.string().nullable().optional(),
})

export type MusicStatusResponse = z.infer<typeof MusicStatusResponseSchema>

// ── Upload edit payload ────────────────────────────────────────────────

export const CreateEditPayloadSchema = z.object({
  aspect_ratio: z.string().optional(),
  description: z.string().optional(),
  duration_ms: z.number().optional(),
  file_size_bytes: z.number().optional(),
  raw_video_url: z.string(),
  title: z.string().optional(),
  track_end_ms: z.number().optional(),
  track_id: IdSchema,
  track_start_ms: z.number().optional(),
})

export type CreateEditPayload = z.infer<typeof CreateEditPayloadSchema>

// ── Upload edit response ───────────────────────────────────────────────

export const UploadEditResponseSchema = z.object({
  id: IdSchema.optional(),
  job_id: z.string().optional(),
  video_id: IdSchema.optional(),
})

export type UploadEditResponse = z.infer<typeof UploadEditResponseSchema>

// ── Video job status response ──────────────────────────────────────────

export const VideoJobStatusSchema = z.object({
  error: z.string().optional(),
  id: z.string(),
  status: z.enum(['pending', 'processing', 'completed', 'failed', 'timeout']),
  video_id: z.string().optional(),
})

export type VideoJobStatus = z.infer<typeof VideoJobStatusSchema>

// ── Like visibility toggle ─────────────────────────────────────────────

export const LikeVisibilityPayloadSchema = z.object({
  visibility: z.enum(['public', 'private']),
})

export type LikeVisibilityPayload = z.infer<typeof LikeVisibilityPayloadSchema>

// ── Liked track item (from public endpoint) ────────────────────────────

export const LikedTrackItemSchema = z.object({
  artist_name: z.string().nullable().optional(),
  cover_url: z.string().nullable().optional(),
  duration_seconds: z.number().nullable().optional(),
  id: IdSchema,
  is_public: z.boolean().optional(),
  liked_at: z.string(),
  track_id: IdSchema,
  track_title: z.string(),
})

export type LikedTrackItem = z.infer<typeof LikedTrackItemSchema>
