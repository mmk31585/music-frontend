import { useRequest } from '@/composables/useRequest'

import {
  type CoUploader,
  CoUploaderSchema,
  type Draft,
  DraftSchema,
  type UploadedFile,
  type UploadSlotStatus,
  UploadSlotStatusSchema,
} from './types'

export const useUploadsApi = () => {
  const createDraft = async (filename: string, clubId?: number) => {
    return useRequest<Draft>(
      '/uploads/drafts',
      { data: { clubId, filename }, method: 'POST' },
      { schema: DraftSchema, silent: false },
    )
  }

  const uploadDraftFile = async (
    draftId: string,
    file: File,
    coverFile?: File,
    onProgress?: (progress: number) => void,
  ) => {
    const form = new FormData()
    form.append('audio', file)
    if (coverFile) {
      form.append('cover', coverFile)
    }
    return useRequest<UploadedFile>(
      `/uploads/drafts/${draftId}/file`,
      {
        data: form,
        method: 'POST',
        ...(onProgress ? { onUploadProgress: (e) => onProgress(e.loaded / (e.total || 1)) } : {}),
      },
      { silent: false },
    )
  }

  const discardDraft = async (draftId: string) => {
    return useRequest<void>(
      `/uploads/drafts/${draftId}`,
      { method: 'DELETE' },
      { silent: false },
    )
  }

  const getMyDrafts = async (limit = 20, offset = 0) => {
    return useRequest<Draft>(
      `/uploads/drafts/mine?limit=${limit}&offset=${offset}`,
      { method: 'GET' },
      { schema: DraftSchema, silent: true },
    )
  }

  const getDraft = async (draftId: string) => {
    return useRequest<Draft>(
      `/uploads/drafts/${draftId}`,
      { method: 'GET' },
      { schema: DraftSchema },
    )
  }

  const getUploadSlots = async () => {
    return useRequest<UploadSlotStatus>(
      '/uploads/slots',
      { method: 'GET' },
      { schema: UploadSlotStatusSchema },
    )
  }

  const getCoUploaders = async (trackId: number) => {
    return useRequest<CoUploader>(
      `/tracks/${trackId}/co-uploaders`,
      { method: 'GET' },
      { schema: CoUploaderSchema, silent: true },
    )
  }

  const addCoUploader = async (
    trackId: number,
    data: { contributionType?: string; role: string; userId: string; xpSharePercent: number },
  ) => {
    return useRequest<CoUploader>(
      `/uploads/co-uploaders/${trackId}`,
      { data, method: 'POST' },
      { schema: CoUploaderSchema, silent: false },
    )
  }

  const removeCoUploader = async (trackId: number, userId: string) => {
    return useRequest<void>(
      `/uploads/co-uploaders/${trackId}/${userId}`,
      { method: 'DELETE' },
      { silent: false },
    )
  }

  const listPendingDrafts = async (source?: string, limit = 20, offset = 0) => {
    const params = new URLSearchParams()
    if (source) params.set('source', source)
    params.set('limit', String(limit))
    params.set('offset', String(offset))
    return useRequest<Draft, true>(
      `/uploads/review?${params.toString()}`,
      { method: 'GET' },
      { schema: DraftSchema, silent: true },
    )
  }

  const reviewDraft = async (draftId: string, action: 'accept' | 'reject', notes?: string) => {
    return useRequest<any>(
      `/uploads/review/${draftId}`,
      { data: { action, notes }, method: 'POST' },
      { silent: false },
    )
  }

  return {
    addCoUploader,
    createDraft,
    discardDraft,
    getCoUploaders,
    getDraft,
    getMyDrafts,
    getUploadSlots,
    listPendingDrafts,
    removeCoUploader,
    reviewDraft,
    uploadDraftFile,
  }
}
