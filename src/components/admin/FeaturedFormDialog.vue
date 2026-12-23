<template>
  <Dialog
    v-model:visible="visible"
    modal
    :closable="!saving"
    :close-on-escape="!saving"
    :dismissable-mask="!saving"
    :draggable="false"
    :style="{ width: 'min(580px, calc(100vw - 2rem))' }"
    :pt="{
      root: {
        class:
          'glass-elevated! rounded-2xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
      },
      header: { class: 'bg-transparent! border-0! px-5! pt-5! pb-3!' },
      content: { class: 'bg-transparent! px-5! pt-0! pb-3!' },
      footer: { class: 'bg-transparent! border-0! px-5! pt-2! pb-5!' },
      mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
    }"
  >
    <template #header>
      <div class="flex items-center gap-3" dir="rtl">
        <div
          class="bg-accent-subtle flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        >
          <Star aria-hidden="true" class="text-accent h-4.5 w-4.5" />
        </div>
        <div class="min-w-0">
          <h3 class="text-primary truncate text-base font-semibold">
            {{ isEditing ? 'ویرایش مورد ویژه' : 'ایجاد مورد ویژه' }}
          </h3>
          <p class="text-tertiary text-xs">
            {{
              isEditing
                ? 'جزئیات مورد ویژه را ویرایش کنید.'
                : 'یک کمپین جدید برای نمایش در صفحه اصلی بسازید.'
            }}
          </p>
        </div>
      </div>
    </template>

    <form dir="rtl" class="mt-2 space-y-5" @submit.prevent="handleSubmit">
      <!-- Track picker -->
      <div>
        <label for="featured-track-id" class="text-secondary mb-1.5 block text-xs font-medium">
          آهنگ <span class="text-danger">*</span>
        </label>
        <div class="flex flex-col gap-2 sm:flex-row">
          <InputText
            id="featured-track-id"
            v-model="form.track_id"
            placeholder="شناسه آهنگ…"
            class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! flex-1! rounded-xl!"
            readonly
          />
          <Button
            type="button"
            icon="pi pi-search"
            label="انتخاب آهنگ"
            outlined
            severity="secondary"
            :disabled="isEditing"
            class="border-border-subtle! bg-surface-hover! text-primary! hover:bg-surface-active! min-h-11! shrink-0! rounded-xl! px-4!"
            @click="pickerVisible = true"
          />
        </div>
        <div v-if="form.track_id" class="mt-2 flex items-center gap-2">
          <Music aria-hidden="true" class="text-tertiary h-3.5 w-3.5 shrink-0" />
          <span class="text-secondary truncate text-xs">
            {{ selectedTrackTitle || 'آهنگ انتخاب‌شده' }}
          </span>
          <Button
            v-if="!isEditing"
            type="button"
            icon="pi pi-times"
            text
            rounded
            size="small"
            aria-label="حذف آهنگ انتخاب‌شده"
            class="text-danger! hover:bg-danger-subtle! min-h-9! min-w-9!"
            @click="clearTrack"
          />
        </div>
        <small v-if="errors.track_id" class="text-danger mt-1 block text-xs">
          {{ errors.track_id }}
        </small>
      </div>

      <!-- Title -->
      <div>
        <label for="featured-title" class="text-secondary mb-1.5 block text-xs font-medium">
          عنوان <span class="text-danger">*</span>
        </label>
        <InputText
          id="featured-title"
          v-model="form.title"
          placeholder="عنوان مورد ویژه…"
          class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! w-full! rounded-xl!"
          :invalid="Boolean(errors.title)"
          :maxlength="FEATURED_TITLE_MAX"
          @input="errors.title = null"
        />
        <div class="mt-1 flex items-center justify-between text-xs">
          <span class="text-tertiary tabular-nums">
            {{ toPersianDigits(titleRuneCount) }} / {{ toPersianDigits(FEATURED_TITLE_MAX) }}
          </span>
          <span v-if="titleRuneCount > FEATURED_TITLE_MAX" class="text-danger">
            بیش از حد مجاز
          </span>
        </div>
        <small v-if="errors.title" class="text-danger mt-1 block text-xs">
          {{ errors.title }}
        </small>
      </div>

      <!-- Description -->
      <div>
        <label for="featured-description" class="text-secondary mb-1.5 block text-xs font-medium">
          توضیحات
        </label>
        <Textarea
          id="featured-description"
          v-model="form.description"
          placeholder="توضیحات مورد ویژه…"
          class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! w-full! rounded-xl!"
          :rows="3"
          :maxlength="FEATURED_DESC_MAX"
          @input="errors.description = null"
        />
        <div class="mt-1 flex items-center justify-between text-xs">
          <span class="text-tertiary tabular-nums">
            {{ toPersianDigits(descRuneCount) }} / {{ toPersianDigits(FEATURED_DESC_MAX) }}
          </span>
          <span v-if="descRuneCount > FEATURED_DESC_MAX" class="text-danger">
            بیش از حد مجاز
          </span>
        </div>
        <small v-if="errors.description" class="text-danger mt-1 block text-xs">
          {{ errors.description }}
        </small>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <!-- Status -->
        <div>
          <label for="featured-status" class="text-secondary mb-1.5 block text-xs font-medium">
            وضعیت
          </label>
          <Select
            input-id="featured-status"
            aria-label="وضعیت"
            v-model="form.status"
            :options="statusOptions"
            option-label="label"
            option-value="value"
            class="min-h-11! w-full!"
            :pt="{
              root: {
                class: 'rounded-xl! border-border-subtle! bg-surface-hover! text-primary!',
              },
              overlay: { class: 'bg-surface-popover! border-border-strong!' },
            }"
          />
        </div>

        <!-- Priority -->
        <div>
          <label for="featured-priority" class="text-secondary mb-1.5 block text-xs font-medium">
            اولویت
          </label>
          <InputNumber
            input-id="featured-priority"
            v-model="form.priority"
            :min="FEATURED_PRIORITY_MIN"
            :max="FEATURED_PRIORITY_MAX"
            class="w-full!"
            input-class="min-h-11! w-full! rounded-xl! border-border-subtle! bg-surface-hover! text-primary! tabular-nums!"
          />
          <small class="text-tertiary mt-1 block text-xs">
            عدد بین {{ toPersianDigits(FEATURED_PRIORITY_MIN) }} تا
            {{ toPersianDigits(FEATURED_PRIORITY_MAX) }}
          </small>
          <small v-if="errors.priority" class="text-danger mt-1 block text-xs">
            {{ errors.priority }}
          </small>
        </div>
      </div>

      <!-- Start / End date-time -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label for="featured-start-at" class="text-secondary mb-1.5 block text-xs font-medium">
            شروع از <span class="text-danger">*</span>
          </label>
          <div class="relative">
            <Calendar
              aria-hidden="true"
              class="text-tertiary pointer-events-none absolute top-1/2 inset-s-3 h-4 w-4 -translate-y-1/2"
            />
            <InputText
              id="featured-start-at"
              v-model="form.start_at_local"
              type="datetime-local"
              class="border-border-subtle! bg-surface-hover! text-primary! focus:border-accent! min-h-11! w-full! rounded-xl! ps-10!"
              :invalid="Boolean(errors.start_at)"
              @change="errors.start_at = null"
            />
          </div>
          <span class="text-tertiary mt-1 block text-[11px]">منطقه زمانی تهران (UTC+۳:۳۰)</span>
          <small v-if="errors.start_at" class="text-danger mt-1 block text-xs">
            {{ errors.start_at }}
          </small>
        </div>

        <div>
          <label for="featured-end-at" class="text-secondary mb-1.5 block text-xs font-medium">
            پایان در <span class="text-danger">*</span>
          </label>
          <div class="relative">
            <Calendar
              aria-hidden="true"
              class="text-tertiary pointer-events-none absolute top-1/2 inset-s-3 h-4 w-4 -translate-y-1/2"
            />
            <InputText
              id="featured-end-at"
              v-model="form.end_at_local"
              type="datetime-local"
              class="border-border-subtle! bg-surface-hover! text-primary! focus:border-accent! min-h-11! w-full! rounded-xl! ps-10!"
              :invalid="Boolean(errors.end_at)"
              @change="errors.end_at = null"
            />
          </div>
          <span class="text-tertiary mt-1 block text-[11px]">منطقه زمانی تهران (UTC+۳:۳۰)</span>
          <small v-if="errors.end_at" class="text-danger mt-1 block text-xs">
            {{ errors.end_at }}
          </small>
        </div>
      </div>

      <!-- Error feedback -->
      <div
        v-if="apiError"
        role="alert"
        class="bg-danger-subtle border-danger/25 text-danger rounded-xl border p-3 text-xs"
      >
        {{ apiError }}
      </div>
    </form>

    <template #footer>
      <div class="flex flex-wrap items-center justify-end gap-2.5" dir="rtl">
        <Button
          label="انصراف"
          text
          :disabled="saving"
          class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4!"
          @click="visible = false"
        />
        <Button
          :label="isEditing ? 'ذخیره تغییرات' : 'ایجاد مورد ویژه'"
          :icon="isEditing ? 'pi pi-check' : 'pi pi-plus'"
          :loading="saving"
          :disabled="!isFormReady"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4! disabled:opacity-50!"
          @click="handleSubmit"
        />
      </div>
    </template>
  </Dialog>

  <FeaturedTrackPicker v-model:visible="pickerVisible" @select="onTrackPicked" />
