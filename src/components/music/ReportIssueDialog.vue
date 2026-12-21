<template>
  <Dialog
    v-model:visible="visible"
    modal
    :closable="!submitting"
    :draggable="false"
    :style="{ maxWidth: '34rem', width: 'calc(100vw - 2rem)' }"
    :pt="dialogPt"
    @hide="onHide"
  >
    <template #header>
      <div dir="rtl" class="flex items-center gap-3">
        <div
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
          :class="
            submittedCode
              ? 'bg-success-subtle text-success border-success/25'
              : mode === 'content'
                ? 'bg-warning-subtle text-warning border-warning/25'
                : 'bg-accent-subtle text-accent border-accent/25'
          "
        >
          <CheckCircle2 v-if="submittedCode" aria-hidden="true" class="h-5 w-5" />
          <Flag v-else-if="mode === 'content'" aria-hidden="true" class="h-5 w-5" />
          <MessageSquarePlus v-else aria-hidden="true" class="h-5 w-5" />
        </div>
        <div class="min-w-0">
          <h3 class="text-primary text-base font-bold">
            {{
              submittedCode
                ? 'گزارش شما ثبت شد'
                : mode === 'content'
                  ? 'گزارش مشکل محتوا'
                  : 'ارسال بازخورد محصول'
            }}
          </h3>
          <p v-if="!submittedCode" class="text-tertiary truncate text-xs">
            {{
              mode === 'content'
                ? 'به ما کمک کنید کیفیت کاتالوگ میوز را بهتر کنیم.'
                : 'پیشنهاد، باگ یا نظر خود را با تیم میوز در میان بگذارید.'
            }}
          </p>
        </div>
      </div>
    </template>

    <!-- Success View -->
    <div v-if="submittedCode" dir="rtl" class="space-y-5 py-2 text-center">
      <div
        class="bg-success-subtle text-success border-success/25 mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border"
      >
        <CheckCircle2 aria-hidden="true" class="h-8 w-8" />
      </div>

      <div class="space-y-1.5">
        <p class="text-primary text-base font-bold">ممنون از همراهی شما!</p>
        <p class="text-secondary text-sm leading-relaxed">
          {{
            mode === 'content'
              ? 'گزارش مشکل محتوا با موفقیت ثبت شد و تیم بررسی به آن رسیدگی خواهد کرد.'
              : 'بازخورد شما ثبت شد و توسط تیم محصول بررسی می‌شود.'
          }}
        </p>
      </div>

      <div class="border-border-default bg-surface-2/80 mx-auto max-w-xs rounded-2xl border p-4">
        <p class="text-tertiary text-xs">کد پیگیری شما</p>
        <div class="mt-2 flex items-center justify-center gap-2">
          <code class="text-primary font-mono text-lg font-black tracking-wider" dir="ltr">
            {{ submittedCode }}
          </code>
          <button
            type="button"
            class="border-border-subtle bg-surface-hover text-secondary hover:text-primary flex h-9 w-9 items-center justify-center rounded-lg border transition"
            :aria-label="copied ? 'کد پیگیری کپی شد' : 'کپی کد پیگیری'"
            @click="copyTrackingCode"
          >
            <Check v-if="copied" aria-hidden="true" class="text-success h-4 w-4" />
            <Copy v-else aria-hidden="true" class="h-4 w-4" />
          </button>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        <RouterLink
          :to="{ name: 'reports' }"
          class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold transition"
          @click="close"
        >
          <ExternalLink aria-hidden="true" class="h-4 w-4" />
          <span>مشاهده در گزارش‌های من</span>
        </RouterLink>
        <button
          type="button"
          class="border-border-subtle bg-surface-hover text-secondary hover:text-primary min-h-11 rounded-full border px-5 text-sm font-semibold transition"
          @click="close"
        >
          بستن
        </button>
      </div>
    </div>

    <!-- Form View -->
    <form v-else dir="rtl" class="space-y-4 py-1" @submit.prevent="handleSubmit">
      <!-- Mode switcher when not opened for a specific locked entity -->
      <div
        v-if="!hasEntityContext"
        role="tablist"
        aria-label="نوع گزارش"
        class="border-border-subtle bg-surface-2/70 flex gap-1.5 rounded-xl border p-1"
      >
        <button
          type="button"
          role="tab"
          :aria-selected="mode === 'feedback'"
          class="min-h-10 flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition"
          :class="
            mode === 'feedback'
              ? 'bg-accent text-accent-text shadow-sm'
              : 'text-secondary hover:bg-surface-hover hover:text-primary'
          "
          @click="mode = 'feedback'; errorMsg = ''"
        >
          بازخورد محصول
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="mode === 'content'"
          class="min-h-10 flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition"
          :class="
            mode === 'content'
              ? 'bg-accent text-accent-text shadow-sm'
              : 'text-secondary hover:bg-surface-hover hover:text-primary'
          "
          @click="mode = 'content'; errorMsg = ''"
        >
          گزارش مشکل محتوا
        </button>
      </div>

      <!-- Entity context chip -->
      <div
        v-if="mode === 'content' && (payload.entityTitle || payload.entityType)"
        class="border-border-subtle bg-surface-2/70 flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5"
      >
        <span class="bg-accent-subtle text-accent shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold">
          {{ entityTypeLabel }}
        </span>
        <span class="text-primary truncate text-sm font-semibold">
          <bdi>{{ payload.entityTitle || payload.entityId || 'محتوای انتخاب‌شده' }}</bdi>
        </span>
      </div>

      <!-- Content Report Fields -->
      <template v-if="mode === 'content'">
        <fieldset class="space-y-2">
          <legend class="text-secondary mb-1.5 text-xs font-semibold">نوع مشکل</legend>
          <div class="space-y-2">
            <label
              v-for="opt in CONTENT_REPORT_CATEGORY_OPTIONS"
              :key="opt.value"
              class="flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition"
              :class="
                contentForm.category === opt.value
                  ? 'border-accent bg-accent-subtle/60'
                  : 'border-border-subtle bg-surface-2/50 hover:border-border-default hover:bg-surface-hover'
              "
            >
              <input
                v-model="contentForm.category"
                type="radio"
                name="content-report-category"
                :value="opt.value"
                class="accent-accent mt-0.5 h-4 w-4 shrink-0"
              />
              <span class="min-w-0">
                <span class="text-primary block text-sm font-semibold">{{ opt.label }}</span>
                <span class="text-tertiary mt-0.5 block text-xs leading-relaxed">
                  {{ opt.description }}
                </span>
              </span>
            </label>
          </div>
        </fieldset>

        <!-- Metadata detail fields -->
        <div
          v-if="contentForm.category === 'INCORRECT_METADATA'"
          class="border-border-subtle bg-surface-2/40 grid grid-cols-1 gap-3 rounded-2xl border p-3.5 sm:grid-cols-2"
        >
          <div>
            <label for="report-metadata-field" class="text-secondary mb-1.5 block text-xs font-semibold">
              فیلد نادرست
            </label>
            <select
              id="report-metadata-field"
              v-model="contentForm.metadata_field"
              class="border-border-default bg-surface-1 text-primary focus:border-accent min-h-11 w-full rounded-xl border px-3 text-sm outline-none transition"
            >
              <option
                v-for="field in METADATA_FIELD_OPTIONS"
                :key="field.value"
                :value="field.value"
                class="bg-surface-2 text-primary"
              >
                {{ field.label }}
              </option>
            </select>
          </div>

          <div>
            <label for="report-suggested-value" class="text-secondary mb-1.5 block text-xs font-semibold">
              مقدار پیشنهادی
            </label>
            <input
              id="report-suggested-value"
              v-model="contentForm.suggested_value"
              type="text"
              placeholder="مثلاً نام صحیح اثر..."
              class="border-border-default bg-surface-1 text-primary placeholder:text-muted focus:border-accent min-h-11 w-full rounded-xl border px-3.5 text-sm outline-none transition"
            />
          </div>
        </div>

        <div>
          <label for="report-content-desc" class="text-secondary mb-1.5 block text-xs font-semibold">
            توضیحات تکمیلی
          </label>
          <textarea
            id="report-content-desc"
            v-model="contentForm.description"
            rows="4"
            placeholder="لطفاً جزئیات مشکل را شرح دهید تا سریع‌تر بررسی شود..."
            class="border-border-default bg-surface-2 text-primary placeholder:text-muted focus:border-accent w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed outline-none transition focus:ring-2 focus:ring-accent/20"
          />
        </div>
      </template>

      <!-- Feedback Fields -->
      <template v-else>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label for="feedback-category" class="text-secondary mb-1.5 block text-xs font-semibold">
              دسته‌بندی
            </label>
            <select
              id="feedback-category"
              v-model="feedbackForm.category"
              class="border-border-default bg-surface-2 text-primary focus:border-accent min-h-11 w-full rounded-xl border px-3 text-sm outline-none transition"
            >
              <option
                v-for="opt in FEEDBACK_CATEGORY_OPTIONS"
                :key="opt.value"
                :value="opt.value"
                class="bg-surface-2 text-primary"
              >
                {{ opt.label }}
              </option>
            </select>
          </div>

          <div>
            <label for="feedback-area" class="text-secondary mb-1.5 block text-xs font-semibold">
              بخش مرتبط
            </label>
            <select
              id="feedback-area"
              v-model="feedbackForm.area"
              class="border-border-default bg-surface-2 text-primary focus:border-accent min-h-11 w-full rounded-xl border px-3 text-sm outline-none transition"
            >
              <option
                v-for="opt in FEEDBACK_AREA_OPTIONS"
                :key="opt.value"
                :value="opt.value"
                class="bg-surface-2 text-primary"
              >
                {{ opt.label }}
              </option>
            </select>
          </div>
        </div>

        <div>
          <label for="feedback-subject" class="text-secondary mb-1.5 block text-xs font-semibold">
            موضوع
          </label>
          <input
            id="feedback-subject"
            v-model="feedbackForm.subject"
            type="text"
            placeholder="خلاصه‌ای کوتاه از بازخورد یا مشکل"
            class="border-border-default bg-surface-2 text-primary placeholder:text-muted focus:border-accent min-h-11 w-full rounded-xl border px-3.5 text-sm outline-none transition focus:ring-2 focus:ring-accent/20"
          />
        </div>

        <div>
          <label for="feedback-desc" class="text-secondary mb-1.5 block text-xs font-semibold">
            توضیحات
          </label>
          <textarea
            id="feedback-desc"
            v-model="feedbackForm.description"
            rows="4"
            placeholder="لطفاً نظر، پیشنهاد یا مراحل رخ‌دادن مشکل را بنویسید..."
            class="border-border-default bg-surface-2 text-primary placeholder:text-muted focus:border-accent w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed outline-none transition focus:ring-2 focus:ring-accent/20"
          />
        </div>
      </template>

      <p
        v-if="errorMsg"
        role="alert"
        class="bg-danger-subtle text-danger border-danger/25 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
      >
        {{ errorMsg }}
      </p>

      <div class="border-border-subtle flex items-center justify-end gap-2.5 border-t pt-4">
        <button
          type="button"
          :disabled="submitting"
          class="border-border-subtle bg-surface-hover text-secondary hover:text-primary min-h-11 rounded-full border px-5 text-xs font-semibold transition disabled:opacity-50"
          @click="close"
        >
          انصراف
        </button>
        <button
          type="submit"
          :disabled="submitting"
          class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold transition disabled:opacity-50"
        >
          <LoaderCircle v-if="submitting" aria-hidden="true" class="h-4 w-4 animate-spin" />
          <span>{{ submitting ? 'در حال ثبت...' : 'ثبت گزارش' }}</span>
        </button>
      </div>
    </form>
  </Dialog>
