import { computed, ref } from 'vue'

import {
  type DownloadableTrackInput,
  type DownloadProgress,
  downloadTrackForOffline,
  listOfflineTracksMeta,
  removeOfflineTrack,
} from '@/services/offline/downloadManager'
import {
  clearAllOfflineTracks,
  estimateOfflineStorage,
  type OfflineTrackMeta,
} from '@/services/offline/offlineStorage'

const downloadedTracks = ref<OfflineTrackMeta[]>([])
const activeDownloads = ref<Record<string, DownloadProgress>>({})
const storageInfo = ref({ persisted: false, quotaBytes: 0, usageBytes: 0 })
let loadedOnce = false

export function useOfflineDownloads() {
  const downloadedIds = computed(() => new Set(downloadedTracks.value.map((t) => t.id)))

  async function refreshDownloads() {
    const [tracks, est] = await Promise.all([listOfflineTracksMeta(), estimateOfflineStorage()])
    downloadedTracks.value = tracks
    storageInfo.value = est
    loadedOnce = true
  }

  if (!loadedOnce && typeof indexedDB !== 'undefined') {
    void refreshDownloads()
  }

  function isDownloaded(trackId: string): boolean {
    return downloadedIds.value.has(trackId)
  }

  function getProgress(trackId: string): DownloadProgress | undefined {
    return activeDownloads.value[trackId]
  }

  async function downloadTrack(track: DownloadableTrackInput) {
    if (!track.id || activeDownloads.value[track.id]?.status === 'downloading') return
    activeDownloads.value = {
      ...activeDownloads.value,
      [track.id]: { progress: 0, status: 'downloading' },
    }
    try {
      await downloadTrackForOffline(track, (pct) => {
        activeDownloads.value = {
          ...activeDownloads.value,
          [track.id]: { progress: pct, status: 'downloading' },
        }
      })
      const next = { ...activeDownloads.value }
      delete next[track.id]
      activeDownloads.value = next
      await refreshDownloads()
    } catch (err) {
      activeDownloads.value = {
        ...activeDownloads.value,
        [track.id]: { progress: 0, status: 'error' },
      }
      throw err
    }
  }

  async function removeDownload(trackId: string) {
    await removeOfflineTrack(trackId)
    await refreshDownloads()
  }

  async function clearAllDownloads() {
    await clearAllOfflineTracks()
    await refreshDownloads()
  }

  return {
    activeDownloads,
    clearAllDownloads,
    downloadTrack,
    downloadedIds,
    downloadedTracks,
    getProgress,
    isDownloaded,
    refreshDownloads,
    removeDownload,
    storageInfo,
  }
}