</template>

<script setup lang="ts">
import { Calendar, Music, Star } from 'lucide-vue-next'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import { computed, ref, watch } from 'vue'

import type {
  CreateFeaturedRequest,
  FeaturedListItem,
  FeaturedStatus,
  UpdateFeaturedRequest,
} from '@/services/api/featured'

import {
  FEATURED_DESC_MAX,
  FEATURED_PRIORITY_MAX,
  FEATURED_PRIORITY_MIN,
  FEATURED_TITLE_MAX,
  runeCount,
  toTehranLocal,
  toUtcIso,
} from '@/composables/admin/useAdminFeatured'
import { toPersianDigits } from '@/utils/persian'

import FeaturedTrackPicker from './FeaturedTrackPicker.vue'

const visible = defineModel<boolean>('visible', { default: false })

const props = defineProps<{
  apiError?: null | string
  item?: FeaturedListItem | null
  saving?: boolean
}>()

const emit = defineEmits<{
  save: [payload: CreateFeaturedRequest | UpdateFeaturedRequest]
}>()

const isEditing = computed(() => Boolean(props.item?.featured_id))
const pickerVisible = ref(false)

const form = ref<{
  description: string
  end_at_local: string
  priority: number
  start_at_local: string
  status: FeaturedStatus
  title: string
  track_id: string
}>({
  description: '',
  end_at_local: '',
  priority: FEATURED_PRIORITY_MIN,
  start_at_local: '',
  status: 'draft',
  title: '',
  track_id: '',
})