</template>

<script setup lang="ts">
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Flag,
  LoaderCircle,
  MessageSquarePlus,
} from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import { computed, reactive, ref, watch } from 'vue'

import { useAppToast } from '@/composables/useAppToast'
import { useReportDialog } from '@/composables/useReportDialog'
import {
  CONTENT_REPORT_CATEGORY_OPTIONS,
  type ContentReportCategory,
  FEEDBACK_AREA_OPTIONS,
  FEEDBACK_CATEGORY_OPTIONS,
  type FeedbackArea,
  type FeedbackCategory,
  METADATA_FIELD_OPTIONS,
  type MetadataField,
  REPORT_ENTITY_LABELS,
  useReportingApi,
} from '@/services/api/reporting'

const dialogPt = {
  content: { class: 'bg-transparent! px-5! pb-5! pt-3!' },
  header: { class: 'bg-transparent! border-b! border-border-subtle! px-5! py-4!' },
  mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
  root: {
    class:
      'glass-elevated! rounded-3xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
  },
}

const { close, payload, visible } = useReportDialog()
const reportingApi = useReportingApi()
const toast = useAppToast()

const mode = ref<'content' | 'feedback'>('feedback')
const submitting = ref(false)
const errorMsg = ref('')
const submittedCode = ref('')
const copied = ref(false)

