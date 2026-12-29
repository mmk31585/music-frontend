<template>
  <div v-if="items.length > 0" class="mt-4 space-y-2.5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <p class="text-secondary font-semibold">
          صف بارگذاری:
          <span class="text-primary tabular-nums">{{ toPersianDigits(completedCount) }}</span>
          از
          <span class="text-primary tabular-nums">{{ toPersianDigits(items.length) }}</span>
        </p>
        <span
          v-if="duplicateCount > 0"
          class="bg-warning-subtle text-warning rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums"
        >
          {{ toPersianDigits(duplicateCount) }} تکراری
        </span>
        <span
          v-if="errorCount > 0"
          class="bg-danger-subtle text-danger rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums"
        >
          {{ toPersianDigits(errorCount) }} خطا
        </span>
        <span
          v-if="canceledCount > 0"
          class="bg-surface-2 text-tertiary rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums"
        >
          {{ toPersianDigits(canceledCount) }} لغو‌شده
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <Button
          v-if="uploading"
          class="text-danger! hover:bg-danger-subtle! min-h-8! rounded-lg! px-2.5! text-xs! motion-reduce:transition-none"
          icon="pi pi-times"
          label="لغو همه"
          severity="danger"
          size="small"
          text
          type="button"
          @click="emit('cancelAll')"
        />
        <Button
          v-if="!uploading && retryableCount > 0"
          class="min-h-8! rounded-lg! px-3! text-xs! motion-reduce:transition-none"
          icon="pi pi-refresh"
          :label="`تلاش مجدد (${toPersianDigits(retryableCount)})`"
          outlined
          severity="warn"
          size="small"
          type="button"
          @click="emit('retryFailed')"
        />
        <Button
          v-if="firstReadyDraftId"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-8! rounded-lg! border-0! px-3! text-xs! font-semibold! motion-reduce:transition-none"
          icon="pi pi-arrow-left"
          icon-pos="right"
          label="شروع بررسی"
          size="small"
          type="button"
          @click="emit('reviewFirst')"
        />
        <Button
          v-if="!uploading"
          class="text-tertiary! hover:text-primary! min-h-8! rounded-lg! px-2.5! text-xs! motion-reduce:transition-none"
          icon="pi pi-trash"
          label="پاک کردن صف"
          severity="secondary"
          size="small"
          text
          type="button"
          @click="emit('clear')"
        />
      </div>
    </div>

    <div v-if="items.length > 1" class="bg-surface-2 h-1.5 w-full overflow-hidden rounded-full">
      <div
        class="bg-accent h-full rounded-full transition-[width] duration-200 motion-reduce:transition-none"
        :style="{ width: `${batchPercent}%` }"
      />
    </div>

    <ul
      aria-label="فایل‌های در صف بارگذاری"
      class="border-border-subtle bg-surface-1/70 max-h-80 divide-y divide-white/5 overflow-y-auto rounded-xl border"
    >
      <li
        v-for="item in items"
        :key="item.localId"
        class="flex flex-col gap-2 px-3 py-2.5 transition-colors hover:bg-surface-hover/30 motion-reduce:transition-none"
      >
        <div class="flex flex-wrap items-center gap-2.5">
          <!-- Local audio preview play/pause -->
          <button
            :aria-label="
              isItemPlaying(previewKey(item))
                ? `توقف پیش‌نمایش ${item.file.name}`
                : `پخش پیش‌نمایش ${item.file.name}`
            "
            :disabled="!item.previewUrl"
            class="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
            :class="
              isItemPlaying(previewKey(item))
                ? 'border-accent bg-accent text-accent-text'
                : 'border-border-default bg-surface-2 text-secondary hover:border-accent/50 hover:text-primary'
            "
            type="button"
            @click="emit('togglePreview', item)"
          >
            <Loader2
              v-if="isItemLoading(previewKey(item))"
              aria-hidden="true"
              class="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
            />
            <Pause v-else-if="isItemPlaying(previewKey(item))" aria-hidden="true" class="h-3.5 w-3.5" />
            <Play v-else aria-hidden="true" class="ms-0.5 h-3.5 w-3.5" />
          </button>

          <!-- File name & metadata -->
          <div class="min-w-0 flex-1">
            <p class="text-primary truncate text-xs font-medium" dir="auto">
              {{ item.file.name }}
            </p>
            <div class="text-tertiary mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] tabular-nums">
              <span v-if="item.status === 'uploading' || item.status === 'retrying'">
                {{ formatMB(item.loadedBytes) }} / {{ formatMB(item.totalBytes || item.file.size) }} مگابایت
                ({{ toPersianDigits(item.progress) }}٪)
              </span>
              <span v-else>
                {{ formatMB(item.file.size) }} مگابایت
              </span>
              <span v-if="item.status === 'uploading' && item.speedBytesPerSec > 0" class="text-accent">
                {{ formatSpeedMBps(item.speedBytesPerSec) }}
              </span>
              <span v-if="item.duplicate?.existingTitle" class="text-warning truncate" dir="auto">
                موجود: {{ item.duplicate.existingTitle }}
              </span>
            </div>
          </div>

          <!-- Status badge -->
          <Badge
            :severity="statusSeverity(item.status)"
            :value="statusLabel(item)"
            class="shrink-0 text-[10px]!"
          />

          <!-- Per-track atomic actions -->
          <div class="flex shrink-0 items-center gap-1">
            <!-- Cancel active or queued item -->
            <Button
              v-if="item.status === 'queued' || item.status === 'checking' || item.status === 'uploading' || item.status === 'retrying'"
              :aria-label="`لغو بارگذاری ${item.file.name}`"
              class="text-danger! hover:bg-danger-subtle! min-h-7! rounded-lg! px-2! text-[11px]! motion-reduce:transition-none"
              icon="pi pi-times"
              label="لغو"
              severity="danger"
              size="small"
              text
              type="button"
              @click="emit('cancelItem', item)"
            />

            <!-- Duplicate actions -->
            <template v-if="item.status === 'duplicate'">
              <Button
                v-if="item.duplicate?.existingId"
                class="min-h-7! rounded-lg! px-2! text-[11px]! motion-reduce:transition-none"
                icon="pi pi-external-link"
                label="مشاهده ترک موجود"
                outlined
                severity="warn"
                size="small"
                type="button"
                @click="emit('viewExisting', item)"
              />
              <Button
                v-if="item.duplicate && !item.duplicate.hard && !uploading"
                class="min-h-7! rounded-lg! px-2! text-[11px]! motion-reduce:transition-none"
                label="آپلود"
                outlined
                severity="secondary"
                size="small"
                type="button"
                @click="emit('forceUpload', item)"
              />
              <Button
                class="text-tertiary! hover:text-primary! min-h-7! rounded-lg! px-2! text-[11px]! motion-reduce:transition-none"
                label="رد کردن"
                severity="secondary"
                size="small"
                text
                type="button"
                @click="emit('skipItem', item)"
              />
            </template>

            <!-- Retry single failed or canceled item -->
            <Button
              v-if="!uploading && (item.status === 'error' || item.status === 'canceled')"
              class="min-h-7! rounded-lg! px-2.5! text-[11px]! motion-reduce:transition-none"
              icon="pi pi-refresh"
              label="تلاش مجدد"
              outlined
              severity="warn"
              size="small"
              type="button"
              @click="emit('retryItem', item)"
            />

            <!-- Review shortcut -->
            <Button
              v-if="item.draftId && (item.status === 'done' || item.status === 'processing')"
              class="bg-info-subtle! text-info! border-info/25! hover:bg-info/20! min-h-7! rounded-lg! border! px-2.5! text-[11px]! motion-reduce:transition-none"
              icon="pi pi-eye"
              label="بررسی"
              severity="info"
              size="small"
              type="button"
              @click="emit('reviewItem', item)"
            />

            <!-- Remove finished/skipped/error/canceled item -->
            <button
              v-if="item.status === 'done' || item.status === 'skipped' || item.status === 'error' || item.status === 'canceled'"
              :aria-label="`حذف ${item.file.name} از صف`"
              class="text-tertiary hover:bg-surface-hover hover:text-primary flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 motion-reduce:transition-none"
              type="button"
              @click="emit('removeItem', item)"
            >
              <X aria-hidden="true" class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <!-- Stage micro-indicator & progress bar -->
        <div
          v-if="item.status === 'checking' || item.status === 'uploading' || item.status === 'retrying' || item.status === 'processing' || item.status === 'done'"
          class="space-y-1 ps-10"
        >
          <div class="flex items-center gap-1.5 text-[10px]">
            <template v-for="(stage, idx) in stageSteps" :key="stage.key">
              <span
                class="font-medium transition-colors motion-reduce:transition-none"
                :class="stageTextClass(item.status, idx)"
              >
                {{ stage.label }}
              </span>
              <span v-if="idx < stageSteps.length - 1" aria-hidden="true" class="text-tertiary/40">←</span>
            </template>
          </div>
          <div
            v-if="item.status === 'uploading' || item.status === 'retrying' || item.status === 'checking' || item.status === 'processing'"
            class="bg-surface-2 h-1.5 w-full overflow-hidden rounded-full"
          >
            <div
              class="h-full rounded-full transition-[width] duration-150 motion-reduce:transition-none"
              :class="[
                item.status === 'processing' ? 'bg-info animate-pulse motion-reduce:animate-none' : item.status === 'checking' ? 'bg-warning animate-pulse motion-reduce:animate-none' : 'bg-accent',
              ]"
              :style="{ width: `${barWidth(item)}%` }"
            />
          </div>
        </div>

        <p v-if="item.error" class="ps-10 text-[11px] leading-relaxed" :class="item.status === 'duplicate' ? 'text-warning' : 'text-danger'">
          {{ item.error }}
        </p>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { Loader2, Pause, Play, X } from 'lucide-vue-next'
