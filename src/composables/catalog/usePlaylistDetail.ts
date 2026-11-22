import { useToast } from 'primevue/usetoast'
import { ref } from 'vue'

import {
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
      tracks.value = data.tracks ?? []
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
    }
  }

  const pendingRemoveTrackId = ref<null | string>(null)

  async function removeTrack(trackId: string) {
    pendingRemoveTrackId.value = trackId
    pendingPlaylistRemoveData.value = {
      playlistId: id,
      playlistName: playlist.value?.name || 'Playlist',
      trackId,
    }
    try {
      await playlistsApi.removeTrack(id, trackId)
      tracks.value = tracks.value.filter((t) => t.track_id !== trackId)

      toast.add({
        group: 'playlist-undo',
        life: 6000,
        severity: 'success',
        summary: 'Track removed from playlist',
      })
    } catch {
      toast.add({
        life: 3000,
        severity: 'error',
        summary: 'Failed to remove track',
      })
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
      toast.add({ life: 3000, severity: 'success', summary: 'Track re-added' })
    } catch {
      toast.add({ life: 3000, severity: 'error', summary: 'Failed to undo' })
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
        summary: 'Failed to delete playlist',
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
