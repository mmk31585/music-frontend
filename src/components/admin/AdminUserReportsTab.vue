<template>
  <div class="space-y-4">
    <!-- Filters -->
    <div
      class="glass-panel border-border-subtle flex flex-col gap-3 rounded-2xl border p-4 lg:flex-row lg:items-center lg:justify-between"
    >
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="k in kindOptions"
          :key="k.value"
          type="button"
          class="min-h-10 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors"
          :class="
            kindFilter === k.value
              ? 'bg-accent text-accent-text border-accent font-semibold'
              : 'border-border-subtle bg-surface-1/60 text-secondary hover:bg-surface-hover hover:text-primary'
          "
          @click="kindFilter = k.value; fetchReports()"
        >
          {{ k.label }}
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <select
          v-model="statusFilter"
          aria-label="فیلتر بر اساس وضعیت"
          class="border-border-default bg-surface-1 text-primary focus:border-accent min-h-10 rounded-xl border px-3 text-xs outline-none"
          @change="fetchReports"
        >
          <option value="" class="bg-surface-2 text-primary">همه وضعیت‌ها</option>
          <option value="SUBMITTED" class="bg-surface-2 text-primary">ثبت‌شده</option>
          <option
            v-for="s in ADMIN_SETTABLE_REPORT_STATUSES"
            :key="s"
            :value="s"
            class="bg-surface-2 text-primary"
          >
            {{ getReportStatusMeta(s).label }}
          </option>
        </select>

        <input
          v-model="searchQuery"
          type="search"
          placeholder="جستجوی کد پیگیری یا متن..."
          class="border-border-default bg-surface-1 text-primary placeholder:text-tertiary focus:border-accent min-h-10 w-52 rounded-xl border px-3 text-xs outline-none"
          @keyup.enter="fetchReports"
        />

        <button
          type="button"
          :disabled="loading"
          class="border-border-subtle bg-surface-hover text-secondary hover:text-primary inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition disabled:opacity-50"
          @click="fetchReports"
        >
          <RefreshCw aria-hidden="true" class="h-3.5 w-3.5" :class="loading ? 'animate-spin' : ''" />
          <span>جستجو</span>
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="space-y-3">
      <div
        v-for="i in 4"
        :key="i"
        class="glass-panel border-border-subtle h-24 animate-pulse rounded-2xl border motion-reduce:animate-none"
      />
    </div>

    <!-- Empty -->
    <AdminEmptyState
      v-else-if="items.length === 0"
      icon="pi pi-inbox"
      title="گزارشی یافت نشد"
      description="با فیلترهای انتخاب‌شده هیچ گزارش یا بازخوردی ثبت نشده است."
    />

    <!-- List -->
    <div v-else class="space-y-2.5">
      <article
        v-for="report in items"
        :key="report.id"
        class="glass-panel border-border-subtle hover:border-border-hover flex flex-col gap-3 rounded-2xl border p-4 transition sm:flex-row sm:items-start sm:justify-between"
      >
        <div class="min-w-0 flex-1 space-y-1.5">
          <div class="flex flex-wrap items-center gap-2">
            <code class="text-primary font-mono text-xs font-bold tracking-wider" dir="ltr">
              {{ report.tracking_code }}
            </code>
            <span
              class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              :class="getReportStatusMeta(report.status).badgeClass"
            >
              {{ getReportStatusMeta(report.status).label }}
            </span>
            <span class="bg-surface-hover text-secondary rounded-full px-2.5 py-0.5 text-[11px] font-medium">
              {{ isContentReport(report) ? 'محتوا' : 'بازخورد' }}
            </span>
            <span class="bg-accent-subtle text-accent rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
              {{ getReportCategoryLabel(report.category) }}
            </span>
            <span
              v-if="report.entity_type"
              class="bg-surface-2 text-secondary border-border-subtle rounded-full border px-2 py-0.5 text-[11px]"
            >
              {{ REPORT_ENTITY_LABELS[report.entity_type] || report.entity_type }}
              <template v-if="report.entity_title">
                : <bdi>{{ report.entity_title }}</bdi>
              </template>
            </span>
          </div>

          <p v-if="report.subject" class="text-primary text-sm font-semibold">
            <bdi>{{ report.subject }}</bdi>
          </p>
          <p class="text-secondary line-clamp-2 text-xs leading-relaxed">
            <bdi>{{ report.description }}</bdi>
          </p>

          <p class="text-tertiary text-xs">
            {{ formatRelativeTimeAgo(report.created_at) }}
            <span v-if="report.area">
              <span class="mx-1.5">·</span>
              {{ getFeedbackAreaLabel(report.area) }}
            </span>
            <span v-if="report.reporter_name || report.reporter_id">
              <span class="mx-1.5">·</span>
              <bdi>{{ report.reporter_name || report.reporter_id }}</bdi>
            </span>
          </p>
        </div>

        <button
          type="button"
          class="border-border-subtle bg-surface-1/80 text-primary hover:border-accent hover:text-accent inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-semibold transition"
          @click="openInspectDialog(report)"
        >
          <Eye aria-hidden="true" class="h-3.5 w-3.5" />
          <span>بررسی و تغییر وضعیت</span>
        </button>
      </article>
    </div>

    <!-- Inspect & Update Status Dialog -->
    <Dialog
      v-model:visible="dialogVisible"
      modal
      :closable="!saving"
      :draggable="false"
      :style="{ maxWidth: '40rem', width: 'calc(100vw - 2rem)' }"
      :pt="dialogPt"
    >
      <template #header>
        <div v-if="activeReport" dir="rtl" class="flex min-w-0 items-center gap-3">
          <div class="bg-accent-subtle text-accent border-accent/25 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border">
            <ClipboardList aria-hidden="true" class="h-5 w-5" />
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <code class="text-primary font-mono text-sm font-black" dir="ltr">
                {{ activeReport.tracking_code }}
              </code>
              <span
                class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                :class="getReportStatusMeta(activeReport.status).badgeClass"
              >
                {{ getReportStatusMeta(activeReport.status).label }}
              </span>
            </div>
            <p class="text-tertiary text-xs">
              {{ getReportCategoryLabel(activeReport.category) }}
              · {{ formatJalaliDate(activeReport.created_at) }}
            </p>
          </div>
        </div>
      </template>

      <div v-if="detailLoading" class="space-y-3 py-6">
        <div class="bg-surface-hover h-20 animate-pulse rounded-xl" />
        <div class="bg-surface-hover h-32 animate-pulse rounded-xl" />
      </div>

      <div v-else-if="activeReport" dir="rtl" class="space-y-5 py-1">
        <!-- Metadata grid -->
        <div class="border-border-subtle bg-surface-2/60 grid grid-cols-1 gap-3 rounded-2xl border p-4 text-xs sm:grid-cols-2">
          <div>
            <p class="text-tertiary">نوع گزارش</p>
            <p class="text-primary mt-0.5 font-semibold">
              {{ isContentReport(activeReport) ? 'گزارش مشکل محتوا' : 'بازخورد محصول' }}
            </p>
          </div>
          <div v-if="activeReport.reporter_name || activeReport.reporter_phone || activeReport.reporter_id">
            <p class="text-tertiary">ارسال‌کننده</p>
            <p class="text-primary mt-0.5 font-semibold">
              <bdi>{{ activeReport.reporter_name || activeReport.reporter_phone || activeReport.reporter_id }}</bdi>
            </p>
          </div>
          <div v-if="activeReport.area">
            <p class="text-tertiary">بخش</p>
            <p class="text-primary mt-0.5 font-semibold">{{ getFeedbackAreaLabel(activeReport.area) }}</p>
          </div>
          <div v-if="activeReport.entity_type">
            <p class="text-tertiary">محتوای مرتبط</p>
            <p class="text-primary mt-0.5 font-semibold">
              {{ REPORT_ENTITY_LABELS[activeReport.entity_type] || activeReport.entity_type }}
              <template v-if="activeReport.entity_title">
                — <bdi>{{ activeReport.entity_title }}</bdi>
              </template>
            </p>
          </div>
          <div v-if="activeReport.metadata_field">
            <p class="text-tertiary">فیلد نادرست</p>
            <p class="text-primary mt-0.5 font-semibold">
              {{ getMetadataFieldLabel(activeReport.metadata_field) }}
            </p>
          </div>
          <div v-if="activeReport.suggested_value">
            <p class="text-tertiary">مقدار پیشنهادی کاربر</p>
            <p class="text-primary mt-0.5 font-semibold"><bdi>{{ activeReport.suggested_value }}</bdi></p>
          </div>
        </div>

        <!-- Body -->
        <div class="space-y-1.5">
          <h3 v-if="activeReport.subject" class="text-primary text-sm font-bold">
            <bdi>{{ activeReport.subject }}</bdi>
          </h3>
          <p class="text-secondary text-sm leading-relaxed whitespace-pre-line">
            <bdi>{{ activeReport.description }}</bdi>
          </p>
        </div>

        <!-- Status Update Form -->
        <form class="border-border-subtle space-y-3 border-t pt-4" @submit.prevent="submitStatusUpdate">
          <h4 class="text-primary text-xs font-bold">به‌روزرسانی وضعیت</h4>

          <div>
            <label for="admin-report-status" class="text-secondary mb-1.5 block text-xs font-semibold">
              وضعیت جدید
            </label>
            <select
              id="admin-report-status"
              v-model="form.status"
              class="border-border-default bg-surface-1 text-primary focus:border-accent min-h-11 w-full rounded-xl border px-3 text-sm outline-none"
            >
              <option
                v-for="s in ADMIN_SETTABLE_REPORT_STATUSES"
                :key="s"
                :value="s"
                class="bg-surface-2 text-primary"
              >
                {{ getReportStatusMeta(s).label }} ({{ s }})
              </option>
            </select>
          </div>

          <div>
            <label for="admin-report-public-note" class="text-secondary mb-1.5 block text-xs font-semibold">
              یادداشت عمومی (قابل نمایش برای کاربر)
            </label>
            <textarea
              id="admin-report-public-note"
              v-model="form.public_note"
              rows="2"
              placeholder="پاسخ یا توضیحی که کاربر در صفحه گزارش‌های خود می‌بیند..."
              class="border-border-default bg-surface-1 text-primary placeholder:text-tertiary focus:border-accent w-full resize-none rounded-xl border px-3.5 py-2 text-sm outline-none"
            />
          </div>

          <div>
            <label for="admin-report-internal-note" class="text-secondary mb-1.5 block text-xs font-semibold">
              یادداشت داخلی (فقط برای مدیران)
            </label>
            <textarea
              id="admin-report-internal-note"
              v-model="form.internal_note"
              rows="2"
              placeholder="توضیحات فنی یا پیگیری داخلی تیم..."
              class="border-border-default bg-surface-1 text-primary placeholder:text-tertiary focus:border-accent w-full resize-none rounded-xl border px-3.5 py-2 text-sm outline-none"
            />
          </div>

          <div class="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              :disabled="saving"
              class="border-border-subtle bg-surface-hover text-secondary hover:text-primary min-h-11 rounded-full border px-5 text-xs font-semibold transition disabled:opacity-50"
              @click="dialogVisible = false"
            >
              انصراف
            </button>
            <button
              type="submit"
              :disabled="saving"
              class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-sm font-bold transition disabled:opacity-50"
            >
              <LoaderCircle v-if="saving" aria-hidden="true" class="h-4 w-4 animate-spin" />
              <span>{{ saving ? 'در حال ذخیره...' : 'ثبت وضعیت جدید' }}</span>
            </button>
          </div>
        </form>

        <!-- Timeline history -->
        <div v-if="activeTimeline.length > 0" class="border-border-subtle space-y-2.5 border-t pt-4">
          <h4 class="text-primary text-xs font-bold">تاریخچه اقدامات</h4>
          <ol class="border-border-default relative space-y-3 border-s-2 ps-4">
            <li v-for="(entry, idx) in activeTimeline" :key="entry.id || idx" class="relative text-xs">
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
                <span class="text-tertiary tabular-nums">
                  {{ formatJalaliDate(entry.created_at) }}
                </span>
              </div>
              <p v-if="entry.public_note" class="text-secondary mt-1">
                عمومی: <bdi>{{ entry.public_note }}</bdi>
              </p>
              <p v-if="entry.internal_note" class="text-warning mt-0.5">
                داخلی: <bdi>{{ entry.internal_note }}</bdi>
              </p>
            </li>
          </ol>
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ClipboardList, Eye, LoaderCircle, RefreshCw } from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import { computed, onMounted, reactive, ref } from 'vue'

