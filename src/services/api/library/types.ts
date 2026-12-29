import { z } from 'zod'

const NullableString = z.string().nullable().optional()
const NullableNumber = z.number().nullable().optional()

export const LibraryTrackSchema = z
  .object({
    added_at: NullableString.transform((v) => v ?? ''),
    album_id: NullableString,
    album_title: NullableString,
    artist_id: NullableString,
    artist_name: NullableString,
    audio_url: NullableString,
    cover_url: NullableString,
    duration_seconds: NullableNumber,
    id: z.union([z.string(), z.number()]).nullable().optional(),
    last_played_at: NullableString,
    title: NullableString.transform((v) => v ?? ''),
    track_id: z.union([z.string(), z.number()]).nullable().optional(),
  })
  .passthrough()
  .transform((raw) => ({
    ...raw,
    track_id: raw.track_id != null ? String(raw.track_id) : raw.id != null ? String(raw.id) : '',
  }))

export const LibraryAlbumSchema = z
  .object({
    added_at: NullableString.transform((v) => v ?? ''),
    album_id: z.union([z.string(), z.number()]).nullable().optional(),
    artist_id: NullableString,
    artist_name: NullableString,
    cover_url: NullableString,
    id: z.union([z.string(), z.number()]).nullable().optional(),
    release_date: NullableString,
    title: NullableString.transform((v) => v ?? ''),
  })
  .passthrough()
  .transform((raw) => ({
    ...raw,
    album_id: raw.album_id != null ? String(raw.album_id) : raw.id != null ? String(raw.id) : '',
  }))

export const LibraryArtistSchema = z
  .object({
    artist_id: z.union([z.string(), z.number()]).nullable().optional(),
    cover_url: NullableString,
    followed_at: NullableString.transform((v) => v ?? ''),
    id: z.union([z.string(), z.number()]).nullable().optional(),
    image_url: NullableString,
    name: NullableString.transform((v) => v ?? ''),
  })
  .passthrough()
  .transform((raw) => ({
    ...raw,
    artist_id: raw.artist_id != null ? String(raw.artist_id) : raw.id != null ? String(raw.id) : '',
    cover_url: raw.cover_url ?? raw.image_url ?? null,
  }))

export const PlayHistoryItemSchema = z
  .object({
    added_at: NullableString.transform((v) => v ?? ''),
    album_id: NullableString,
    album_title: NullableString,
    artist_id: NullableString,
    artist_name: NullableString,
    audio_url: NullableString,
    cover_url: NullableString,
    duration_seconds: NullableNumber,
    id: z.union([z.string(), z.number()]).nullable().optional(),
    last_played_at: NullableString,
    title: NullableString.transform((v) => v ?? ''),
    track_id: z.union([z.string(), z.number()]).nullable().optional(),
  })
  .passthrough()
  .transform((raw) => ({
    ...raw,
    track_id: raw.track_id != null ? String(raw.track_id) : raw.id != null ? String(raw.id) : '',
  }))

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
