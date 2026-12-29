import { z } from 'zod'

/** Backend wire contract for POST /events (internal/modules/home/model.go). */
export const BackendPlaybackEventTypeSchema = z.enum(['playback_started', 'qualified_play'])

export type BackendPlaybackEventType = z.infer<typeof BackendPlaybackEventTypeSchema>

export const BackendPlaybackEventPayloadSchema = z.object({
  anonymous_id: z.string().optional(),
  event_type: BackendPlaybackEventTypeSchema,
  listened_ms: z.number().int().nonnegative().optional(),
  play_session_id: z.string().uuid(),
  track_id: z.string().uuid(),
})

export type BackendPlaybackEventPayload = z.infer<typeof BackendPlaybackEventPayloadSchema>

/** Client-side queued playback lifecycle event. */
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

export const PlaybackEventResponseSchema = z.object({
  event_id: z.string().optional(),
  reason: z.string().optional(),
  status: z.enum(['accepted', 'duplicate', 'rejected']).default('accepted'),
})

export type PlaybackEventResponse = z.infer<typeof PlaybackEventResponseSchema>
