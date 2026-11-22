import { z } from 'zod'

const NullableString = z.string().nullable().optional()
const NullableNumber = z.number().nullable().optional()

export const LibraryTrackSchema = z.object({
  added_at: z.string(),
  album_id: NullableString,
  album_title: NullableString,
  artist_id: NullableString,
  artist_name: NullableString,
  audio_url: NullableString,
  cover_url: NullableString,
  duration_seconds: NullableNumber,
  last_played_at: z.string().nullable().optional(),
  title: z.string(),
  track_id: z.string(),
})

export const LibraryAlbumSchema = z.object({
  added_at: z.string(),
  album_id: z.string(),
  artist_id: NullableString,
  artist_name: NullableString,
  cover_url: NullableString,
  release_date: z.string().nullable().optional(),
  title: z.string(),
})

export const LibraryArtistSchema = z.object({
  artist_id: z.string(),
  cover_url: NullableString,
  followed_at: z.string(),
  name: z.string(),
})

export const PlayHistoryItemSchema = z.object({
  added_at: z.string(),
  album_id: NullableString,
  album_title: NullableString,
  artist_id: NullableString,
  artist_name: NullableString,
  audio_url: NullableString,
  cover_url: NullableString,
  duration_seconds: NullableNumber,
  last_played_at: z.string().nullable().optional(),
  title: z.string(),
  track_id: z.string(),
})

export const LibraryTrackLikePayloadSchema = z.object({
  track_id: z.string(),
})

export const LibraryAlbumLikePayloadSchema = z.object({
  album_id: z.string(),
})

export const LibraryArtistFollowPayloadSchema = z.object({
  artist_id: z.string(),
})

export const AddPlayHistoryPayloadSchema = z.object({
  completed: z.boolean().optional(),
  duration: z.number().min(0).optional(),
  track_id: z.string(),
})

export type AddPlayHistoryPayload = z.infer<typeof AddPlayHistoryPayloadSchema>
export type LibraryAlbum = z.infer<typeof LibraryAlbumSchema>
export type LibraryAlbumLikePayload = z.infer<typeof LibraryAlbumLikePayloadSchema>
export type LibraryArtist = z.infer<typeof LibraryArtistSchema>

export type LibraryArtistFollowPayload = z.infer<typeof LibraryArtistFollowPayloadSchema>
export type LibraryTrack = z.infer<typeof LibraryTrackSchema>
export type LibraryTrackLikePayload = z.infer<typeof LibraryTrackLikePayloadSchema>
export type PlayHistoryItem = z.infer<typeof PlayHistoryItemSchema>
