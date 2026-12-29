import { z } from 'zod'

export const UserFollowSchema = z
  .object({
    avatar_url: z.string().nullable().optional(),
    created_at: z.string().nullable().optional().default(''),
    display_name: z.string().nullable().optional(),
    followed_id: z.union([z.string(), z.number()]).nullable().optional().transform((v) => (v == null ? '' : String(v))),
    followed_name: z.string().nullable().optional(),
    follower_id: z.union([z.string(), z.number()]).nullable().optional().transform((v) => (v == null ? '' : String(v))),
    follower_name: z.string().nullable().optional(),
    username: z.string().nullable().optional(),
  })
  .passthrough()

export const ActivityFeedItemSchema = z
  .object({
    created_at: z.string().nullable().optional().default(''),
    id: z.union([z.string(), z.number()]).transform(String),
    metadata: z.record(z.string(), z.unknown()).nullable().optional(),
    target_id: z.union([z.string(), z.number()]).nullable().optional().transform((v) => (v == null ? '' : String(v))),
    target_image_url: z.string().nullable().optional(),
    target_name: z.string().nullable().optional(),
    target_type: z.string().nullable().optional().default(''),
    type: z.string().nullable().optional().default(''),
    user_avatar_url: z.string().nullable().optional(),
    user_display_name: z.string().nullable().optional().transform((v) => v ?? ''),
    user_id: z.union([z.string(), z.number()]).nullable().optional().transform((v) => (v == null ? '' : String(v))),
  })
  .passthrough()

export const FollowersResponseSchema = z
  .object({
    items: z.array(UserFollowSchema).nullable().optional().catch([]).transform((v) => v ?? []),
    limit: z.number().nullable().optional().transform((v) => (typeof v === 'number' ? v : 20)),
    offset: z.number().nullable().optional().transform((v) => (typeof v === 'number' ? v : 0)),
    total_count: z.number().nullable().optional().transform((v) => (typeof v === 'number' ? v : 0)),
  })
  .passthrough()

export const ActivityFeedResponseSchema = z
  .object({
    items: z.array(ActivityFeedItemSchema).nullable().optional().catch([]).transform((v) => v ?? []),
    pagination: z
      .object({
        count: z.number().optional().default(0),
        has_more: z.boolean().optional().default(false),
        limit: z.number().optional().default(20),
        offset: z.number().optional().default(0),
      })
      .optional()
      .default({ count: 0, has_more: false, limit: 20, offset: 0 }),
  })
  .passthrough()

// --- Social Feature Types (no Zod - simpler) ---

export type ActivityFeedItem = z.infer<typeof ActivityFeedItemSchema>

export type ActivityFeedResponse = z.infer<typeof ActivityFeedResponseSchema>

export interface ClubDetailResponse {
  club: MusicClub
  is_member: boolean
  member_role: string
  members: MusicClubMember[]
  post_count: number
  posts: MusicClubPost[]
  track_count: number
}

// Club Discussions (Phase 6)
export interface ClubDiscussion {
  author_id: string
  body: string
  club_id: string
  created_at: string
  id: string
  reply_count: number
  title: string
  updated_at: string
}

export interface ClubDiscussionReply {
  author_id: string
  body: string
  created_at: string
  discussion_id: string
  id: string
}

export interface ClubMember {
  club_id: string
  id: string
  joined_at: string
  role: 'admin' | 'member' | 'moderator'
  user_id: string
}

export interface CreateClubDiscussionRequest {
  body: string
  title: string
}

export interface CreateClubRequest {
  cover_url?: string
  description?: string
  genre?: string
  is_public?: boolean
  max_members?: number
  name: string
  slug?: string
}

export interface CreateDiscussionReplyRequest {
  body: string
}

export interface CreateDiscussionRequest {
  content: string
  parent_id?: string
  target_id: string
  target_type: string
}

// Request types
export interface CreatePartyRequest {
  description?: string
  is_public?: boolean
  title: string
  track_id?: string
}

export interface CreateRatingRequest {
  rating: number
  review?: string
  track_id: string
}

export interface CreateRoomRequest {
  description?: string
  is_public?: boolean
  title: string
}

export interface Discussion {
  content: string
  created_at: string
  id: string
  parent_id?: string
  target_id: string
  target_type: string
  updated_at: string
  user_id: string
}

export type FollowersResponse = z.infer<typeof FollowersResponseSchema>

export interface LaunchPartyPayload {
  description?: string
  is_public?: boolean
  title?: string
}

export interface ListeningParty {
  cover_url?: string
  created_at: string
  current_position_ms: number
  current_track_cover?: string
  current_track_id?: string
  currentTrackCover?: string
  description?: string
  ended_at?: string
  host_id: string
  id: string
  is_public: boolean
  participant_count: number
  started_at: string
  status: 'active' | 'ended' | 'paused'
  title: string
}

export interface LiveRoom {
  cover_url?: string
  created_at: string
  current_track_id?: string
  description?: string
  ended_at?: string
  host_id: string
  id: string
  is_public: boolean
  listener_count: number
  status: 'ended' | 'live'
  title: string
}

export interface LiveRoomParticipant {
  id: string
  is_active: boolean
  joined_at: string
  left_at?: string
  role: 'co_host' | 'host' | 'listener' | 'speaker'
  room_id: string
  user_id: string
}

export interface LiveRoomQueueItem {
  added_by: string
  created_at: string
  id: string
  played_at?: string
  position: number
  room_id: string
  status: string
  track_id: string
}

export interface MusicClub {
  cover_url?: string
  created_at: string
  created_by: string
  description?: string
  genre?: string
  id: string
  is_public: boolean
  max_members: number
  member_count: number
  name: string
  playlist_id?: string
  slug: string
  updated_at: string
}

export interface MusicClubMember {
  club_id: string
  id: string
  joined_at: string
  role: 'admin' | 'member' | 'moderator'
  user_id: string
}
export interface MusicClubPost {
  club_id: string
  content: string
  created_at: string
  id: string
  updated_at: string
  user_id: string
}
export interface TrackRating {
  created_at: string
  id: string
  rating: number
  review?: string
  track_id: string
  updated_at: string
  user_id: string
}
export type UserFollow = z.infer<typeof UserFollowSchema>
