import { z } from 'zod'

export const HistoryItemSchema = z.object({
  artist_name: z.string().nullable().optional().default(null),
  completed: z.boolean().default(false),
  duration: z.number().default(0),
  id: z.string().catch(''),
  played_at: z.string().catch(''),
  track_audio_url: z.string().nullable().optional().default(null),
  track_cover_url: z.string().nullable().optional().default(null),
  track_duration: z.number().nullable().optional().default(0),
  track_id: z.string().catch(''),
  track_title: z.string().nullable().optional().default(null),
  user_id: z.string().catch(''),
})

export type HistoryItem = z.infer<typeof HistoryItemSchema>

export const HistoryResponseSchema = z.object({
  items: z.array(HistoryItemSchema).catch([]),
  pagination: z
    .object({
      count: z.number().default(0),
      has_more: z.boolean().default(false),
      limit: z.number().default(0),
      offset: z.number().default(0),
    })
    .optional()
    .nullable()
    .default({ count: 0, has_more: false, limit: 0, offset: 0 }),
})

export type HistoryResponse = z.infer<typeof HistoryResponseSchema>
