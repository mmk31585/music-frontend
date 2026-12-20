import * as musicMetadata from 'music-metadata-browser'
import { computed, ref } from 'vue'

import { useUploadsApi } from '@/services/api/uploads'

export interface UploadFileState {
  audioUrl?: string
  coverFile?: File
  coverUrl?: string
  draftId?: string
  error?: string
  file: File
  id: string
  metadata?: UploadMetadata
  progress: number
  sha256?: string
  status: 'done' | 'error' | 'processing' | 'queued' | 'reading' | 'uploading'
}

export interface UploadMetadata {
  album?: string
  albumArtist?: string
  artist: string
  bitrate?: number
  discNo?: number
  duration?: number
  embeddedCover?: { data: Uint8Array; mime: string }
  genre?: string
  lyrics?: string
  sampleRate?: number
  title: string
  trackNo?: number
  year?: number
}

export interface UploadQueueOptions {
  maxConcurrent?: number
  onFileComplete?: (state: UploadFileState) => void
  onFileError?: (state: UploadFileState, error: Error) => void
}

const AUDIO_MIME_TYPES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/flac',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/opus',
  'audio/aac',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
]

const AUDIO_EXTENSIONS = ['.mp3', '.flac', '.wav', '.ogg', '.opus', '.aac', '.m4a', '.m4b']

export function useUpload(options: UploadQueueOptions = {}) {
  const maxConcurrent = options.maxConcurrent ?? 2
  const queue = ref<UploadFileState[]>([])
  const activeCount = computed(() =>
    queue.value.filter((f) => ['processing', 'reading', 'uploading'].includes(f.status)).length,
  )
  const isProcessing = computed(() => activeCount.value > 0 && maxConcurrent > 0)

  const uploadsApi = useUploadsApi()

  async function addFile(file: File, coverFile?: File): Promise<string> {
    if (!isAudioFile(file)) {
      throw new Error('Unsupported file type. Please upload an audio file.')
    }

    const id = generateId()
    const state: UploadFileState = {
      coverFile,
      file,
      id,
      progress: 0,
      status: 'queued',
    }
    queue.value.push(state)
    if (maxConcurrent > 0) {
      processQueue()
    }
    return id
  }

  async function processQueue() {
    while (activeCount.value < maxConcurrent) {
      const next = queue.value.find((f) => f.status === 'queued')
      if (!next) break
      await processFile(next)
    }
  }

  async function processFile(state: UploadFileState) {
    try {
      state.status = 'reading'
      state.progress = 0

      const metadata = await readMetadata(state.file)
      state.metadata = metadata

      const filenameMeta = parseFilename(state.file)
      if (!metadata.title && filenameMeta) metadata.title = filenameMeta.title
      if (!metadata.artist && filenameMeta) metadata.artist = filenameMeta.artist

      state.sha256 = await computeSha256(state.file)

      state.status = 'uploading'
      state.progress = 10

      const draft = await uploadsApi.createDraft(state.file.name)
      state.draftId = draft.id

      await uploadsApi.uploadDraftFile(
        draft.id,
        state.file,
        state.coverFile,
        (progress) => {
          state.progress = 10 + Math.round(progress * 0.8)
        },
      )

      state.status = 'processing'
      state.progress = 90

      const updatedDraft = await uploadsApi.getDraft(draft.id)
      state.coverUrl = updatedDraft.coverUrl ?? undefined
      state.audioUrl = updatedDraft.coverUrl ?? undefined // audio URL not returned in draft, but file is stored

      state.status = 'done'
      state.progress = 100
      options.onFileComplete?.(state)
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err))
      state.status = 'error'
      state.error = error.message

      // Note: discardDraft endpoint not yet implemented in backend
      // if (state.draftId) {
      //   try {
      //     await uploadsApi.discardDraft(state.draftId)
      //   } catch {
      //     // ignore discard failure
      //   }
      // }
      options.onFileError?.(state, error)
    } finally {
      await processQueue()
    }
  }

  function retryFile(id: string) {
    const state = queue.value.find((f) => f.id === id)
    if (state && state.status === 'error') {
      state.status = 'queued'
      state.error = undefined
      state.progress = 0
      state.draftId = undefined
      state.coverUrl = undefined
      state.audioUrl = undefined
      state.sha256 = undefined
      processQueue()
    }
  }

  function removeFile(id: string): boolean {
    const idx = queue.value.findIndex((f) => f.id === id)
    if (idx !== -1) {
      const state = queue.value[idx]
      if (!state || ['processing', 'reading', 'uploading'].includes(state.status)) {
        return false
      }
      queue.value.splice(idx, 1)
      return true
    }
    return false
  }

  function clearCompleted() {
    queue.value = queue.value.filter((f) => f.status !== 'done')
  }

  function clearAll() {
    queue.value = []
  }

  return {
    activeCount,
    addFile,
    clearAll,
    clearCompleted,
    isProcessing,
    queue,
    removeFile,
    retryFile,
  }
}

async function computeSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer()
  const hash = await crypto.subtle.digest('SHA-256', buffer)
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function isAudioFile(file: File): boolean {
  const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'))
  return AUDIO_EXTENSIONS.includes(ext) || AUDIO_MIME_TYPES.includes(file.type)
}

function parseFilename(file: File): null | { artist: string; title: string } {
  const name = file.name.replace(/\.[^.]+$/, '')
  const match = name.match(/^\s*(.+?)\s*[-–—]\s*(.+?)\s*$/)
  if (match?.[1] && match[2]) {
    return { artist: match[1].trim(), title: match[2].trim() }
  }
  return null
}

async function readMetadata(file: File): Promise<UploadMetadata> {
  const metadata = await musicMetadata.parseBlob(file)
  const common = metadata.common
  const format = metadata.format

  const embeddedCover = common.picture?.[0]
    ? { data: common.picture[0].data, mime: common.picture[0].format }
    : undefined

  return {
    album: common.album || undefined,
    albumArtist: common.albumartist || undefined,
    artist: common.artist || '',
    bitrate: format.bitrate ? Math.round(format.bitrate / 1000) : undefined,
    discNo: common.disk?.no ? Number(common.disk.no) : undefined,
    duration: format.duration ? Math.round(format.duration) : undefined,
    embeddedCover,
    genre: common.genre?.[0] || undefined,
    lyrics: Array.isArray(common.lyrics) ? common.lyrics.join('\n') || undefined : undefined,
    sampleRate: format.sampleRate ? Number(format.sampleRate) : undefined,
    title: common.title || '',
    trackNo: common.track?.no ? Number(common.track.no) : undefined,
    year: common.year ? Number(common.year) : undefined,
  }
}