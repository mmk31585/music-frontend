import { z } from 'zod'

function pickString(...values: unknown[]): string {
  for (const val of values) {
    if (typeof val === 'string' && val.trim().length > 0) return val.trim()
    if (typeof val === 'number' && Number.isFinite(val)) return String(val)
  }
  return ''
}

function pickOptionalString(...values: unknown[]): null | string {
  const s = pickString(...values)
  return s || null
}

function pickOptionalNumber(...values: unknown[]): null | number {
  for (const val of values) {
    if (typeof val === 'number' && Number.isFinite(val)) return val
    if (typeof val === 'string' && val.trim() !== '') {
      const n = Number(val)
      if (Number.isFinite(n)) return n
    }
  }
  return null
}

export function normalizePlaylistTrackId(item: {
  id?: null | number | string
  track?: null | { id?: null | number | string; track_id?: null | number | string }
  track_id?: null | number | string
}): string {
  return pickString(item?.track_id, item?.id, item?.track?.id, item?.track?.track_id)
}

const NestedTrackSchema = z
  .object({
    album_title: z.string().nullable().optional(),
    artist_name: z.string().nullable().optional(),
    artists: z.array(z.object({ name: z.string().optional() }).passthrough()).optional(),
    audio_url: z.string().nullable().optional(),
    cover_url: z.string().nullable().optional(),
    duration_seconds: z.number().nullable().optional(),
    id: z.union([z.string(), z.number()]).nullable().optional(),
    title: z.string().nullable().optional(),
    track_id: z.union([z.string(), z.number()]).nullable().optional(),
  })
  .passthrough()

export const PlaylistTrackItemSchema = z
  .object({
    added_by: z.string().nullable().optional(),
    added_by_username: z.string().nullable().optional(),
    album_title: z.string().nullable().optional(),
    artist_name: z.string().nullable().optional(),
    audio_url: z.string().nullable().optional(),
    cover_url: z.string().nullable().optional(),
    duration_seconds: z.number().nullable().optional(),
    id: z.union([z.string(), z.number()]).nullable().optional(),
    playlist_track_id: z.union([z.string(), z.number()]).nullable().optional(),
    position: z.number().nullable().optional(),
    title: z.string().nullable().optional(),
    track: NestedTrackSchema.nullable().optional(),
    track_id: z.union([z.string(), z.number()]).nullable().optional(),
  })
  .passthrough()
  .transform((raw, ctx) => {
    const trackId = pickString(raw.track_id, raw.id, raw.track?.id, raw.track?.track_id)
    const playlistTrackId = pickString(raw.playlist_track_id, raw.id, trackId)
    const nestedArtist = raw.track?.artists?.[0]?.name
    return {
      added_by: raw.added_by ?? null,
      added_by_username: raw.added_by_username ?? null,
      album_title: pickOptionalString(raw.album_title, raw.track?.album_title),
      artist_name: pickOptionalString(raw.artist_name, raw.track?.artist_name, nestedArtist),
      audio_url: pickOptionalString(raw.audio_url, raw.track?.audio_url),
      cover_url: pickOptionalString(raw.cover_url, raw.track?.cover_url),
      duration_seconds: pickOptionalNumber(raw.duration_seconds, raw.track?.duration_seconds),
      id: trackId,
      playlist_track_id: playlistTrackId || `pt-${ctx.path.join('-') || '0'}`,
      position: typeof raw.position === 'number' && Number.isFinite(raw.position) ? raw.position : 0,
      title: pickString(raw.title, raw.track?.title) || 'آهنگ بدون عنوان',
      track_id: trackId,
    }
  })

export type PlaylistTrackItem = z.infer<typeof PlaylistTrackItemSchema>

export const PlaylistListItemSchema = z
  .object({
    cover_url: z.string().nullable().optional(),
    created_at: z.string().nullable().optional().default(''),
    description: z.string().nullable().optional(),
    id: z.union([z.string(), z.number()]).transform(String),
    is_collaborative: z.boolean().nullable().optional().transform((v) => Boolean(v)),
    is_public: z.boolean().nullable().optional().transform((v) => Boolean(v)),
    name: z.string().nullable().optional().transform((v) => v ?? ''),
    track_count: z.number().nullable().optional().transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)),
    updated_at: z.string().nullable().optional().default(''),
    user_id: z.union([z.string(), z.number()]).nullable().optional().transform((v) => (v == null ? '' : String(v))),
  })
  .passthrough()

