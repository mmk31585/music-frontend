import { z } from 'zod'

export const PlaybackTrackSchema = z.object({
  albumId: z.string().nullable().optional(),
  albumTitle: z.string().nullable().optional(),
  artistId: z.string().nullable().optional(),
  artistName: z.string().default('Unknown artist'),
  coverUrl: z.string().nullable().optional(),
  durationSeconds: z.number().nullable().optional(),
  id: z.string(),
  streamUrl: z.string(),
  title: z.string(),
})

export type PlaybackTrack = z.infer<typeof PlaybackTrackSchema>
