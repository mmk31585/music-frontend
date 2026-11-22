import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { UserAccess } from '@/services/api/permissions/types'

import { usePermissionsApi } from '@/services/api/permissions'

export const usePermissionsStore = defineStore('permissions', () => {
  const access = ref<null | UserAccess>(null)
  const loading = ref(false)
  const error = ref<null | string>(null)

  const roleSlug = computed(() => access.value?.roleSlug ?? null)
  const roleLevel = computed(() => access.value?.roleLevel ?? 0)
  const permissions = computed(() => access.value?.permissions ?? [])

  const hasPermission = computed(() => (slug: string) => permissions.value.includes(slug))
  const hasAnyPermission = computed(
    () =>
      (...slugs: string[]) =>
        slugs.some((s) => permissions.value.includes(s)),
  )

  const isAtLeast = computed(() => (minLevel: number) => roleLevel.value >= minLevel)

  async function fetchMyAccess() {
    loading.value = true
    error.value = null
    try {
      access.value = await usePermissionsApi().getMyAccess()
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to fetch permissions'
      access.value = null
    } finally {
      loading.value = false
    }
  }

  function $reset() {
    access.value = null
    loading.value = false
    error.value = null
  }

  return {
    $reset,
    access,
    error,
    fetchMyAccess,
    hasAnyPermission,
    hasPermission,
    isAtLeast,
    loading,
    permissions,
    roleLevel,
    roleSlug,
  }
})
