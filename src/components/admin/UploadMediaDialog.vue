<template>
  <Dialog
    v-model:visible="visibleInternal"
    modal
    :closable="!uploading"
    :draggable="false"
    :header="dialogTitle"
    :style="{ width: 'min(520px, calc(100vw - 2rem))' }"
    :pt="{
      root: {
        dir: 'rtl',
        class:
          'glass-elevated! rounded-2xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
      },
      header: { class: 'bg-transparent! border-0! px-5! pt-5! pb-3! text-primary!' },
      content: { class: 'bg-transparent! px-5! pt-0! pb-5!' },
      mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
    }"
  >
    <div dir="rtl" class="space-y-4">
      <p class="text-secondary text-sm leading-relaxed">
        {{ description }}
      </p>

      <FileUpload
        :name="fieldName"
        :choose-label="chooseLabel"
        upload-label="آپلود"
        cancel-label="لغو"
        :auto="false"
        :custom-upload="true"
        :disabled="uploading"
        :accept="accept"
        :max-file-size="maxFileSize"
        drag-drop
        class="w-full"
        @uploader="onCustomUpload"
      />

      <div v-if="uploading || progress > 0" class="space-y-1.5">
        <ProgressBar :value="progress" />
        <p class="text-tertiary text-end text-xs tabular-nums">
          {{ toPersianDigits(progress) }}٪
        </p>
      </div>

      <div
        v-if="uploadedUrl"
        class="border-border-subtle bg-surface-hover text-secondary rounded-xl border px-3 py-2 text-xs"
      >
        <span class="me-1">نشانی آپلودشده:</span>
        <span class="text-accent font-mono break-all" dir="ltr">{{ uploadedUrl }}</span>
      </div>

      <div class="flex justify-end gap-2 pt-2">
        <Button
          label="بستن"
          severity="secondary"
          text
          :disabled="uploading"
          class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4!"
          @click="close"
        />
      </div>
    </div>
  </Dialog>
</template>

<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import FileUpload, { type FileUploadUploaderEvent } from 'primevue/fileupload'
import ProgressBar from 'primevue/progressbar'
import { useToast } from 'primevue/usetoast'
import { computed, ref, watch } from 'vue'

import type { UploadFieldName } from '@/services/api/media/routes'

import { type UploadResponse, useMediaApi } from '@/services/api/media'
import { toPersianDigits } from '@/utils/persian'

type UploadKind = 'album-cover' | 'artist-image' | 'track-audio' | 'track-cover'

const props = defineProps<{
  kind: UploadKind
  modelValue: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'uploaded', url: string): void
}>()

const toast = useToast()
const mediaApi = useMediaApi()
const uploading = ref(false)
const uploadedUrl = ref('')
const progress = ref(0)

const visibleInternal = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const fieldName = computed(() => {
  switch (props.kind) {
    case 'album-cover':
      return 'albumCover'
    case 'artist-image':
      return 'artistImage'
    case 'track-audio':
      return 'trackAudio'
    case 'track-cover':
      return 'trackCover'
    default:
      return ''
  }
})

const accept = computed(() => {
  switch (props.kind) {
    case 'track-audio':
      return 'audio/*'
    default:
      return 'image/*'
  }
})

const maxFileSize = computed(() => (props.kind === 'track-audio' ? 30 : 5) * 1024 * 1024)

const chooseLabel = computed(() =>
  props.kind === 'track-audio' ? 'انتخاب فایل صوتی' : 'انتخاب تصویر',
)

const dialogTitle = computed(() => {
  switch (props.kind) {
    case 'album-cover':
      return 'آپلود کاور آلبوم'
    case 'artist-image':
      return 'آپلود تصویر هنرمند'
    case 'track-audio':
      return 'آپلود فایل صوتی آهنگ'
    case 'track-cover':
      return 'آپلود کاور آهنگ'
    default:
      return 'آپلود رسانه'
  }
})

const description = computed(() => {
  switch (props.kind) {
    case 'album-cover':
      return 'یک تصویر کاور با حداکثر حجم ۵ مگابایت برای آلبوم آپلود کنید.'
    case 'artist-image':
      return 'یک تصویر با حداکثر حجم ۵ مگابایت برای هنرمند آپلود کنید.'
    case 'track-audio':
      return 'یک فایل صوتی با حداکثر حجم ۳۰ مگابایت برای آهنگ آپلود کنید.'
    case 'track-cover':
      return 'یک تصویر کاور با حداکثر حجم ۵ مگابایت برای آهنگ آپلود کنید.'
    default:
      return ''
  }
})

watch(visibleInternal, (val) => {
  if (!val) {
    uploading.value = false
    uploadedUrl.value = ''
    progress.value = 0
  }
})

function close() {
  visibleInternal.value = false
}

async function onCustomUpload(event: FileUploadUploaderEvent) {
  const files = Array.isArray(event.files) ? event.files : event.files ? [event.files] : []
  const file = files[0]
  if (!file) return

  uploading.value = true
  uploadedUrl.value = ''
  progress.value = 0

  try {
    const response: UploadResponse = await mediaApi.uploadAdminMedia(
      fieldName.value as UploadFieldName,
      file,
      {
        silent: false,
      },
      {
        onUploadProgress(progressEvent) {
          if (!progressEvent.total) return
          progress.value = Math.round((progressEvent.loaded / progressEvent.total) * 100)
        },
      },
    )

    const url = response?.url
    if (!url) {
      throw new Error('نشانی فایل از سرور دریافت نشد.')
    }

    uploadedUrl.value = url
    emit('uploaded', url)

    toast.add({
      detail: file.name,
      life: 2500,
      severity: 'success',
      summary: response.duplicate ? 'فایل از قبل وجود داشت' : 'آپلود با موفقیت انجام شد',
    })
  } catch {
    toast.add({
      detail: 'آپلود فایل با خطا مواجه شد.',
      life: 3000,
      severity: 'error',
      summary: 'آپلود ناموفق بود',
    })
  } finally {
    uploading.value = false
    progress.value = progress.value === 0 ? 0 : 100
  }
}
</script>
