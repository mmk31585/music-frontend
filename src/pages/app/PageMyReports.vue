<template>
  <div dir="rtl" class="mx-auto w-full max-w-5xl px-3.5 pt-4 pb-12 sm:px-6 sm:pt-6 lg:px-8">
    <!-- Header -->
    <header
      class="glass-panel border-border-subtle mb-5 flex flex-col gap-4 rounded-2xl border p-5 sm:mb-6 sm:flex-row sm:items-center sm:justify-between sm:rounded-3xl sm:p-7"
    >
      <div class="min-w-0">
        <p class="text-accent text-xs font-bold">پشتیبانی و پیگیری</p>
        <h1 class="text-primary mt-1.5 text-2xl font-black sm:text-3xl">گزارش‌ها و بازخوردها</h1>
        <p class="text-secondary mt-1.5 text-sm leading-relaxed">
          وضعیت گزارش‌های مشکل محتوا و بازخوردهای ثبت‌شده خود را با کد پیگیری بررسی کنید.
        </p>
      </div>

      <button
        type="button"
        class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold shadow-sm transition"
        @click="openNewFeedback"
      >
        <MessageSquarePlus aria-hidden="true" class="h-4 w-4 shrink-0" />
        <span>ثبت بازخورد جدید</span>
      </button>
    </header>

    <!-- Filter chips & refresh -->
    <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div
        role="tablist"
        aria-label="فیلتر گزارش‌ها"
        class="glass-panel border-border-subtle flex flex-wrap gap-1.5 rounded-2xl border p-1.5"
      >
        <button
          v-for="filter in kindFilters"
          :key="filter.value"
          type="button"
          role="tab"
          :aria-selected="kindFilter === filter.value"
          class="min-h-10 rounded-xl px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition"
          :class="
            kindFilter === filter.value
              ? 'bg-accent text-accent-text shadow-sm'
              : 'text-secondary hover:bg-surface-hover hover:text-primary'
          "
          @click="kindFilter = filter.value"
        >
          {{ filter.label }}
        </button>
      </div>

      <button
        type="button"
        :disabled="loading"
        class="border-border-subtle bg-surface-1/80 text-secondary hover:bg-surface-hover hover:text-primary inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition disabled:opacity-50"
        @click="fetchReports"
      >
        <RefreshCw
          aria-hidden="true"
          class="h-3.5 w-3.5"
          :class="loading ? 'animate-spin motion-reduce:animate-none' : ''"
        />
        <span>بروزرسانی</span>
      </button>
    </div>

    <!-- Loading skeleton -->
    <div v-if="loading" class="space-y-3" aria-busy="true" aria-label="در حال بارگذاری گزارش‌ها">
      <div
        v-for="i in 4"
        :key="i"
        class="glass-panel border-border-subtle h-28 animate-pulse rounded-2xl border motion-reduce:animate-none"
      />
    </div>

    <!-- Error state -->
    <div
      v-else-if="errorMsg"
      class="glass-panel border-danger/25 rounded-2xl border p-6 text-center sm:rounded-3xl"
    >
      <p class="text-danger text-sm font-semibold">{{ errorMsg }}</p>
      <button
        type="button"
        class="bg-accent text-accent-text hover:bg-accent-hover mt-4 inline-flex min-h-10 items-center gap-2 rounded-full px-5 text-xs font-bold transition"
        @click="fetchReports"
      >
        تلاش مجدد
      </button>
    </div>

    <!-- Empty state -->
    <div
      v-else-if="filteredReports.length === 0"
      class="glass-panel border-border-subtle rounded-2xl border px-5 py-12 text-center sm:rounded-3xl"
    >
      <div
        class="bg-surface-2 text-tertiary border-border-subtle mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border"
      >
        <Inbox aria-hidden="true" class="h-7 w-7" />
      </div>
      <h2 class="text-primary text-base font-bold">گزارشی پیدا نشد</h2>
      <p class="text-secondary mx-auto mt-1.5 max-w-md text-sm">
        {{
          kindFilter === 'all'
            ? 'هنوز هیچ گزارش مشکل یا بازخوردی ثبت نکرده‌اید.'
            : 'در این دسته‌بندی گزارشی ثبت نشده است.'
        }}
      </p>
      <button
        type="button"
        class="bg-accent text-accent-text hover:bg-accent-hover mt-5 inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-sm font-bold transition"
        @click="openNewFeedback"
      >
        <MessageSquarePlus aria-hidden="true" class="h-4 w-4" />
        <span>ثبت اولین بازخورد</span>
      </button>
    </div>

    <!-- Reports List -->
    <div v-else class="space-y-3">
      <article
        v-for="item in filteredReports"
        :key="item.id"
        class="glass-panel border-border-subtle hover:border-border-hover cursor-pointer rounded-2xl border p-4 transition sm:p-5"
        tabindex="0"
        role="button"
        :aria-label="`مشاهده جزئیات گزارش ${item.tracking_code}`"
        @click="openDetail(item)"
        @keydown.enter.prevent="openDetail(item)"
        @keydown.space.prevent="openDetail(item)"
      >
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div class="min-w-0 flex-1 space-y-2">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                :class="getReportStatusMeta(item.status).badgeClass"
              >
                {{ getReportStatusMeta(item.status).label }}
              </span>
              <span class="bg-surface-hover text-secondary rounded-full px-2.5 py-0.5 text-[11px] font-medium">
                {{ isContentReport(item) ? 'گزارش محتوا' : 'بازخورد محصول' }}
              </span>
              <span class="bg-accent-subtle text-accent rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                {{ getReportCategoryLabel(item.category) }}
              </span>
              <span
                v-if="item.entity_type"
                class="bg-surface-2 text-secondary border-border-subtle rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
              >
                {{ REPORT_ENTITY_LABELS[item.entity_type] || item.entity_type }}
                <template v-if="item.entity_title">
                  : <bdi>{{ item.entity_title }}</bdi>
                </template>
              </span>
            </div>

            <h2 v-if="item.subject" class="text-primary text-sm font-bold sm:text-base">
              <bdi>{{ item.subject }}</bdi>
            </h2>
            <p class="text-secondary line-clamp-2 text-xs leading-relaxed sm:text-sm">
              <bdi>{{ item.description }}</bdi>
            </p>

            <div class="text-tertiary flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span>ثبت‌شده {{ formatRelativeTimeAgo(item.created_at) }}</span>
              <span class="tabular-nums">{{ formatJalaliDate(item.created_at) }}</span>
              <span v-if="item.area">
                بخش: {{ getFeedbackAreaLabel(item.area) }}
              </span>
            </div>
          </div>

          <div class="flex shrink-0 items-center gap-2 self-start">
            <button
              type="button"
              class="border-border-subtle bg-surface-2 text-primary hover:border-border-default inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-xs font-bold tracking-wider transition"
              dir="ltr"
              :title="'کپی کد پیگیری'"
              @click.stop="copyCode(item.tracking_code)"
            >
              <Check v-if="copiedCode === item.tracking_code" aria-hidden="true" class="text-success h-3.5 w-3.5" />
              <Copy v-else aria-hidden="true" class="text-tertiary h-3.5 w-3.5" />
              <span>{{ item.tracking_code }}</span>
            </button>
          </div>
        </div>
      </article>
    </div>

    <!-- Detail & Timeline Dialog -->
    <Dialog
      v-model:visible="detailVisible"
      modal
      closable
      :draggable="false"
      :style="{ maxWidth: '36rem', width: 'calc(100vw - 2rem)' }"
      :pt="dialogPt"
    >
      <template #header>
        <div v-if="selectedReport" dir="rtl" class="flex min-w-0 items-center gap-3">
          <div
            class="bg-accent-subtle text-accent border-accent/25 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
          >
            <FileText aria-hidden="true" class="h-5 w-5" />
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <code class="text-primary font-mono text-sm font-black tracking-wider" dir="ltr">
                {{ selectedReport.tracking_code }}
              </code>
              <span
                class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                :class="getReportStatusMeta(selectedReport.status).badgeClass"
              >
                {{ getReportStatusMeta(selectedReport.status).label }}
              </span>
            </div>
            <p class="text-tertiary text-xs">
              {{ getReportCategoryLabel(selectedReport.category) }}
              · {{ formatJalaliDate(selectedReport.created_at) }}
            </p>
          </div>
        </div>
      </template>

      <div v-if="detailLoading" class="space-y-3 py-6" aria-busy="true">
        <div class="bg-surface-hover h-16 animate-pulse rounded-xl motion-reduce:animate-none" />
        <div class="bg-surface-hover h-24 animate-pulse rounded-xl motion-reduce:animate-none" />
      </div>

      <div v-else-if="selectedReport" dir="rtl" class="space-y-5 py-1">
        <!-- Meta tiles -->
        <div class="border-border-subtle bg-surface-2/60 grid grid-cols-2 gap-3 rounded-2xl border p-4 text-xs">
          <div>
            <p class="text-tertiary">نوع</p>
            <p class="text-primary mt-0.5 font-semibold">
              {{ isContentReport(selectedReport) ? 'گزارش محتوا' : 'بازخورد محصول' }}
            </p>
          </div>
          <div v-if="selectedReport.area">
            <p class="text-tertiary">بخش</p>
            <p class="text-primary mt-0.5 font-semibold">
              {{ getFeedbackAreaLabel(selectedReport.area) }}
            </p>
          </div>
          <div v-if="selectedReport.entity_type">
            <p class="text-tertiary">محتوای مرتبط</p>
            <p class="text-primary mt-0.5 font-semibold">
              {{ REPORT_ENTITY_LABELS[selectedReport.entity_type] || selectedReport.entity_type }}
              <template v-if="selectedReport.entity_title">
                — <bdi>{{ selectedReport.entity_title }}</bdi>
              </template>
            </p>
          </div>
          <div v-if="selectedReport.metadata_field">
            <p class="text-tertiary">فیلد نادرست</p>
            <p class="text-primary mt-0.5 font-semibold">
              {{ getMetadataFieldLabel(selectedReport.metadata_field) }}
            </p>
          </div>
          <div v-if="selectedReport.suggested_value" class="col-span-2">
            <p class="text-tertiary">مقدار پیشنهادی</p>
            <p class="text-primary mt-0.5 font-semibold">
              <bdi>{{ selectedReport.suggested_value }}</bdi>
            </p>
          </div>
        </div>

        <!-- Subject & description -->
        <div class="space-y-2">
          <h3 v-if="selectedReport.subject" class="text-primary text-sm font-bold">
            <bdi>{{ selectedReport.subject }}</bdi>
          </h3>
          <p class="text-secondary text-sm leading-relaxed whitespace-pre-line">
            <bdi>{{ selectedReport.description }}</bdi>
          </p>
        </div>

        <!-- Public note from team -->
        <div
          v-if="selectedReport.public_note"
          class="bg-info-subtle border-info/25 rounded-2xl border p-4"
        >
          <p class="text-info text-xs font-bold">پیام تیم بررسی</p>
          <p class="text-primary mt-1 text-sm leading-relaxed">
            <bdi>{{ selectedReport.public_note }}</bdi>
          </p>
        </div>

        <!-- Timeline history -->
        <div class="space-y-3">
          <h4 class="text-primary text-xs font-bold">تاریخچه وضعیت</h4>

          <div v-if="timelineEntries.length === 0" class="text-tertiary text-xs">
            هنوز تغییری در وضعیت این گزارش ثبت نشده است.
          </div>

          <ol v-else class="border-border-default relative space-y-4 border-s-2 ps-4">
            <li v-for="(entry, idx) in timelineEntries" :key="entry.id || idx" class="relative">
              <span
                aria-hidden="true"
                class="bg-accent border-surface-dialog absolute -inset-s-[21px] top-1 h-2.5 w-2.5 rounded-full border-2"
              />
              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="rounded-full px-2 py-0.5 text-[11px] font-bold"
                  :class="getReportStatusMeta(entry.to_status).badgeClass"
                >
                  {{ getReportStatusMeta(entry.to_status).label }}
                </span>
                <span class="text-tertiary text-[11px] tabular-nums">
                  {{ formatJalaliDate(entry.created_at) }} · {{ formatRelativeTimeAgo(entry.created_at) }}
                </span>
              </div>
              <p v-if="entry.public_note" class="text-secondary mt-1.5 text-xs leading-relaxed">
                <bdi>{{ entry.public_note }}</bdi>
              </p>
            </li>
          </ol>
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { Check, Copy, FileText, Inbox, MessageSquarePlus, RefreshCw } from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import { computed, onMounted, ref } from 'vue'

