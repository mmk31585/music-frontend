import { z } from 'zod'

export const PlaylistTrackItemSchema = z.object({
  added_by: z.string().nullable().optional(),
  added_by_username: z.string().nullable().optional(),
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

export const PlaylistPermissionsSchema = z.object({
  can_edit_details: z.boolean(),
  can_edit_tracks: z.boolean(),
  can_invite_members: z.boolean(),
  can_manage_members: z.boolean(),
  can_view_history: z.boolean(),
})

export const CurrentUserMembershipSchema = z.object({
  role: z.enum(['OWNER', 'EDITOR', 'VIEWER']),
  status: z.string(),
})

export const PlaylistMemberSchema = z.object({
  avatar_url: z.string().default(''),
  joined_at: z.string(),
  role: z.enum(['OWNER', 'EDITOR', 'VIEWER']),
  status: z.string(),
  user_id: z.string(),
  username: z.string(),
})

export const PlaylistInvitationSchema = z.object({
  created_at: z.string(),
  expires_at: z.string(),
  id: z.string(),
  invitee_id: z.string().nullable().optional(),
  invitee_name: z.string().optional(),
  inviter_id: z.string(),
  inviter_name: z.string().optional(),
  playlist_id: z.string(),
  playlist_name: z.string().optional(),
  role: z.enum(['EDITOR', 'VIEWER']),
  status: z.string(),
})

export const PlaylistActivitySchema = z.object({
  action: z.string(),
  actor_id: z.string().nullable().optional(),
  actor_name: z.string(),
  created_at: z.string(),
  id: z.string(),
  metadata: z.string().default('{}'),
  playlist_id: z.string(),
  target_id: z.string().nullable().optional(),
  target_type: z.string().nullable().optional(),
})

export const PlaylistDetailSchema = z.object({
  collaborators: z.array(CollaboratorResponseSchema).optional(),
  cover_url: z.string().nullable().optional(),
  created_at: z.string(),
  current_user: CurrentUserMembershipSchema.nullable().optional(),
  description: z.string().nullable().optional(),
  id: z.string(),
  is_collaborative: z.boolean().optional().default(false),
  is_public: z.boolean(),
  name: z.string(),
  permissions: PlaylistPermissionsSchema.nullable().optional(),
  tracks: z.array(PlaylistTrackItemSchema).optional(),
  updated_at: z.string(),
  user_id: z.string(),
  version: z.number().optional().default(1),
})

export interface AddTrackPayload {
  expected_version?: number
  track_id: string
}

export type CollaboratorResponse = z.infer<typeof CollaboratorResponseSchema>

export interface CreatePlaylistPayload {
  cover_url?: null | string
  description?: null | string
  is_public?: boolean
  name: string
}

export interface InviteMemberPayload {
  role?: 'EDITOR' | 'VIEWER'
  user_id?: string
  username?: string
}

export type PlaylistActivity = z.infer<typeof PlaylistActivitySchema>
export type PlaylistDetail = z.infer<typeof PlaylistDetailSchema>
export type PlaylistInvitation = z.infer<typeof PlaylistInvitationSchema>
export type PlaylistMember = z.infer<typeof PlaylistMemberSchema>
export type PlaylistPermissions = z.infer<typeof PlaylistPermissionsSchema>
