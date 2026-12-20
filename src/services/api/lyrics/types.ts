import { z } from 'zod'

const LyricsLineSchema = z.object({
  text: z.string(),
  time_seconds: z.number(),
})

export const LyricsSchema = z.object({
  confidence_score: z.number().optional(),
  content: z.string().optional().nullable(),
  created_at: z.string().optional().nullable(),
  id: z.union([z.string(), z.number()]).optional().nullable(),
  language: z.string().optional().nullable(),
  lines: z.array(LyricsLineSchema).optional(),
  source: z.string().optional(),
  track_id: z.union([z.string(), z.number()]).optional().nullable(),
  type: z.string().optional().nullable(),
  updated_at: z.string().optional().nullable(),
})

export const LyricsByTrackResponseSchema = LyricsSchema.extend({
  lines: z.array(LyricsLineSchema),
})

export type CreateLyricsPayload = {
  content: string
  language?: null | string
  track_id: number | string
  type?: null | string
}

export type Lyrics = z.infer<typeof LyricsSchema>

export type UpdateLyricsPayload = {
  content?: null | string
  language?: null | string
  track_id?: null | number | string
  type?: null | string
}
