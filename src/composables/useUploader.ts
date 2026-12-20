import { ref } from 'vue'

import type { Draft, UploadSlotStatus } from '@/services/api/uploads/types'

import { useReputationApi } from '@/services/api/reputation'
import { useUploadsApi } from '@/services/api/uploads'

export function useUploader() {
  const drafts = ref<Draft[]>([])
  const slots = ref<null | UploadSlotStatus>(null)
  const loading = ref(false)

  async function fetchMyDrafts() {
    loading.value = true
    try {
      const result = await useUploadsApi().getMyDrafts()
      if (Array.isArray(result)) {
        drafts.value = result
      } else if (result && typeof result === 'object' && 'items' in result) {
        drafts.value = (result as any).items ?? []
      } else {
        drafts.value = result ? [result] : []
      }
    } finally {
      loading.value = false
    }
  }

  async function fetchSlots() {
    try {
      slots.value = await useUploadsApi().getUploadSlots()
    } catch {
      slots.value = { available: false, max: 0, used: 0 }
    }
  }

  async function submitUpload(
    filename: string,
    file?: File,
    coverFile?: File,
    clubId?: number,
  ): Promise<Draft | null> {
    const draft = await useUploadsApi().createDraft(filename, clubId)
    if (file && draft?.id) {
      const uploaded = await useUploadsApi().uploadDraftFile(draft.id, file, coverFile)
      if (uploaded && typeof uploaded === 'object') {
        const cover = {
          coverSize: uploaded.coverSize ?? null,
          coverUrl: uploaded.coverUrl ?? null,
          imageHeight: uploaded.imageHeight ?? null,
          imageWidth: uploaded.imageWidth ?? null,
        }
        // Persist cover info on the draft state so the UI can reflect it immediately.
        const idx = drafts.value.findIndex((d) => d.id === draft.id)
        const existing = drafts.value[idx]
        if (existing) {
          drafts.value[idx] = { ...existing, ...cover }
        } else {
          drafts.value.push({ ...draft, ...cover })
        }
      }
    }
    await fetchSlots()
    await fetchMyDrafts()
    return draft
  }

  async function canUserUpload(userId: string): Promise<boolean> {
    try {
      const rep = await useReputationApi().getUserReputation(userId)
      return rep.uploadSlots > 0
    } catch {
      return false
    }
  }

  return {
    canUserUpload,
    drafts,
    fetchMyDrafts,
    fetchSlots,
    loading,
    slots,
    submitUpload,
  }
}
