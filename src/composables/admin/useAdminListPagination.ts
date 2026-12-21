import type { Ref } from 'vue'

import { computed, ref, watch } from 'vue'

export type PaginationParams = {
  limit: number
  offset: number
}

/**
 * Fetches all pages from a limit/offset admin endpoint until a partial page
 * is returned or `maxPages` is reached.
 */
export async function fetchAllPages<T>(
  fetcher: (params: PaginationParams) => Promise<T[]>,
  pageSize = 100,
  maxPages = 50,
): Promise<T[]> {
  const all: T[] = []
  let offset = 0

  for (let page = 0; page < maxPages; page++) {
    const batch = await fetcher({ limit: pageSize, offset })
    if (!Array.isArray(batch) || batch.length === 0) break
    all.push(...batch)
    if (batch.length < pageSize) break
    offset += pageSize
  }

  return all
}

export function useListPagination<T>(items: Ref<T[]>, defaultPageSize = 20) {
  const currentPage = ref(1)
  const pageSize = ref(defaultPageSize)

  const totalItems = computed(() => items.value.length)
  const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / pageSize.value)))

  watch([totalPages, pageSize], () => {
    if (currentPage.value > totalPages.value) {
      currentPage.value = totalPages.value
    }
    if (currentPage.value < 1) {
      currentPage.value = 1
    }
  })

  const paginatedItems = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value
    return items.value.slice(start, start + pageSize.value)
  })

  const rangeStart = computed(() => {
    if (totalItems.value === 0) return 0
    return (currentPage.value - 1) * pageSize.value + 1
  })

  const rangeEnd = computed(() => {
    return Math.min(totalItems.value, currentPage.value * pageSize.value)
  })

  function goToPage(page: number) {
    currentPage.value = Math.min(Math.max(1, page), totalPages.value)
  }

  return {
    currentPage,
    goToPage,
    pageSize,
    paginatedItems,
    rangeEnd,
    rangeStart,
    totalItems,
    totalPages,
  }
}

export function useMultiSelect<T extends { id: number | string }>(visibleItems: Ref<T[]>) {
  const selectedIds = ref<Set<string>>(new Set())

  const selectedCount = computed(() => selectedIds.value.size)

  const isAllVisibleSelected = computed(() => {
    if (visibleItems.value.length === 0) return false
    return visibleItems.value.every((item) => selectedIds.value.has(String(item.id)))
  })

  const isSomeVisibleSelected = computed(() => {
    if (visibleItems.value.length === 0) return false
    const some = visibleItems.value.some((item) => selectedIds.value.has(String(item.id)))
    return some && !isAllVisibleSelected.value
  })

  function isSelected(id: number | string): boolean {
    return selectedIds.value.has(String(id))
  }

  function toggleItem(id: number | string) {
    const key = String(id)
    const next = new Set(selectedIds.value)
    if (next.has(key)) {
      next.delete(key)
    } else {
      next.add(key)
    }
    selectedIds.value = next
  }

  function toggleAllVisible() {
    const next = new Set(selectedIds.value)
    if (isAllVisibleSelected.value) {
      for (const item of visibleItems.value) {
        next.delete(String(item.id))
      }
    } else {
      for (const item of visibleItems.value) {
        next.add(String(item.id))
      }
    }
    selectedIds.value = next
  }

  function clearSelection() {
    selectedIds.value = new Set()
  }

  return {
    clearSelection,
    isAllVisibleSelected,
    isSelected,
    isSomeVisibleSelected,
    selectedCount,
    selectedIds,
    toggleAllVisible,
    toggleItem,
  }
}
