import { z } from 'zod'

export const PlaybackEventSchema = z.object({
  duration_ms: z.number().nonnegative().optional().nullable(),
  play_session_id: z.string().uuid(),
  position_ms: z.number().nonnegative().default(0),
  source_section: z.string().optional().nullable(),
  timestamp: z.string().datetime(),
  track_id: z.string().uuid(),
  type: z.enum(['started', 'paused', 'resumed', 'completed', 'skipped', 'error']),
})

export type PlaybackEvent = z.infer<typeof PlaybackEventSchema>

export const PlaybackEventRequestSchema = z.object({
  events: z.array(PlaybackEventSchema).nonempty().max(100),
})

export type PlaybackEventRequest = z.infer<typeof PlaybackEventRequestSchema>

export const PlaybackEventResponseSchema = z.object({
  accepted: z.number().default(0),
  rejected: z.number().default(0),
})

export type PlaybackEventResponse = z.infer<typeof PlaybackEventResponseSchema>