import { useAppToast } from '@/composables/useAppToast'
import { useReportDialog } from '@/composables/useReportDialog'
import {
  getFeedbackAreaLabel,
  getMetadataFieldLabel,
  getReportCategoryLabel,
  getReportStatusMeta,
  REPORT_ENTITY_LABELS,
  type ReportItem,
  useReportingApi,
} from '@/services/api/reporting'
import { formatJalaliDate, formatRelativeTimeAgo } from '@/utils/persian'

const dialogPt = {
  content: { class: 'bg-transparent! px-5! pb-5! pt-3! max-h-[70dvh] overflow-y-auto' },
  header: { class: 'bg-transparent! border-b! border-border-subtle! px-5! py-4!' },
  mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
  root: {
    class:
      'glass-elevated! rounded-3xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
  },
}

const kindFilters = [
  { label: 'همه', value: 'all' as const },
  { label: 'گزارش محتوا', value: 'content' as const },
  { label: 'بازخورد محصول', value: 'feedback' as const },
]

const reportingApi = useReportingApi()
const reportDialog = useReportDialog()
const toast = useAppToast()

const reports = ref<ReportItem[]>([])
const loading = ref(true)
const errorMsg = ref('')
const kindFilter = ref<'all' | 'content' | 'feedback'>('all')
const copiedCode = ref('')