import { AdminEmptyState } from '@/components/admin'
import { useAppToast } from '@/composables/useAppToast'
import {
  ADMIN_SETTABLE_REPORT_STATUSES,
  getFeedbackAreaLabel,
  getMetadataFieldLabel,
  getReportCategoryLabel,
  getReportStatusMeta,
  REPORT_ENTITY_LABELS,
  type ReportItem,
  useReportingApi,
} from '@/services/api/reporting'
import { formatJalaliDate, formatRelativeTimeAgo } from '@/utils/persian'

const emit = defineEmits<{
  'update:count': [count: number]
}>()

const dialogPt = {
  content: { class: 'bg-transparent! px-5! pb-5! pt-3! max-h-[75dvh] overflow-y-auto' },
  header: { class: 'bg-transparent! border-b! border-border-subtle! px-5! py-4!' },
  mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
  root: {
    class:
      'glass-elevated! rounded-3xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
  },
}

const kindOptions = [
  { label: 'همه', value: '' },
  { label: 'گزارش محتوا', value: 'content' },
  { label: 'بازخورد محصول', value: 'feedback' },
]

const reportingApi = useReportingApi()
const toast = useAppToast()

const items = ref<ReportItem[]>([])
const loading = ref(true)
const kindFilter = ref('')
const statusFilter = ref('')
const searchQuery = ref('')