const contentForm = reactive<{
  category: ContentReportCategory
  description: string
  metadata_field: MetadataField
  suggested_value: string
}>({
  category: 'INCORRECT_METADATA',
  description: '',
  metadata_field: 'title',
  suggested_value: '',
})

const feedbackForm = reactive<{
  area: FeedbackArea
  category: FeedbackCategory
  description: string
  subject: string
}>({
  area: 'OTHER',
  category: 'BUG',
  description: '',
  subject: '',
})

const hasEntityContext = computed(() =>
  Boolean(payload.value.entityId || payload.value.entityTitle || payload.value.entityType),
)

const entityTypeLabel = computed(() =>
  payload.value.entityType
    ? (REPORT_ENTITY_LABELS[payload.value.entityType] ?? payload.value.entityType)
    : 'محتوا',
)

function resetFromPayload() {
  const p = payload.value
  mode.value = p.mode
  errorMsg.value = ''
  submittedCode.value = ''
  copied.value = false

  contentForm.category =
    p.mode === 'content' && p.category
      ? (p.category as ContentReportCategory)
      : 'INCORRECT_METADATA'
  contentForm.metadata_field = 'title'
  contentForm.suggested_value = ''
  contentForm.description = ''

  feedbackForm.category =
    p.mode === 'feedback' && p.category ? (p.category as FeedbackCategory) : 'BUG'
  feedbackForm.area = p.area ?? 'OTHER'
  feedbackForm.subject = p.subject ?? ''
  feedbackForm.description = ''
}

