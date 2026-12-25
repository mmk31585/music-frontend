import {
  deleteOfflineTrackRecord,
  getOfflineTrackRecord,
  listOfflineTracksMeta,
  type OfflineTrackMeta,
  requestPersistentStorage,
  saveOfflineTrackRecord,
} from './offlineStorage'

export interface DownloadableTrackInput {
  albumTitle?: null | string
  artistName: string
  coverUrl?: null | string
  durationSeconds?: null | number
  id: string
  streamUrl: string
  title: string
}

export interface DownloadProgress {
  progress: number
  status: 'downloading' | 'error'
}

const activeObjectUrls = new Map<string, string>()

export async function downloadTrackForOffline(
  track: DownloadableTrackInput,
  onProgress?: (pct: number) => void,
): Promise<OfflineTrackMeta> {
  if (!track.streamUrl) {
    throw new Error('آدرس فایل صوتی برای دانلود موجود نیست')
  }

  const response = await fetch(track.streamUrl, { credentials: 'include' })
  if (!response.ok) {
    throw new Error(`خطا در دریافت فایل (${response.status})`)
  }

  const contentType = response.headers.get('content-type') || 'audio/mpeg'
  const totalHeader = Number(response.headers.get('content-length') || 0)

  let blob: Blob
  if (response.body && totalHeader > 0) {
    const reader = response.body.getReader()
    const chunks: Uint8Array<ArrayBuffer>[] = []
    let received = 0

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) {
        chunks.push(new Uint8Array(value))
        received += value.byteLength
        onProgress?.(Math.min(99, Math.round((received / totalHeader) * 100)))
      }
    }
    blob = new Blob(chunks, { type: contentType })
  } else {
    blob = await response.blob()
  }

  if (blob.size === 0) {
    throw new Error('فایل صوتی دانلودشده خالی است')
  }

  await requestPersistentStorage()

  const record = {
    albumTitle: track.albumTitle ?? null,
    artistName: track.artistName,
    audioBlob: blob,
    coverUrl: track.coverUrl ?? null,
    downloadedAt: Date.now(),
    durationSeconds: track.durationSeconds ?? null,
    id: track.id,
    mimeType: blob.type || contentType,
    sizeBytes: blob.size,
    title: track.title,
  }

  await saveOfflineTrackRecord(record)
  onProgress?.(100)

  const { audioBlob: _blob, ...meta } = record
  return meta
}

export async function removeOfflineTrack(trackId: string): Promise<void> {
  revokeOfflineAudioUrl(trackId)
  await deleteOfflineTrackRecord(trackId)
}

/**
 * Resolves a local Blob object URL if the track has been downloaded for offline playback.
 * Reuses active object URLs cleanly and returns null if not cached locally.
 */
export async function resolveOfflineAudioUrl(trackId: string): Promise<null | string> {
  if (!trackId) return null
  const existing = activeObjectUrls.get(trackId)
  if (existing) return existing

  const record = await getOfflineTrackRecord(trackId)
  if (!record || !record.audioBlob || record.audioBlob.size === 0) {
    return null
  }
  const objectUrl = URL.createObjectURL(record.audioBlob)
  activeObjectUrls.set(trackId, objectUrl)
  return objectUrl
}

export function revokeOfflineAudioUrl(trackId: string) {
  const url = activeObjectUrls.get(trackId)
  if (url) {
    URL.revokeObjectURL(url)
    activeObjectUrls.delete(trackId)
  }
}

export { listOfflineTracksMeta }
