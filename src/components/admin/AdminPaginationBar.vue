<template>
  <div
    v-if="totalItems > 0"
    class="border-border-subtle bg-surface-1/40 flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
  >
    <!-- Summary + Page Size -->
    <div class="flex flex-wrap items-center gap-3 text-xs text-tertiary">
      <span class="tabular-nums">
        نمایش {{ toPersianDigits(rangeStart) }} تا {{ toPersianDigits(rangeEnd) }} از
        {{ toPersianDigits(totalItems) }} مورد
      </span>

      <label class="flex items-center gap-1.5">
        <span>تعداد در صفحه:</span>
        <select
          :value="pageSize"
          aria-label="تعداد در صفحه"
          class="border-border-default bg-surface-2 text-primary focus:border-accent rounded-lg border px-2 py-1 text-xs outline-none"
          @change="onPageSizeChange"
        >
          <option v-for="size in pageSizeOptions" :key="size" :value="size">
            {{ toPersianDigits(size) }}
          </option>
        </select>
      </label>
    </div>

    <!-- Page Controls -->
    <nav
      v-if="totalPages > 1"
      aria-label="صفحه‌بندی"
      class="flex items-center justify-end gap-1"
    >
      <button
        type="button"
        :disabled="currentPage <= 1"
        aria-label="صفحه قبلی"
        class="border-border-default bg-surface-2 text-secondary hover:bg-surface-hover hover:text-primary flex min-h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40"
        @click="emit('update:currentPage', currentPage - 1)"
      >
        <ChevronRight aria-hidden="true" class="h-4 w-4" />
      </button>

      <template v-for="(item, idx) in visiblePageNumbers" :key="`${item}-${idx}`">
        <span v-if="item === '...'" class="text-tertiary px-1.5 text-xs select-none">…</span>
        <button
          v-else
          type="button"
          :aria-current="item === currentPage ? 'page' : undefined"
          :class="[
            'flex min-h-9 min-w-9 items-center justify-center rounded-lg border px-2.5 text-xs font-medium tabular-nums transition-colors',
            item === currentPage
              ? 'border-accent bg-accent text-accent-text'
              : 'border-border-default bg-surface-2 text-secondary hover:bg-surface-hover hover:text-primary',
          ]"
          @click="emit('update:currentPage', item as number)"
        >
          {{ toPersianDigits(item) }}
        </button>
      </template>

      <button
        type="button"
        :disabled="currentPage >= totalPages"
        aria-label="صفحه بعدی"
        class="border-border-default bg-surface-2 text-secondary hover:bg-surface-hover hover:text-primary flex min-h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40"
        @click="emit('update:currentPage', currentPage + 1)"
      >
        <ChevronLeft aria-hidden="true" class="h-4 w-4" />
      </button>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { computed } from 'vue'

import { toPersianDigits } from '@/utils/persian'

const props = withDefaults(
  defineProps<{
    currentPage: number
    pageSize: number
    pageSizeOptions?: number[]
    rangeEnd: number
    rangeStart: number
    totalItems: number
    totalPages: number
  }>(),
  {
    pageSizeOptions: () => [10, 20, 50, 100],
  },
)

const emit = defineEmits<{
  'update:currentPage': [page: number]
  'update:pageSize': [size: number]
}>()

const visiblePageNumbers = computed(() => {
  const total = props.totalPages
  const current = props.currentPage
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }

  const pages: Array<number | string> = [1]
  if (current > 3) pages.push('...')

  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let p = start; p <= end; p++) {
    pages.push(p)
  }

  if (current < total - 2) pages.push('...')
  pages.push(total)
  return pages
})

function onPageSizeChange(e: Event) {
  const target = e.target as HTMLSelectElement
  const next = Number(target.value)
  if (Number.isFinite(next) && next > 0) {
    emit('update:pageSize', next)
    emit('update:currentPage', 1)
  }
}
</script>
