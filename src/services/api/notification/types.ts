import { z } from 'zod'

export const NotificationResponseSchema = z
  .object({
    body: z.string().nullable().optional().transform((v) => v ?? ''),
    createdAt: z.string().nullable().optional().transform((v) => v ?? ''),
    entityId: z.string().nullable().optional(),
    entityType: z.string().nullable().optional(),
    id: z.union([z.string(), z.number()]).transform(String),
    isRead: z.boolean().nullable().optional().transform((v) => Boolean(v)),
    payload: z.record(z.string(), z.any()).nullable().optional(),
    readAt: z.string().nullable().optional(),
    title: z.string().nullable().optional().transform((v) => v ?? ''),
    type: z.string().nullable().optional().transform((v) => v ?? ''),
  })
  .passthrough()

export const ListNotificationsResponseSchema = z
  .object({
    notifications: z.array(NotificationResponseSchema).nullable().optional().catch([]).transform((v) => v ?? []),
    unreadCount: z.number().nullable().optional().transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)),
  })
  .passthrough()

export const MarkReadResponseSchema = z
  .object({
    message: z.string().nullable().optional().transform((v) => v ?? ''),
  })
  .passthrough()

export type ListNotificationsResponse = z.infer<typeof ListNotificationsResponseSchema>
export type MarkReadResponse = z.infer<typeof MarkReadResponseSchema>
export type NotificationResponse = z.infer<typeof NotificationResponseSchema>