const detailVisible = ref(false)
const detailLoading = ref(false)
const selectedReport = ref<null | ReportItem>(null)

function isContentReport(item: ReportItem): boolean {
  return String(item.kind || '').toLowerCase().includes('content') || Boolean(item.entity_type)
}

const filteredReports = computed(() => {
  if (kindFilter.value === 'all') return reports.value
  return reports.value.filter((item) =>
    kindFilter.value === 'content' ? isContentReport(item) : !isContentReport(item),
  )
})

const timelineEntries = computed(() => {
  const r = selectedReport.value
  if (!r) return []
  return r.history ?? r.timeline ?? []
})

async function fetchReports() {
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await reportingApi.listMyReports({ limit: 50, page: 1 })
    reports.value = res.items
  } catch {
    errorMsg.value = 'دریافت لیست گزارش‌ها انجام نشد. لطفاً دوباره تلاش کنید.'
  } finally {
    loading.value = false
  }
}

async function openDetail(item: ReportItem) {
  selectedReport.value = item
  detailVisible.value = true
  detailLoading.value = true
  try {
    const full = await reportingApi.getMyReport(item.id)
    if (full?.id) {
      selectedReport.value = full
    }
  } catch {
    // Keep summary data visible if detail fetch fails
  } finally {
    detailLoading.value = false
  }
}

async function copyCode(code: string) {
  try {
    await navigator.clipboard.writeText(code)
    copiedCode.value = code
    toast.success('کد پیگیری کپی شد.')
    setTimeout(() => {
      if (copiedCode.value === code) copiedCode.value = ''
    }, 2000)
  } catch {
    toast.error('کپی کردن کد پیگیری انجام نشد.')
  }
}

function openNewFeedback() {
  reportDialog.openFeedback({ area: 'OTHER' })
}

onMounted(fetchReports)
</script>