const dialogVisible = ref(false)
const detailLoading = ref(false)
const saving = ref(false)
const activeReport = ref<null | ReportItem>(null)

const form = reactive({
  internal_note: '',
  public_note: '',
  status: 'UNDER_REVIEW',
})

const activeTimeline = computed(() => {
  const r = activeReport.value
  if (!r) return []
  return r.history ?? r.timeline ?? []
})

function isContentReport(report: ReportItem): boolean {
  return String(report.kind || '').toLowerCase().includes('content') || Boolean(report.entity_type)
}

async function fetchReports() {
  loading.value = true
  try {
    const res = await reportingApi.adminListReports({
      kind: kindFilter.value || undefined,
      limit: 50,
      page: 1,
      q: searchQuery.value.trim() || undefined,
      status: statusFilter.value || undefined,
    })
    items.value = res.items
    emit('update:count', res.total || res.items.length)
  } catch {
    toast.error('دریافت گزارش‌های کاربران انجام نشد.')
  } finally {
    loading.value = false
  }
}

async function openInspectDialog(report: ReportItem) {
  activeReport.value = report
  form.status =
    report.status && report.status !== 'SUBMITTED' && report.status !== 'OPEN'
      ? report.status
      : 'UNDER_REVIEW'
  form.public_note = report.public_note ?? ''
  form.internal_note = report.internal_note ?? ''
  dialogVisible.value = true
  detailLoading.value = true
  try {
    const detail = await reportingApi.adminGetReport(report.id)
    if (detail?.id) {
      activeReport.value = detail
      form.public_note = detail.public_note ?? ''
      form.internal_note = detail.internal_note ?? ''
    }
  } catch {
    // Keep summary data visible if detail call fails
  } finally {
    detailLoading.value = false
  }
}

async function submitStatusUpdate() {
  if (!activeReport.value) return
  saving.value = true
  try {
    const updated = await reportingApi.adminUpdateReportStatus(activeReport.value.id, {
      internal_note: form.internal_note.trim() || undefined,
      public_note: form.public_note.trim() || undefined,
      status: form.status,
    })
    toast.success('وضعیت گزارش با موفقیت به‌روزرسانی شد.', 'موفق')
    const idx = items.value.findIndex((i) => i.id === activeReport.value?.id)
    if (idx !== -1) {
      items.value[idx] = {
        ...items.value[idx]!,
        internal_note: form.internal_note.trim() || items.value[idx]!.internal_note,
        public_note: form.public_note.trim() || items.value[idx]!.public_note,
        status: updated?.status || form.status,
      }
    }
    dialogVisible.value = false
    await fetchReports()
  } catch {
    toast.error('به‌روزرسانی وضعیت گزارش انجام نشد.')
  } finally {
    saving.value = false
  }
}

defineExpose({ refresh: fetchReports })

onMounted(fetchReports)
</script>
