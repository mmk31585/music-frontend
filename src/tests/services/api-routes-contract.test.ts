import { describe, expect, it, vi } from 'vitest'

const { mockUseRequest } = vi.hoisted(() => ({
  mockUseRequest: vi.fn().mockResolvedValue([]),
}))

vi.mock('@/composables/useRequest', () => ({
  useRequest: mockUseRequest,
}))

import { CreatorApiRoutes } from '@/services/api/creator/enums'
import * as NotificationApi from '@/services/api/notification'
import { PlaylistApiRoutes } from '@/services/api/playlist/enums'
import { usePlaylistsApi } from '@/services/api/playlist/routes'
import { SocialApiRoutes } from '@/services/api/social/enums'
import { useUploadsApi } from '@/services/api/uploads/routes'

describe('API route contracts', () => {
  it('uses canonical REST DELETE paths for creator tracks and albums', () => {
    expect(CreatorApiRoutes.DELETE_ALBUM).toBe('/creator/albums/:albumId')
    expect(CreatorApiRoutes.DELETE_TRACK).toBe('/creator/tracks/:trackId')
  })

  it('uses canonical playlist delete and public listing routes', () => {
    expect(PlaylistApiRoutes.DELETE).toBe('/playlists/:id')
    expect(PlaylistApiRoutes.LIST_PUBLIC).toBe('/playlists')
  })

  it('replaces :id properly in usePlaylistsApi().deletePlaylist', async () => {
    mockUseRequest.mockClear()
    await usePlaylistsApi().deletePlaylist('pl-42')
    expect(mockUseRequest).toHaveBeenCalledWith(
      '/playlists/pl-42',
      { method: 'DELETE' },
      expect.any(Object),
    )
  })

  it('uses canonical DELETE /social/follow/:userId for unfollow', () => {
    expect(SocialApiRoutes.UNFOLLOW).toBe('/social/follow/:userId')
  })

  it('builds valid query string for listPendingDrafts with and without source', async () => {
    mockUseRequest.mockClear()
    const uploadsApi = useUploadsApi()

    await uploadsApi.listPendingDrafts()
    expect(mockUseRequest).toHaveBeenCalledWith(
      '/uploads/review?limit=20&offset=0',
      { method: 'GET' },
      expect.objectContaining({ silent: true }),
    )

    mockUseRequest.mockClear()
    await uploadsApi.listPendingDrafts('listener club', 10, 5)
    expect(mockUseRequest).toHaveBeenCalledWith(
      '/uploads/review?source=listener+club&limit=10&offset=5',
      { method: 'GET' },
      expect.objectContaining({ silent: true }),
    )
  })

  it('does not re-export legacy fetch-based notification helpers from index', () => {
    expect('getNotifications' in NotificationApi).toBe(false)
    expect('markAllRead' in NotificationApi).toBe(false)
    expect('markRead' in NotificationApi).toBe(false)
    expect(NotificationApi.useNotificationApi).toBeTypeOf('function')
  })
})