const errors = ref<Record<string, null | string>>({})
const selectedTrackTitle = ref('')

const statusOptions: Array<{ label: string; value: FeaturedStatus }> = [
  { label: 'پیش‌نویس', value: 'draft' },
  { label: 'فعال', value: 'published' },
  { label: 'غیرفعال', value: 'disabled' },
]

const titleRuneCount = computed(() => runeCount(form.value.title))
const descRuneCount = computed(() => runeCount(form.value.description))

const isFormReady = computed(() => {
  if (!form.value.track_id) return false
  if (!form.value.title.trim()) return false
  if (!form.value.start_at_local || !form.value.end_at_local) return false
  if (titleRuneCount.value > FEATURED_TITLE_MAX) return false
  if (descRuneCount.value > FEATURED_DESC_MAX) return false
  return true
})

function clearErrors() {
  errors.value = {}
}

function clearTrack() {
  form.value.track_id = ''
  selectedTrackTitle.value = ''
}

function hydrateFromItem(item: FeaturedListItem | null | undefined) {
  clearErrors()
  if (item) {
    form.value = {
      description: item.description || '',
      end_at_local: toTehranLocal(item.end_at ?? null) || '',
      priority: item.priority ?? FEATURED_PRIORITY_MIN,
      start_at_local: toTehranLocal(item.start_at ?? null) || '',
      status: item.status || 'draft',
      title: item.title || '',
      track_id: String(item.card?.id || item.track_id || ''),
    }
    selectedTrackTitle.value = item.card?.title || ''
  } else {
    form.value = {
      description: '',
      end_at_local: '',
      priority: FEATURED_PRIORITY_MIN,
      start_at_local: '',
      status: 'draft',
      title: '',
      track_id: '',
    }
    selectedTrackTitle.value = ''
  }
}

watch(
  () => [props.item, visible.value] as const,
  ([item, isOpen]) => {
    if (isOpen) hydrateFromItem(item)
  },
  { immediate: true },
)

function handleSubmit() {
  clearErrors()

  if (!form.value.track_id) {
    errors.value.track_id = 'انتخاب آهنگ الزامی است.'
    return
  }
  if (!form.value.title.trim()) {
    errors.value.title = 'عنوان الزامی است.'
    return
  }
  if (!form.value.start_at_local) {
    errors.value.start_at = 'تاریخ شروع الزامی است.'
    return
  }
  if (!form.value.end_at_local) {
    errors.value.end_at = 'تاریخ پایان الزامی است.'
    return
  }
  if (titleRuneCount.value > FEATURED_TITLE_MAX) {
    errors.value.title = `عنوان نباید بیش از ${toPersianDigits(FEATURED_TITLE_MAX)} نویسه باشد.`
    return
  }
  if (descRuneCount.value > FEATURED_DESC_MAX) {
    errors.value.description = `توضیحات نباید بیش از ${toPersianDigits(FEATURED_DESC_MAX)} نویسه باشد.`
    return
  }
  if (
    form.value.priority < FEATURED_PRIORITY_MIN ||
    form.value.priority > FEATURED_PRIORITY_MAX
  ) {
    errors.value.priority = `اولویت باید بین ${toPersianDigits(FEATURED_PRIORITY_MIN)} تا ${toPersianDigits(FEATURED_PRIORITY_MAX)} باشد.`
    return
  }

  const startAtUtc = toUtcIso(form.value.start_at_local)
  const endAtUtc = toUtcIso(form.value.end_at_local)

  if (!startAtUtc || !endAtUtc) {
    errors.value.start_at = 'فرمت تاریخ و زمان نامعتبر است.'
    return
  }
  if (new Date(startAtUtc) >= new Date(endAtUtc)) {
    errors.value.start_at = 'تاریخ شروع باید قبل از تاریخ پایان باشد.'
    return
  }

  const basePayload: CreateFeaturedRequest = {
    description: form.value.description.trim() || undefined,
    end_at: endAtUtc,
    priority: form.value.priority,
    start_at: startAtUtc,
    status: form.value.status,
    title: form.value.title.trim() || undefined,
    track_id: form.value.track_id,
  }

  emit('save', basePayload)
}

function onTrackPicked(track: { id: string; title: string }) {
  form.value.track_id = track.id
  selectedTrackTitle.value = track.title
  errors.value.track_id = null
}
</script>
