import { z } from 'zod'

export const PlaylistTrackItemSchema = z.object({
  album_title: z.string().nullable().optional(),
  artist_name: z.string().nullable().optional(),
  audio_url: z.string().nullable().optional(),
  cover_url: z.string().nullable().optional(),
  duration_seconds: z.number().nullable().optional(),
  playlist_track_id: z.string(),
  position: z.number(),
  title: z.string(),
  track_id: z.string(),
})

export type PlaylistTrackItem = z.infer<typeof PlaylistTrackItemSchema>

export const PlaylistListItemSchema = z.object({
  cover_url: z.string().nullable().optional(),
  created_at: z.string(),
  description: z.string().nullable().optional(),
  id: z.string(),
  is_collaborative: z.boolean().optional().default(false),
  is_public: z.boolean(),
  name: z.string(),
  track_count: z.number(),
  updated_at: z.string(),
  user_id: z.string(),
})

export type PlaylistListItem = z.infer<typeof PlaylistListItemSchema>

export const CollaboratorResponseSchema = z.object({
  added_at: z.string(),
  is_creator: z.boolean(),
  user_id: z.string(),
})

export const PlaylistDetailSchema = z.object({
  collaborators: z.array(CollaboratorResponseSchema).optional(),
  cover_url: z.string().nullable().optional(),
  created_at: z.string(),
  description: z.string().nullable().optional(),
  id: z.string(),
  is_collaborative: z.boolean().optional().default(false),
  is_public: z.boolean(),
  name: z.string(),
  tracks: z.array(PlaylistTrackItemSchema).optional(),
  updated_at: z.string(),
  user_id: z.string(),
})

export interface AddTrackPayload {
  track_id: string
}

export type CollaboratorResponse = z.infer<typeof CollaboratorResponseSchema>

export interface CreatePlaylistPayload {
  cover_url?: null | string
  description?: null | string
  is_public?: boolean
  name: string
}

export type PlaylistDetail = z.infer<typeof PlaylistDetailSchema>
