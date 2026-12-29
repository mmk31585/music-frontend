import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { NotificationApiRoutes } from './enums'
import { ListNotificationsResponseSchema } from './types'

export const NotificationType = {
  ArtistPublishedTrack: 'artist_published_track',
  PlaylistCreated: 'playlist_created',
  PlaylistShared: 'playlist_shared',
  SubscriptionPurchased: 'subscription_purchased',
  SubscriptionRenewed: 'subscription_renewed',
  UserFollowed: 'user_followed',
  Welcome: 'welcome',
} as const

export interface ListNotificationsResponse {
  notifications: NotificationResponse[]
  unreadCount: number
}

export interface MarkReadResponse {
  message: string
}

export interface NotificationResponse {
  body: string
  createdAt: string
  entityId?: null | string
  entityType?: null | string
  id: string
  isRead: boolean
  payload?: Record<string, any>
  readAt?: null | string
  title: string
  type: string
}

export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType]

export const useNotificationApi = () => {
  const getNotifications = async (
    limit = 20,
    offset = 0,
    config?: UseRequestConfig<ListNotificationsResponse>,
  ) => {
    return useRequest<ListNotificationsResponse>(
      NotificationApiRoutes.LIST,
      { method: 'GET', params: { limit, offset } },
      { schema: ListNotificationsResponseSchema, silent: true, ...config },
    )
  }

  const markRead = async (id: string, config?: UseRequestConfig<MarkReadResponse>) => {
    return useRequest<MarkReadResponse>(
      NotificationApiRoutes.MARK_READ.replace(':id', id),
      { method: 'POST' },
      { silent: false, ...config },
    )
  }

  const markAllRead = async (config?: UseRequestConfig<MarkReadResponse>) => {
    return useRequest<MarkReadResponse>(
      NotificationApiRoutes.MARK_ALL_READ,
      { method: 'POST' },
      { silent: false, ...config },
    )
  }

  const deleteNotification = async (id: string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      NotificationApiRoutes.DELETE.replace(':id', id),
      { method: 'DELETE' },
      { silent: false, ...config },
    )
  }

  const getUnreadCount = async (config?: UseRequestConfig<{ unreadCount: number }>) => {
    return useRequest<{ unreadCount: number }>(
      NotificationApiRoutes.UNREAD_COUNT,
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  return { deleteNotification, getNotifications, getUnreadCount, markAllRead, markRead }
}

// Legacy standalone functions — prefer useNotificationApi
export async function getNotificationsLegacy(
  limit = 20,
  offset = 0,
): Promise<ListNotificationsResponse> {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  const res = await fetch(`/api/v1/notifications?${params}`, { credentials: 'include' })
  if (!res.ok) throw new Error('Failed to fetch notifications')
  return res.json()
}

export async function markAllReadLegacy(): Promise<MarkReadResponse> {
  const res = await fetch('/api/v1/notifications/read-all', {
    credentials: 'include',
    method: 'POST',
  })
  if (!res.ok) throw new Error('Failed to mark all as read')
  return res.json()
}

export async function markReadLegacy(id: string): Promise<MarkReadResponse> {
  const res = await fetch(`/api/v1/notifications/${id}/read`, {
    credentials: 'include',
    method: 'POST',
  })
  if (!res.ok) throw new Error('Failed to mark notification as read')
  return res.json()
}