watch(
  visible,
  (isOpen) => {
    if (isOpen) {
      resetFromPayload()
    }
  },
  { immediate: true },
)

function onHide() {
  errorMsg.value = ''
  submittedCode.value = ''
  copied.value = false
}

function extractErrorMessage(err: unknown, fallback: string): string {
  const e = err as { message?: string; response?: { data?: { error?: string; message?: string } } }
  return e?.response?.data?.message || e?.response?.data?.error || e?.message || fallback
}

async function handleSubmit() {
  errorMsg.value = ''

  if (mode.value === 'content') {
    if (!contentForm.description.trim()) {
      errorMsg.value = 'لطفاً توضیح کوتاهی درباره مشکل بنویسید.'
      return
    }
    submitting.value = true
    try {
      const res = await reportingApi.submitContentReport({
        category: contentForm.category,
        description: contentForm.description.trim(),
        entity_id: payload.value.entityId,
        entity_title: payload.value.entityTitle,
        entity_type: payload.value.entityType,
        ...(contentForm.category === 'INCORRECT_METADATA'
          ? {
              metadata_field: contentForm.metadata_field,
              suggested_value: contentForm.suggested_value.trim() || undefined,
            }
          : {}),
      })
      submittedCode.value = res.tracking_code || 'MUSE-SUBMITTED'
      toast.success('گزارش مشکل محتوا با موفقیت ثبت شد.', 'موفق')
    } catch (err) {
      errorMsg.value = extractErrorMessage(err, 'ثبت گزارش انجام نشد. دوباره تلاش کنید.')
    } finally {
      submitting.value = false
    }
    return
  }

  if (!feedbackForm.subject.trim()) {
    errorMsg.value = 'لطفاً موضوع بازخورد را وارد کنید.'
    return
  }
  if (!feedbackForm.description.trim()) {
    errorMsg.value = 'لطفاً توضیحات بازخورد را وارد کنید.'
    return
  }

  submitting.value = true
  try {
    const res = await reportingApi.submitFeedback({
      area: feedbackForm.area,
      category: feedbackForm.category,
      description: feedbackForm.description.trim(),
      subject: feedbackForm.subject.trim(),
    })
    submittedCode.value = res.tracking_code || 'MUSE-SUBMITTED'
    toast.success('بازخورد شما با موفقیت ثبت شد.', 'موفق')
  } catch (err) {
    errorMsg.value = extractErrorMessage(err, 'ثبت بازخورد انجام نشد. دوباره تلاش کنید.')
  } finally {
    submitting.value = false
  }
}

async function copyTrackingCode() {
  if (!submittedCode.value) return
  try {
    await navigator.clipboard.writeText(submittedCode.value)
    copied.value = true
    toast.success('کد پیگیری کپی شد.')
    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch {
    toast.error('کپی کردن کد پیگیری انجام نشد.')
  }
}
</script>
