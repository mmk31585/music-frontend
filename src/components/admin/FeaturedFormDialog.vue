<template>
  <Dialog
    v-model:visible="visible"
    modal
    :closable="saving!"
    :draggable="false"
    :style="{ width: '560px' }"
    :pt="{
      root: { class: 'border-white/6! bg-surface-raised! rounded-2xl! shadow-2xl!' },
      header: { class: 'bg-transparent! border-0! pb-2!' },
      content: { class: 'bg-transparent! px-6! pt-0! pb-2!' },
      footer: { class: 'bg-transparent! border-0!' },
      mask: { class: 'surface-card!' },
    }"
  >
    <template #header>
      <div class="flex items-center gap-3">
        <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
          <Star aria-hidden="true" class="text-emerald-400" />
        </div>
        <div>
          <h3 class="text-base font-semibold text-white">
            {{ isEditing ? $t('featured.edit_featured') : $t('featured.create_featured') }}
          </h3>
          <p class="text-xs text-slate-500">
            {{ isEditing ? $t('featured.edit_desc') : $t('featured.create_desc') }}
          </p>
        </div>
      </div>
    </template>

    <form @submit.prevent="handleSubmit" class="mt-4 space-y-5">
      <!-- Track picker -->
      <div>
        <label class="mb-1.5 block text-xs font-medium text-slate-400">
          {{ $t('featured.track') }} <span class="text-red-400">*</span>
        </label>
        <div class="flex gap-2">
          <InputText
            v-model="form.track_id"
            placeholder="{{ $t('featured.track_id_placeholder') }}"
            class="flex-1 rounded-xl! border-white/8! bg-white/3! text-white! placeholder:text-slate-600! focus:border-emerald-500/40!"
            readonly
          />
          <Button
            icon="pi pi-search"
            label="{{ $t('featured.pick_track') }}"
            outlined
            severity="secondary"
            class="rounded-xl! border-white/8! bg-white/3! hover:bg-white/8!"
            @click="openTrackPicker"
          />
        </div>
        <div v-if="form.track_id" class="mt-2 flex items-center gap-2">
          <Music aria-hidden="true" class="text-xs text-slate-500" />
          <span class="text-xs text-slate-400">{{ selectedTrackTitle }}</span>
          <Button
            icon="pi pi-times"
            text
            size="small"
            class="text-xs text-red-400! hover:text-red-300!"
            @click="clearTrack"
          />
        </div>
        <small v-if="errors.track_id" class="mt-1 block text-xs text-red-400">
          {{ errors.track_id }}
        </small>
      </div>

      <!-- Title -->
      <div>
        <label class="mb-1.5 block text-xs font-medium text-slate-400">
          {{ $t('featured.title') }} <span class="text-red-400">*</span>
        </label>
        <InputText
          v-model="form.title"
          placeholder="{{ $t('featured.title_placeholder') }}"
          class="w-full rounded-xl! border-white/8! bg-white/3! text-white! placeholder:text-slate-600! focus:border-emerald-500/40!"
          :invalid="!!errors.title"
          :maxlength="FEATURED_TITLE_MAX"
          @input="onTitleInput"
        />
        <div class="flex justify-between mt-1">
          <span class="text-xs">
            {{ titleRuneCount }} / {{ FEATURED_TITLE_MAX }}
          </span>
          <span
            v-if="titleRuneCount > FEATURED_TITLE_MAX"
            class="text-xs text-red-400"
          >
            {{ $t('featured.title_too_long') }}
          </span>
        </div>
        <small v-if="errors.title" class="mt-1 block text-xs text-red-400">
          {{ errors.title }}
        </small>
      </div>

      <!-- Description -->
      <div>
        <label class="mb-1.5 block text-xs font-medium text-slate-400">
          {{ $t('featured.description') }}
        </label>
        <InputTextarea
          v-model="form.description"
          placeholder="{{ $t('featured.description_placeholder') }}"
          class="w-full rounded-xl! border-white/8! bg-white/3! text-white! placeholder:text-slate-600! focus:border-emerald-500/40!"
          :rows="3"
          :maxlength="FEATURED_DESC_MAX"
          @input="onDescInput"
        />
        <div class="flex justify-between mt-1">
          <span class="text-xs">
            {{ descRuneCount }} / {{ FEATURED_DESC_MAX }}
          </span>
          <span
            v-if="descRuneCount > FEATURED_DESC_MAX"
            class="text-xs text-red-400"
          >
            {{ $t('featured.desc_too_long') }}
          </span>
        </div>
        <small v-if="errors.description" class="mt-1 block text-xs text-red-400">
          {{ errors.description }}
        </small>
      </div>

      <!-- Status -->
      <div>
        <label class="mb-1.5 block text-xs font-medium text-slate-400">
          {{ $t('featured.status') }}
        </label>
        <Select
          v-model="form.status"
          :options="statusOptions"
          optionLabel="label"
          optionValue="value"
          class="w-full"
          input-class="rounded-xl! border-white/8! bg-white/3! text-white!"
          panel-class="bg-surface-overlay! border-white/8!"
        />
      </div>

      <!-- Priority -->
      <div>
        <label class="mb-1.5 block text-xs font-medium text-slate-400">
          {{ $t('featured.priority') }}
        </label>
        <InputNumber
          v-model="form.priority"
          :min="FEATURED_PRIORITY_MIN"
          :max="FEATURED_PRIORITY_MAX"
          class="w-full rounded-xl! border-white/8! bg-white/3! text-white!"
          input-class="w-full rounded-xl! border-white/8! bg-white/3! text-white!"
        />
        <small class="mt-1 block text-xs text-slate-500">
          {{ $t('featured.priority_hint', { min: FEATURED_PRIORITY_MIN, max: FEATURED_PRIORITY_MAX }) }}
        </small>
        <small v-if="errors.priority" class="mt-1 block text-xs text-red-400">
          {{ errors.priority }}
        </small>
      </div>

      <!-- Start / End date-time -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="mb-1.5 block text-xs font-medium text-slate-400">
            {{ $t('featured.starts_at') }} <span class="text-red-400">*</span>
          </label>
          <div class="relative">
            <Calendar
              aria-hidden="true"
              class="absolute left-3 top-3 text-xs text-slate-500"
            />
            <InputText
              v-model="form.start_at_local"
              type="datetime-local"
              class="w-full pl-9 rounded-xl! border-white/8! bg-white/3! text-white! focus:border-emerald-500/40!"
              :invalid="!!errors.start_at"
              @change="onStartAtChange"
            />
          </div>
          <span class="text-[10px] text-slate-500">Asia/Tehran</span>
          <small v-if="errors.start_at" class="mt-1 block text-xs text-red-400">
            {{ errors.start_at }}
          </small>
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-medium text-slate-400">
            {{ $t('featured.ends_at') }} <span class="text-red-400">*</span>
          </label>
          <div class="relative">
            <Calendar
              aria-hidden="true"
              class="absolute left-3 top-3 text-xs text-slate-500"
            />
            <InputText
              v-model="form.end_at_local"
              type="datetime-local"
              class="w-full pl-9 rounded-xl! border-white/8! bg-white/3! text-white! focus:border-emerald-500/40!"
              :invalid="!!errors.end_at"
              @change="onEndAtChange"
            />
          </div>
          <span class="text-[10px] text-slate-500">Asia/Tehran</span>
          <small v-if="errors.end_at" class="mt-1 block text-xs text-red-400">
            {{ errors.end_at }}
          </small>
        </div>
      </div>

      <!-- Backend validation errors -->
      <div v-if="apiError" class="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
        <span class="text-xs text-red-400">{{ apiError }}</span>
      </div>
    </form>

    <template #footer>
      <div class="flex justify-end gap-2">
        <Button
          label="{{ $t('common.cancel') }}"
          text
          :disabled="saving"
          class="text-slate-400! hover:text-white!"
          @click="visible = false"
        />
        <Button
          :label="isEditing ? $t('featured.save_changes') : $t('featured.create_featured')"
          :icon="isEditing ? 'pi pi-check' : 'pi pi-plus'"
          :loading="saving"
          :disabled="!formIsValid()"
          class="rounded-xl! bg-emerald-500! text-black! hover:bg-emerald-400! disabled:opacity-50!"
          @click="handleSubmit"
        />
      </div>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { Calendar, Music, Star } from 'lucide-vue-next'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import InputTextarea from 'primevue/textarea'