import { computed } from 'vue'

import type { DuplicateMatch } from '@/utils/ingestionUpload'

import { useSharedAudioPreview } from '@/composables/admin/useSharedAudioPreview'
import { formatMB, formatSpeedMBps } from '@/utils/ingestionUpload'
import { toPersianDigits } from '@/utils/persian'

export interface IngestionQueueItem {
  draftId?: string
  duplicate?: DuplicateMatch
  error?: string
  file: File
  loadedBytes: number
  localId: string
  previewUrl: null | string
  progress: number
  retryCount: number
  sha256?: null | string
  speedBytesPerSec: number
  status: QueueItemStatus
  totalBytes: number
}

export type QueueItemStatus =
  | 'canceled'
  | 'checking'
  | 'done'
  | 'duplicate'
  | 'error'
  | 'processing'
  | 'queued'
  | 'retrying'
  | 'skipped'
  | 'uploading'

const props = defineProps<{
  items: IngestionQueueItem[]
  maxRetries: number
  uploading: boolean
}>()

const emit = defineEmits<{
  cancelAll: []
  cancelItem: [item: IngestionQueueItem]
  clear: []
  forceUpload: [item: IngestionQueueItem]
  removeItem: [item: IngestionQueueItem]
  retryFailed: []
  retryItem: [item: IngestionQueueItem]
  reviewFirst: []
  reviewItem: [item: IngestionQueueItem]
  skipItem: [item: IngestionQueueItem]
  togglePreview: [item: IngestionQueueItem]
  viewExisting: [item: IngestionQueueItem]
}>()

