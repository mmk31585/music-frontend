import { computed, ref } from 'vue'

import type {
  CreateFeaturedRequest,
  FeaturedFilter,
  FeaturedListItem,
  FeaturedStatus,
  UpdateFeaturedRequest,
} from '@/services/api/featured'

import { useFeaturedApi } from '@/services/api/featured'
import { translateMessage } from '@/utils/message-translations'

export type DerivedFeaturedStatus = 'expired' | 'scheduled' | FeaturedStatus

export const FEATURED_TITLE_MAX = 120
export const FEATURED_DESC_MAX = 400
export const FEATURED_PRIORITY_MIN = 0
export const FEATURED_PRIORITY_MAX = 1000

const TEHRAN_OFFSET_MINUTES = 3 * 60 + 30 // Asia/Tehran = UTC+3:30

/**
 * Compute the derived status chip for a featured item.
 * Status is computed relative to server time (approximated via client time offset).
 */
export function computeFeaturedStatus(item: FeaturedListItem): DerivedFeaturedStatus {
  if (item.status === 'disabled') return 'disabled'
  if (item.status === 'draft') return 'draft'

  if (item.status === 'published') {
    const now = new Date()
    const startAt = item.start_at ? new Date(item.start_at) : null
    const endAt = item.end_at ? new Date(item.end_at) : null

    if (endAt && endAt <= now) return 'expired'
    if (startAt && startAt > now) return 'scheduled'
    return 'published' // live
  }

  return item.status
}

/** Display label for a featured status in Persian. */
export function featuredStatusLabel(status: DerivedFeaturedStatus): string {
  const labels: Record<DerivedFeaturedStatus, string> = {
    disabled: 'غیرفعال',
    draft: 'پیش‌نویس',
    expired: 'منقضی شده',
    published: 'فعال',
    scheduled: 'برنامه‌ریزی شده',
  }
  return labels[status] ?? status
}

/** Status color variant for chips. */
export function featuredStatusVariant(status: DerivedFeaturedStatus): string {
  const variants: Record<DerivedFeaturedStatus, string> = {
    disabled: 'danger',
    draft: 'info',
    expired: 'secondary',
    published: 'success',
    scheduled: 'warning',
  }
  return variants[status] ?? 'secondary'
}

/**
 * Format a date for display in Asia/Tehran timezone with Persian digits.
 */
export function formatTehranDate(utcIso: null | string | undefined): null | string {
  if (!utcIso) return null
  const local = toTehranLocal(utcIso)
  if (!local) return null
  // Display as YYYY/MM/DD HH:mm in Persian digits
  const [datePart, timePart] = local.split('T')
  if (!datePart || !timePart) return null
  const [year, month, day] = datePart.split('-')
  const [hour, minute] = timePart.split(':')
  if (!year || !month || !day || !hour || !minute) return null
  const toPersian = (n: string) =>
    [...n].map((c) => (c >= '0' && c <= '9' ? String.fromCharCode(c.charCodeAt(0) + 1728) : c)).join('')
  return `${toPersian(year)}/${toPersian(month)}/${toPersian(day)} ${toPersian(hour)}:${toPersian(minute)}`
}

/** Count runes (characters) in a string. */
export function runeCount(str: string): number {
  return [...str].length
}

/**
 * Convert a UTC ISO string to Asia/Tehran local ISO string for display.
 * Tehran is UTC+3:30. We approximate as UTC+3 for simplicity.
 */
export function toTehranLocal(utcIso: null | string | undefined): null | string {
  if (!utcIso) return null
  const d = new Date(utcIso)
  if (Number.isNaN(d.getTime())) return null
  // Apply +3:30 offset
  const tehranMs = d.getTime() + TEHRAN_OFFSET_MINUTES * 60 * 1000
  const tehran = new Date(tehranMs)
  return tehran.toISOString().slice(0, 16) // YYYY-MM-DDTHH:mm
}

/**
 * Convert a Tehran local ISO string back to UTC for API submission.
 */
export function toUtcIso(tehranLocal: null | string | undefined): null | string {
  if (!tehranLocal) return null
  // Validate ISO datetime-local format: YYYY-MM-DDTHH:mm
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(tehranLocal)) return null
  // Parse explicitly as UTC so result is independent of browser local timezone.
  const d = new Date(`${tehranLocal}:00Z`)
  const time = d.getTime()
  if (Number.isNaN(time)) return null
  // Subtract Asia/Tehran +3:30 offset to get UTC timestamp.
  const utcMs = time - TEHRAN_OFFSET_MINUTES * 60 * 1000
  const utc = new Date(utcMs)
  if (Number.isNaN(utc.getTime())) return null
  return utc.toISOString()
}