import { computed, ref, watch } from 'vue'

import {
  FEATURED_DESC_MAX,
  FEATURED_PRIORITY_MAX,
  FEATURED_PRIORITY_MIN,
  FEATURED_TITLE_MAX,
  runeCount,
  toTehranLocal,
  toUtcIso,
  useAdminFeatured,
} from '@/composables/admin/useAdminFeatured'
import { useFeaturedApi } from '@/services/api/featured'

const visible = defineModel<boolean>({ default: false })

/* eslint-disable-next-line @typescript-eslint/no-unused-vars */
const props = defineProps<{
  item?: any | null
  saving?: boolean
}>()

const emit = defineEmits<{
  delete: [item: any]
  save: [payload: any]
}>()

const { FEATURED_DESC_MAX, FEATURED_PRIORITY_MAX, FEATURED_PRIORITY_MIN, FEATURED_TITLE_MAX, runeCount, toTehranLocal, toUtcIso } = useAdminFeatured()
const featuredApi = useFeaturedApi()

const isEditing = computed(() => !!props.item)

const form = ref({
  description: '',
  end_at_local: '',
  priority: FEATURED_PRIORITY_MIN,
  start_at_local: '',
  status: 'draft',
  title: '',
  track_id: '',
})

const errors = ref<Record<string, string>>({})
const apiError = ref<null | string>(null)
const selectedTrackTitle = ref('')