const { isItemLoading, isItemPlaying } = useSharedAudioPreview()

const stageSteps = [
  { key: 'checking', label: 'چک تکراری' },
  { key: 'uploading', label: 'آپلود' },
  { key: 'processing', label: 'پردازش' },
  { key: 'done', label: 'آماده بررسی' },
] as const

const completedCount = computed(
  () => props.items.filter((i) => i.status === 'done' || i.status === 'processing').length,
)
const duplicateCount = computed(() => props.items.filter((i) => i.status === 'duplicate').length)
const errorCount = computed(() => props.items.filter((i) => i.status === 'error').length)
const canceledCount = computed(() => props.items.filter((i) => i.status === 'canceled').length)
const retryableCount = computed(
  () => props.items.filter((i) => i.status === 'error' || i.status === 'canceled').length,
)
const firstReadyDraftId = computed(
  () => props.items.find((i) => (i.status === 'done' || i.status === 'processing') && Boolean(i.draftId))?.draftId ?? null,
)
const settledCount = computed(
  () =>
    props.items.filter(
      (i) =>
        i.status === 'done' ||
        i.status === 'duplicate' ||
        i.status === 'error' ||
        i.status === 'skipped' ||
        i.status === 'canceled',
    ).length,
)
const batchPercent = computed(() => {
  if (props.items.length === 0) return 0
  return Math.round((settledCount.value / props.items.length) * 100)
})

function barWidth(item: IngestionQueueItem): number {
  if (item.status === 'checking') return 18
  if (item.status === 'processing') return 100
  return Math.max(2, Math.min(100, item.progress))
}

function previewKey(item: IngestionQueueItem): string {
  return `queue:${item.localId}`
}

function stageIndexForStatus(status: QueueItemStatus): number {
  switch (status) {
    case 'checking':
      return 0
    case 'done':
      return 3
    case 'processing':
      return 2
    case 'retrying':
    case 'uploading':
      return 1
    default:
      return -1
  }
}

function stageTextClass(status: QueueItemStatus, idx: number): string {
  const active = stageIndexForStatus(status)
  if (active === 3 || idx < active) return 'text-success'
  if (idx === active) return 'text-accent font-semibold'
  return 'text-tertiary/60'
}

function statusLabel(item: IngestionQueueItem): string {
  switch (item.status) {
    case 'canceled':
      return 'لغو‌شده'
    case 'checking':
      return 'چک تکراری'
    case 'done':
      return 'آماده بررسی'
    case 'duplicate':
      return item.duplicate?.kind === 'batch' ? 'تکراری در صف' : 'از قبل موجود است'
    case 'error':
      return 'خطا'
    case 'processing':
      return 'در حال پردازش'
    case 'queued':
      return 'در صف'
    case 'retrying':
      return item.retryCount > 0
        ? `تلاش مجدد (${toPersianDigits(item.retryCount)}/${toPersianDigits(props.maxRetries)})`
        : 'تلاش مجدد'
    case 'skipped':
      return 'رد شده'
    case 'uploading':
      return `${toPersianDigits(item.progress)}٪`
  }
}

function statusSeverity(status: QueueItemStatus) {
  switch (status) {
    case 'canceled':
    case 'queued':
    case 'skipped':
      return 'secondary'
    case 'checking':
    case 'retrying':
      return 'warn'
    case 'done':
      return 'success'
    case 'duplicate':
      return 'warn'
    case 'error':
      return 'danger'
    case 'processing':
    case 'uploading':
      return 'info'
  }
}
</script>
