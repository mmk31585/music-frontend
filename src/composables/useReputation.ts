import { computed, ref } from 'vue'

import type { ReputationSummary } from '@/services/api/reputation/types'

import { usePermissionsApi } from '@/services/api/permissions'
import { useReputationApi } from '@/services/api/reputation'

export function useReputation(userId?: number | string) {
  const resolvedId = computed(() => (userId != null ? String(userId) : undefined))
  const summary = ref<null | ReputationSummary>(null)
  const loading = ref(false)
  const error = ref<unknown>(null)

  const tier = computed(() => summary.value?.tier ?? 'newcomer')
  const tierLabel = computed(() => summary.value?.tierLabel ?? 'Newcomer')
  const trustScore = computed(() => summary.value?.trustScore ?? 0)
  const acceptedContributions = computed(() => summary.value?.acceptedContributions ?? 0)
  const uploadSlots = computed(() => summary.value?.uploadSlots ?? 0)
  const canAutoPublish = computed(() => summary.value?.autoPublish ?? false)
  const canReview = computed(() => summary.value?.canReview ?? false)

  async function fetchReputation() {
    const id = resolvedId.value
    if (!id) return
    loading.value = true
    error.value = null
    try {
      summary.value = await useReputationApi().getUserReputation(id)
    } catch (err) {
      error.value = err
      summary.value = null
    } finally {
      loading.value = false
    }
  }

  async function checkCanUpload(): Promise<boolean> {
    try {
      const access = await usePermissionsApi().getMyAccess()
      return access.permissions.includes('upload_track')
    } catch {
      return false
    }
  }

  return {
    acceptedContributions,
    canAutoPublish,
    canReview,
    checkCanUpload,
    error,
    fetchReputation,
    loading,
    summary,
    tier,
    tierLabel,
    trustScore,
    uploadSlots,
  }
}