export function useAdminFeatured() {
  const api = useFeaturedApi()

  const items = ref<FeaturedListItem[]>([])
  const total = ref(0)
  const limit = ref(20)
  const offset = ref(0)
  const loading = ref(false)
  const saving = ref(false)
  const deleting = ref(false)
  const error = ref<null | string>(null)

  const filter = ref<FeaturedFilter>({
    expired: undefined,
    live: undefined,
    search: '',
    status: 'all',
  })

  async function fetchFeatured() {
    loading.value = true
    error.value = null
    try {
      const response = await api.listFeatured({
        expired: filter.value.expired,
        limit: limit.value,
        live: filter.value.live,
        offset: offset.value,
        search: filter.value.search || undefined,
        status: filter.value.status === 'all' ? undefined : filter.value.status,
      })
      items.value = response.items
      total.value = response.total
      limit.value = response.limit
      offset.value = response.offset
      return response
    } catch (err: unknown) {
      error.value = getErrorMessage(err, 'خطا در بارگذاری لیست')
      throw err
    } finally {
      loading.value = false
    }
  }

  async function createFeatured(payload: CreateFeaturedRequest) {
    saving.value = true
    error.value = null
    try {
      const created = await api.createFeatured(payload)
      const normalized: FeaturedListItem = {
        ...created,
        description: created.description ?? payload.description ?? null,
        is_expired: false,
        is_live: false,
        status: created.status ?? payload.status ?? 'draft',
        track_id: created.track_id ?? payload.track_id,
      }
      items.value.unshift(normalized)
      total.value += 1
      return normalized
    } catch (err: unknown) {
      error.value = getErrorMessage(err, 'خطا در ساخت مورد ویژه')
      throw err
    } finally {
      saving.value = false
    }
  }

  async function updateFeatured(id: string, payload: UpdateFeaturedRequest) {
    saving.value = true
    error.value = null
    try {
      const updated = await api.updateFeatured(id, payload)
      items.value = items.value.map((item) =>
        item.featured_id === id
          ? {
              ...item,
              ...updated,
              description: updated.description ?? payload.description ?? item.description ?? null,
              status: updated.status ?? payload.status ?? item.status,
            }
          : item,
      )
      return updated
    } catch (err: unknown) {
      error.value = getErrorMessage(err, 'خطا در به‌روزرسانی مورد ویژه')
      throw err
    } finally {
      saving.value = false
    }
  }

  async function deleteFeatured(id: string) {
    deleting.value = true
    error.value = null
    try {
      await api.deleteFeatured(id)
      items.value = items.value.filter((item) => item.featured_id !== id)
      total.value = Math.max(0, total.value - 1)
    } catch (err: unknown) {
      error.value = getErrorMessage(err, 'خطا در حذف مورد ویژه')
      throw err
    } finally {
      deleting.value = false
    }
  }

  function setFilter(newFilter: Partial<FeaturedFilter>) {
    filter.value = { ...filter.value, ...newFilter }
    offset.value = 0
  }

  function setPage(page: number) {
    offset.value = (page - 1) * limit.value
  }

  const derivedItems = computed(() =>
    items.value.map((item) => ({
      ...item,
      derived_status: computeFeaturedStatus(item),
      derived_status_label: featuredStatusLabel(computeFeaturedStatus(item)),
      derived_status_variant: featuredStatusVariant(computeFeaturedStatus(item)),
      end_at_tehran: toTehranLocal(item.end_at ?? null),
      start_at_tehran: toTehranLocal(item.start_at ?? null),
    })),
  )

  const titleRuneRemaining = computed(() => FEATURED_TITLE_MAX - runeCount(''))
  const descRuneRemaining = computed(() => FEATURED_DESC_MAX - runeCount(''))

  return {
    // Helpers
    computeFeaturedStatus,
    createFeatured,
    deleteFeatured,
    deleting,
    descRuneRemaining,
    error,
    FEATURED_DESC_MAX,
    FEATURED_PRIORITY_MAX,
    FEATURED_PRIORITY_MIN,
    // Computed
    FEATURED_TITLE_MAX,

    featuredStatusLabel,
    featuredStatusVariant,
    // Actions
    fetchFeatured,
    filter,
    formatTehranDate,
    // State
    items: derivedItems,

    limit,
    loading,
    offset,
    rawItems: items,
    runeCount,
    saving,

    setFilter,
    setPage,
    titleRuneRemaining,
    total,
    toTehranLocal,
    toUtcIso,
    updateFeatured,
  }
}

function getErrorMessage(err: unknown, fallback: string): string {
  const message =
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
        ? err.message
        : null
  return translateMessage(message ?? fallback) ?? fallback
}