const statusOptions = [
  { label: 'پیش‌نویس', value: 'draft' },
  { label: 'فعال', value: 'published' },
  { label: 'غیرفعال', value: 'disabled' },
]

const titleRuneCount = computed(() => runeCount(form.value.title))
const descRuneCount = computed(() => runeCount(form.value.description))

function clearTrack() {
  form.value.track_id = ''
  selectedTrackTitle.value = ''
}

function formIsValid(): boolean {
  if (!form.value.track_id) return false
  if (!form.value.title?.trim()) return false
  if (!form.value.start_at_local) return false
  if (!form.value.end_at_local) return false
  if (titleRuneCount.value > FEATURED_TITLE_MAX) return false
  if (descRuneCount.value > FEATURED_DESC_MAX) return false
  return true
}

function onDescInput() {
  errors.value.description = null
}

function onEndAtChange() {
  errors.value.end_at = null
}

function onStartAtChange() {
  errors.value.start_at = null
}

function onTitleInput() {
  errors.value.title = null
}

function openTrackPicker() {
  // Emit to parent to open track picker
  // This is handled by the parent FeaturedList component
}

watch(
  () => props.item,
  (item) => {
    clearErrors()
    if (item) {
      form.value.track_id = item.card?.id || item.track_id || ''
      form.value.title = item.title || ''
      form.value.description = item.description || ''
      form.value.priority = item.priority ?? FEATURED_PRIORITY_MIN
      form.value.status = item.status || 'draft'
      form.value.start_at_local = toTehranLocal(item.start_at ?? null) || ''
      form.value.end_at_local = toTehranLocal(item.end_at ?? null) || ''
      selectedTrackTitle.value = item.card?.title || ''
    } else {
      form.value.track_id = ''
      form.value.title = ''
      form.value.description = ''
      form.value.priority = FEATURED_PRIORITY_MIN
      form.value.status = 'draft'
      form.value.start_at_local = ''
      form.value.end_at_local = ''
      selectedTrackTitle.value = ''
    }
  },
  { immediate: true },
)

function clearErrors() {
  Object.keys(errors.value).forEach((key) => delete errors.value[key])
  apiError.value = null
}

async function handleSubmit() {
  clearErrors()

  if (!form.value.track_id) {
    errors.value.track_id = 'انتخاب آهنگ الزامی است'
    return
  }
  if (!form.value.title?.trim()) {
    errors.value.title = 'عنوان الزامی است'
    return
  }
  if (!form.value.start_at_local) {
    errors.value.start_at = 'تاریخ شروع الزامی است'
    return
  }
  if (!form.value.end_at_local) {
    errors.value.end_at = 'تاریخ پایان الزامی است'
    return
  }
  if (titleRuneCount.value > FEATURED_TITLE_MAX) {
    errors.value.title = 'عنوان بیش از ۱۲۰ نویسه است'
    return
  }
  if (descRuneCount.value > FEATURED_DESC_MAX) {
    errors.value.description = 'توضیحات بیش از ۴۰۰ نویسه است'
    return
  }

  const startAtUtc = toUtcIso(form.value.start_at_local)
  const endAtUtc = toUtcIso(form.value.end_at_local)

  if (startAtUtc && endAtUtc && new Date(startAtUtc) >= new Date(endAtUtc)) {
    errors.value.start_at = 'تاریخ شروع باید قبل از تاریخ پایان باشد'
    return
  }

  const payload: any = {
    description: form.value.description.trim() || undefined,
    end_at: endAtUtc,
    priority: form.value.priority,
    start_at: startAtUtc,
    status: form.value.status,
    title: form.value.title.trim() || undefined,
    track_id: form.value.track_id,
  }

  try {
    if (isEditing.value && props.item?.featured_id) {
      await featuredApi.updateFeatured(props.item.featured_id, payload)
    } else {
      await featuredApi.createFeatured(payload)
    }
    emit('save', payload)
    visible.value = false
  } catch (err: any) {
    // Backend validation errors
    const msg = err?.message ?? 'خطا در ذخیره'
    // Try to extract field-specific errors
    apiError.value = msg
  }
}
</script>
