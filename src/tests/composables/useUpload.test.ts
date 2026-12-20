import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { type UploadFileState, useUpload } from '@/composables/useUpload'

function getQueueItem(queue: UploadFileState[], index = 0): UploadFileState {
  const item = queue[index]
  if (!item) throw new Error(`Expected queue item at index ${index}`)
  return item
}

const mockDraft = {
  coverSize: null,
  coverUrl: null,
  id: 'draft-123',
  imageHeight: null,
  imageWidth: null,
  originalFilename: 'test.mp3',
  status: 'pending',
}

const mockUploadedFile = {
  coverSize: 50 * 1024,
  coverUrl: 'http://example.com/cover.jpg',
  draftId: 'draft-123',
  fileSize: 1024 * 1024,
  fileUrl: 'http://example.com/audio.mp3',
  imageHeight: 720,
  imageWidth: 720,
}

const mockFile = new File(['test audio content'], 'test.mp3', { type: 'audio/mpeg' })

vi.mock('@/services/api/uploads', () => ({
  useUploadsApi: () => ({
    createDraft: vi.fn().mockResolvedValue(mockDraft),
    discardDraft: vi.fn().mockResolvedValue(undefined),
    getDraft: vi.fn().mockResolvedValue({ ...mockDraft, coverUrl: 'http://example.com/cover.jpg' }),
    uploadDraftFile: vi.fn().mockResolvedValue(mockUploadedFile),
  }),
}))

vi.mock('@/stores', () => ({
  useUserAuthStore: () => ({
    user: { id: 'user-1', name: 'Test User' },
  }),
}))

vi.mock('music-metadata-browser', () => ({
  parseBlob: vi.fn().mockResolvedValue({
    common: {
      album: 'Test Album',
      albumartist: 'Test Album Artist',
      artist: 'Test Artist',
      disk: { no: 1 },
      genre: ['Test Genre'],
      lyrics: 'Test lyrics',
      picture: [],
      title: 'Test Title',
      track: { no: 1 },
      year: 2024,
    },
    format: {
      bitrate: 320000,
      duration: 180,
      sampleRate: 44100,
    },
  }),
}))

describe('useUpload', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('returns upload queue and actions', () => {
    const upload = useUpload()
    expect(upload).toHaveProperty('queue')
    expect(upload).toHaveProperty('activeCount')
    expect(upload).toHaveProperty('isProcessing')
    expect(upload).toHaveProperty('addFile')
    expect(upload).toHaveProperty('retryFile')
    expect(upload).toHaveProperty('removeFile')
    expect(upload).toHaveProperty('clearCompleted')
    expect(upload).toHaveProperty('clearAll')
  })

  it('queue starts empty', () => {
    const upload = useUpload()
    expect(upload.queue.value).toEqual([])
    expect(upload.activeCount.value).toBe(0)
    expect(upload.isProcessing.value).toBe(false)
  })

  it('addFile adds file to queue', async () => {
    const upload = useUpload({ maxConcurrent: 0 }) // Prevent auto-processing
    const id = await upload.addFile(mockFile)
    expect(id).toBeDefined()
    expect(upload.queue.value).toHaveLength(1)
    const item = getQueueItem(upload.queue.value)
    expect(item.file).toBe(mockFile)
    expect(item.status).toBe('queued')
  })

  it('addFile throws for non-audio files', async () => {
    const upload = useUpload({ maxConcurrent: 0 })
    const textFile = new File(['test'], 'test.txt', { type: 'text/plain' })
    await expect(upload.addFile(textFile)).rejects.toThrow('Unsupported file type')
  })

  it('addFile accepts audio files with valid extensions', async () => {
    const upload = useUpload({ maxConcurrent: 0 })
    const flacFile = new File(['test'], 'test.flac', { type: 'audio/flac' })
    const id = await upload.addFile(flacFile)
    expect(id).toBeDefined()
    expect(upload.queue.value).toHaveLength(1)
  })

  it('removeFile removes completed file', async () => {
    const upload = useUpload({ maxConcurrent: 0 })
    const id = await upload.addFile(mockFile)
    getQueueItem(upload.queue.value).status = 'done'
    const result = upload.removeFile(id)
    expect(result).toBe(true)
    expect(upload.queue.value).toHaveLength(0)
  })

  it('removeFile returns false for uploading file', async () => {
    const upload = useUpload({ maxConcurrent: 0 })
    const id = await upload.addFile(mockFile)
    getQueueItem(upload.queue.value).status = 'uploading'
    const result = upload.removeFile(id)
    expect(result).toBe(false)
    expect(upload.queue.value).toHaveLength(1)
  })

  it('clearCompleted removes done files', async () => {
    const upload = useUpload({ maxConcurrent: 0 })
    await upload.addFile(mockFile)
    const id2 = await upload.addFile(mockFile)
    getQueueItem(upload.queue.value, 0).status = 'done'
    getQueueItem(upload.queue.value, 1).status = 'uploading'
    upload.clearCompleted()
    expect(upload.queue.value).toHaveLength(1)
    expect(getQueueItem(upload.queue.value).id).toBe(id2)
  })

  it('clearAll empties queue', async () => {
    const upload = useUpload({ maxConcurrent: 0 })
    await upload.addFile(mockFile)
    await upload.addFile(mockFile)
    upload.clearAll()
    expect(upload.queue.value).toHaveLength(0)
  })

  it('retryFile resets error file to queued', async () => {
    const upload = useUpload({ maxConcurrent: 0 })
    const id = await upload.addFile(mockFile)
    const item = getQueueItem(upload.queue.value)
    item.status = 'error'
    item.error = 'Test error'
    upload.retryFile(id)
    const retried = getQueueItem(upload.queue.value)
    expect(retried.status).toBe('queued')
    expect(retried.error).toBeUndefined()
  })

  it('retryFile does nothing for non-error file', async () => {
    const upload = useUpload({ maxConcurrent: 0 })
    const id = await upload.addFile(mockFile)
    getQueueItem(upload.queue.value).status = 'done'
    upload.retryFile(id)
    expect(getQueueItem(upload.queue.value).status).toBe('done')
  })
})