export type PlaylistListItem = z.infer<typeof PlaylistListItemSchema>

export const CollaboratorResponseSchema = z
  .object({
    added_at: z.string().nullable().optional().default(''),
    is_creator: z.boolean().nullable().optional().transform((v) => Boolean(v)),
    user_id: z.union([z.string(), z.number()]).transform(String),
  })
  .passthrough()

export const PlaylistPermissionsSchema = z
  .object({
    can_edit_details: z.boolean().optional().default(false),
    can_edit_tracks: z.boolean().optional().default(false),
    can_invite_members: z.boolean().optional().default(false),
    can_manage_members: z.boolean().optional().default(false),
    can_view_history: z.boolean().optional().default(false),
  })
  .passthrough()

export const CurrentUserMembershipSchema = z
  .object({
    role: z.enum(['OWNER', 'EDITOR', 'VIEWER']).catch('VIEWER'),
    status: z.string().nullable().optional().default('active'),
  })
  .passthrough()

export const PlaylistMemberSchema = z
  .object({
    avatar_url: z.string().nullable().optional().transform((v) => v ?? ''),
    joined_at: z.string().nullable().optional().default(''),
    role: z.enum(['OWNER', 'EDITOR', 'VIEWER']).catch('VIEWER'),
    status: z.string().nullable().optional().default('active'),
    user_id: z.union([z.string(), z.number()]).transform(String),
    username: z.string().nullable().optional().transform((v) => v ?? ''),
  })
  .passthrough()

export const PlaylistInvitationSchema = z
  .object({
    created_at: z.string().nullable().optional().default(''),
    expires_at: z.string().nullable().optional().default(''),
    id: z.union([z.string(), z.number()]).transform(String),
    invitee_id: z.string().nullable().optional(),
    invitee_name: z.string().nullable().optional().transform((v) => v ?? undefined),
    inviter_id: z.union([z.string(), z.number()]).nullable().optional().transform((v) => (v == null ? '' : String(v))),
    inviter_name: z.string().nullable().optional().transform((v) => v ?? undefined),
    playlist_id: z.union([z.string(), z.number()]).transform(String),
    playlist_name: z.string().nullable().optional().transform((v) => v ?? undefined),
    role: z.enum(['EDITOR', 'VIEWER']).catch('VIEWER'),
    status: z.string().nullable().optional().default('pending'),
  })
  .passthrough()

export const PlaylistActivitySchema = z
  .object({
    action: z.string().nullable().optional().default(''),
    actor_id: z.string().nullable().optional(),
    actor_name: z.string().nullable().optional().transform((v) => v ?? 'کاربر'),
    created_at: z.string().nullable().optional().default(''),
    id: z.union([z.string(), z.number()]).transform(String),
    metadata: z.string().nullable().optional().transform((v) => v ?? '{}'),
    playlist_id: z.union([z.string(), z.number()]).transform(String),
    target_id: z.string().nullable().optional(),
    target_type: z.string().nullable().optional(),
  })
  .passthrough()

export const PlaylistDetailSchema = z
  .object({
    collaborators: z.array(CollaboratorResponseSchema).nullable().optional().transform((v) => v ?? []),
    cover_url: z.string().nullable().optional(),
    created_at: z.string().nullable().optional().default(''),
    current_user: CurrentUserMembershipSchema.nullable().optional(),
    description: z.string().nullable().optional(),
    id: z.union([z.string(), z.number()]).transform(String),
    is_collaborative: z.boolean().nullable().optional().transform((v) => Boolean(v)),
    is_public: z.boolean().nullable().optional().transform((v) => Boolean(v)),
    name: z.string().nullable().optional().transform((v) => v ?? ''),
    permissions: PlaylistPermissionsSchema.nullable().optional(),
    tracks: z.array(PlaylistTrackItemSchema).nullable().optional().transform((v) => v ?? []),
    updated_at: z.string().nullable().optional().default(''),
    user_id: z.union([z.string(), z.number()]).nullable().optional().transform((v) => (v == null ? '' : String(v))),
    version: z.number().nullable().optional().transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 1)),
  })
  .passthrough()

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
