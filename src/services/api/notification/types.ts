import { z } from 'zod'

export const NotificationResponseSchema = z.object({
  body: z.string(),
  createdAt: z.string(),
  entityId: z.string().nullable().optional(),
  entityType: z.string().nullable().optional(),
  id: z.string(),
  isRead: z.boolean(),
  payload: z.record(z.string(), z.any()).optional(),
  readAt: z.string().nullable().optional(),
  title: z.string(),
  type: z.string(),
})

export const ListNotificationsResponseSchema = z.object({
  notifications: z.array(NotificationResponseSchema),
  unreadCount: z.number(),
})

export const MarkReadResponseSchema = z.object({
  message: z.string(),
})

export type ListNotificationsResponse = z.infer<typeof ListNotificationsResponseSchema>
export type MarkReadResponse = z.infer<typeof MarkReadResponseSchema>
export type NotificationResponse = z.infer<typeof NotificationResponseSchema>
