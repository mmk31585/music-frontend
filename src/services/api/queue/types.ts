import { z } from 'zod'

export const QueueItemSchema = z.object({
  created_at: z.string(),
  id: z.string(),
  position: z.number(),
  track_id: z.string(),
  updated_at: z.string(),
  user_id: z.string(),
})

export type QueueItem = z.infer<typeof QueueItemSchema>

export const QueueResponseSchema = z.object({
  count: z.number(),
  items: z.array(QueueItemSchema),
})

export type QueueResponse = z.infer<typeof QueueResponseSchema>

export const AddTrackResponseSchema = z.object({
  item: QueueItemSchema,
})

export type AddTrackResponse = z.infer<typeof AddTrackResponseSchema>

export const AddTrackPayloadSchema = z.object({
  mode: z.enum(['next', 'later']).optional().default('later'),
  track_id: z.string(),
})

export type AddTrackPayload = z.infer<typeof AddTrackPayloadSchema>

export const ReorderQueueItemSchema = z.object({
  id: z.string(),
  position: z.number().min(1),
})

export const ReorderQueuePayloadSchema = z.object({
  items: z.array(ReorderQueueItemSchema).min(1),
})

export type ReorderQueuePayload = z.infer<typeof ReorderQueuePayloadSchema>
