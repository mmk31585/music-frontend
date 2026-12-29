import { useToast } from 'primevue/usetoast'
import { ref } from 'vue'

import {
  normalizePlaylistTrackId,
  type PlaylistDetail,
  type PlaylistTrackItem,
  usePlaylistsApi,
} from '@/services/api/playlist'

export const pendingPlaylistRemoveData = ref<null | {
  playlistId: string
  playlistName: string
  trackId: string
}>(null)

export function usePlaylistDetail(id: string) {
  const playlistsApi = usePlaylistsApi()
  const toast = useToast()

  const playlist = ref<null | PlaylistDetail>(null)
  const tracks = ref<PlaylistTrackItem[]>([])
  const loading = ref(false)
  const error = ref<any>(null)

  async function fetchPlaylist() {
    loading.value = true
    error.value = null

    try {
      const data = await playlistsApi.getPlaylist(id)
      playlist.value = data
      tracks.value = (data.tracks ?? []).map((t) => {
        const normalizedId = normalizePlaylistTrackId(t)
        return {
          ...t,
          id: normalizedId,
          track_id: normalizedId,
        }
      })
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
    }
  }

  const pendingRemoveTrackId = ref<null | string>(null)

  async function removeTrack(trackId: string) {
    const targetId = String(trackId)
    if (!targetId) return false
    const previousTracks = [...tracks.value]

    // Optimistic removal
    tracks.value = tracks.value.filter((t) => normalizePlaylistTrackId(t) !== targetId)
    pendingRemoveTrackId.value = targetId
    pendingPlaylistRemoveData.value = {
      playlistId: id,
      playlistName: playlist.value?.name || 'پلی‌لیست',
      trackId: targetId,
    }

    try {
      await playlistsApi.removeTrack(id, targetId)
      if (playlist.value && typeof playlist.value.version === 'number') {
        playlist.value.version += 1
      }

      toast.add({
        group: 'playlist-undo',
        life: 6000,
        severity: 'success',
        summary: 'آهنگ از پلی‌لیست حذف شد',
      })
      return true
    } catch {
      // Roll back optimistic removal on failure
      tracks.value = previousTracks
      pendingRemoveTrackId.value = null
      pendingPlaylistRemoveData.value = null
      toast.add({
        life: 3000,
        severity: 'error',
        summary: 'حذف آهنگ انجام نشد',
      })
      return false
    }
  }

  async function undoRemoveTrack() {
    const trackId = pendingRemoveTrackId.value
    if (!trackId) return
    pendingRemoveTrackId.value = null
    pendingPlaylistRemoveData.value = null
    try {
      await playlistsApi.addTrack(id, { track_id: trackId })
      await fetchPlaylist()
      toast.add({ life: 3000, severity: 'success', summary: 'آهنگ دوباره اضافه شد' })
    } catch {
      toast.add({ life: 3000, severity: 'error', summary: 'بازگردانی انجام نشد' })
    }
  }

  async function deletePlaylist() {
    try {
      await playlistsApi.deletePlaylist(id)
      return true
    } catch {
      toast.add({
        life: 3000,
        severity: 'error',
        summary: 'حذف پلی‌لیست انجام نشد',
      })
      return false
    }
  }

  return {
    deletePlaylist,
    error,
    fetchPlaylist,
    loading,
    pendingRemoveTrackId,
    playlist,
    removeTrack,
    tracks,
    undoRemoveTrack,
  }
}
