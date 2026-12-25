<template>
  <div dir="rtl" class="mx-auto w-full max-w-3xl px-4 py-6 md:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="رسانه‌ها"
      title="آپلود موزیک‌ویدیو"
      description="یک موزیک‌ویدیوی رسمی (MV) برای آهنگ انتخاب‌شده آپلود و همگام‌سازی کنید."
    />

    <!-- Step progress indicator -->
    <div class="mb-8 flex flex-wrap items-center gap-2 sm:gap-3">
      <div v-for="(step, i) in steps" :key="step.key" class="flex items-center gap-2">
        <div
          class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors duration-300 motion-reduce:transition-none"
          :class="stepClass(i)"
        >
          <Check v-if="stepComplete(i)" aria-hidden="true" class="h-3.5 w-3.5" />
          <span v-else class="tabular-nums">{{ toPersianDigits(i + 1) }}</span>
        </div>
        <span
          class="hidden text-xs font-medium sm:block"
          :class="currentStep >= i ? 'text-primary' : 'text-tertiary'"
        >
          {{ step.label }}
        </span>
        <ChevronLeft
          v-if="i < steps.length - 1"
          aria-hidden="true"
          class="text-tertiary h-3.5 w-3.5"
        />
      </div>
    </div>

    <!-- Step 1: Select Track -->
    <section class="glass-panel border-border-subtle mb-6 rounded-2xl border p-4 sm:p-5">
      <h2 class="text-primary mb-3 text-sm font-semibold">۱. انتخاب آهنگ</h2>
      <div class="relative">
        <Search
          aria-hidden="true"
          class="text-tertiary pointer-events-none absolute top-1/2 inset-s-3 h-4 w-4 -translate-y-1/2"
        />
        <InputText
          v-model="searchQuery"
          placeholder="جستجوی آهنگ بر اساس عنوان یا نام هنرمند…"
          aria-label="جستجوی آهنگ برای آپلود موزیک‌ویدیو"
          class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! w-full! rounded-xl! ps-10! pe-10! text-sm!"
          @input="onSearchInput"
        />
        <Loader2
          v-if="searching"
          aria-hidden="true"
          class="text-tertiary absolute top-1/2 inset-e-3 h-4 w-4 -translate-y-1/2 animate-spin motion-reduce:animate-none"
        />
      </div>

      <TransitionGroup name="track-list" tag="div" class="mt-3 space-y-1.5">
        <button
          v-for="track in searchResults"
          :key="String(track.id)"
          type="button"
          class="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-start transition-colors motion-reduce:transition-none"
          :class="
            selectedTrack?.id === track.id
              ? 'border-accent/40 bg-accent-subtle'
              : 'border-transparent hover:bg-surface-hover'
          "
          @click="selectTrack(track)"
        >
          <div
            class="border-border-subtle bg-surface-2 h-10 w-10 shrink-0 overflow-hidden rounded-lg border"
          >
            <img
              v-if="track.cover_url"
              :src="track.cover_url"
              :alt="track.title"
              class="h-full w-full object-cover"
              @error="($event.target as HTMLImageElement).style.display = 'none'"
            />
            <div v-else class="flex h-full items-center justify-center">
              <Music aria-hidden="true" class="text-tertiary h-4 w-4" />
            </div>
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-primary truncate text-sm font-medium" dir="auto">{{ track.title }}</p>
            <p class="text-tertiary mt-0.5 truncate text-xs">
              {{ track.artist_name || 'هنرمند ناشناس' }}
            </p>
          </div>
          <CheckCircle
            v-if="selectedTrack?.id === track.id"
            aria-hidden="true"
            class="text-accent h-5 w-5 shrink-0"
          />
        </button>

        <div
          v-if="searchQuery.trim() && !searching && searchResults.length === 0"
          key="empty-search"
          class="text-tertiary py-8 text-center text-sm"
        >
          آهنگی مطابق با «{{ searchQuery }}» یافت نشد.
        </div>
      </TransitionGroup>

      <!-- Track Preview Player -->
      <Transition name="fade-slide">
        <div
          v-if="selectedTrack && selectedTrack.audio_url"
          class="border-border-subtle bg-surface-hover/40 mt-4 rounded-xl border p-3.5"
        >
          <div class="text-secondary mb-2 flex items-center gap-2 text-xs">
            <Headphones aria-hidden="true" class="text-accent h-4 w-4 shrink-0" />
            <span class="truncate">پیش‌نمایش صوتی — {{ selectedTrack.title }}</span>
          </div>
          <AdminAudioPreview :src="previewAudioUrl" />
        </div>
      </Transition>
    </section>

    <!-- Step 2: Upload Video File -->
    <section class="glass-panel border-border-subtle mb-6 rounded-2xl border p-4 sm:p-5">
      <div class="mb-3 flex items-center justify-between gap-2">
        <h2 class="text-primary text-sm font-semibold">۲. آپلود فایل ویدیو</h2>
        <Button
          v-if="uploadedFile && !uploading"
          type="button"
          label="تغییر فایل"
          text
          size="small"
          class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-3!"
          @click="triggerFileInput"
        />
      </div>

      <button
        type="button"
        class="flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors duration-200 motion-reduce:transition-none"
        :class="dropZoneClass"
        @click="triggerFileInput"
        @dragover.prevent="dragOver = true"
        @dragleave.prevent="dragOver = false"
        @drop.prevent="onFileDrop"
      >
        <div
          class="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl transition-transform duration-300 motion-reduce:transition-none"
          :class="
            uploadedFileUrl
              ? 'bg-accent-subtle'
              : dragOver
                ? 'bg-accent-subtle scale-110 motion-reduce:scale-100'
                : 'bg-surface-hover'
          "
        >
          <i
            aria-hidden="true"
            class="text-2xl"
            :class="
              uploadedFileUrl
                ? 'pi pi-check-circle text-accent'
                : dragOver
                  ? 'pi pi-arrow-down text-accent'
                  : 'pi pi-cloud-upload text-secondary'
            "
          />
        </div>
        <template v-if="!uploadedFile">
          <p class="text-primary text-sm font-medium">
            {{ dragOver ? 'فایل ویدیو را اینجا رها کنید' : 'برای انتخاب ویدیو کلیک کنید یا آن را بکشید' }}
          </p>
          <p class="text-tertiary mt-1 text-xs">
            فرمت‌های مجاز: MP4، WebM، MOV — حداکثر {{ toPersianDigits(MAX_VIDEO_MB) }} مگابایت
          </p>
        </template>
        <template v-else>
          <p class="text-primary max-w-full truncate text-sm font-medium" dir="ltr">
            {{ uploadedFile.name }}
          </p>
          <p class="text-tertiary mt-1 text-xs tabular-nums">
            {{ toPersianDigits((uploadedFile.size / (1024 * 1024)).toFixed(1)) }} مگابایت
          </p>
        </template>
      </button>

      <input
        ref="fileInputRef"
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        class="hidden"
        @change="onFileChange"
      />

      <!-- Upload progress -->
      <Transition name="fade-slide">
        <div v-if="uploading" class="mt-4">
          <div class="mb-1.5 flex items-center justify-between text-xs">
            <span class="text-secondary">در حال آپلود به سرور…</span>
            <span class="text-primary tabular-nums">{{ toPersianDigits(uploadProgress) }}٪</span>
          </div>
          <div class="bg-surface-active h-2 overflow-hidden rounded-full">
            <div
              class="bg-accent h-full w-full origin-right rounded-full transition-transform duration-300 motion-reduce:transition-none"
              :style="{ transform: `scaleX(${uploadProgress / 100})` }"
            />
          </div>
        </div>
      </Transition>

      <!-- Upload success -->
      <Transition name="fade-slide">
        <div
          v-if="uploadedFileUrl && !uploading"
          class="bg-success-subtle text-success mt-3 flex items-center gap-2 rounded-xl px-4 py-3 text-sm"
        >
          <CheckCircle aria-hidden="true" class="h-4 w-4 shrink-0" />
          <span>ویدیو با موفقیت آپلود شد و آماده ثبت است.</span>
        </div>
      </Transition>
    </section>

    <!-- Step 3: Sync & Submit -->
    <section class="glass-panel border-border-subtle mb-6 rounded-2xl border p-4 sm:p-5">
      <h2 class="text-primary mb-3 text-sm font-semibold">۳. همگام‌سازی و ثبت نهایی</h2>

      <Transition name="fade-slide">
        <div v-if="selectedTrack" class="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label for="mv-start-ms" class="text-secondary mb-1.5 block text-xs font-medium">
              فاصله شروع صدا (میلی‌ثانیه)
            </label>
            <InputNumber
              input-id="mv-start-ms"
              v-model="trackStartMs"
              :min="0"
              :max="300000"
              :step="100"
              class="w-full"
              input-class="border-border-subtle! bg-surface-hover! text-primary! min-h-11! w-full! rounded-xl! tabular-nums"
              placeholder="0"
            />
            <p class="text-tertiary mt-1 text-xs">
              تأخیر در شروع پخش صدای آهنگ (در صورت ناهماهنگی تصویر و صدا)
            </p>
          </div>
          <div>
            <label for="mv-end-ms" class="text-secondary mb-1.5 block text-xs font-medium">
              فاصله پایان صدا (میلی‌ثانیه)
            </label>
            <InputNumber
              input-id="mv-end-ms"
              v-model="trackEndMs"
              :min="0"
              :max="300000"
              :step="100"
              class="w-full"
              input-class="border-border-subtle! bg-surface-hover! text-primary! min-h-11! w-full! rounded-xl! tabular-nums"
              placeholder="0"
            />
            <p class="text-tertiary mt-1 text-xs">
              کوتاه کردن صدای آهنگ از انتها (در صورت نیاز)
            </p>
          </div>
        </div>
      </Transition>

      <div class="bg-info-subtle text-info mb-4 flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm">
        <Info aria-hidden="true" class="mt-0.5 h-4 w-4 shrink-0" />
        <span class="leading-relaxed">
          ویدیو پس از ثبت پردازش می‌شود (صدای آن با آهنگ انتخاب‌شده جایگزین می‌گردد) و به‌عنوان
          موزیک‌ویدیوی رسمی منتشر خواهد شد.
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <Button
          label="ثبت موزیک‌ویدیوی رسمی"
          icon="pi pi-cloud-upload"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-5! disabled:opacity-50!"
          :disabled="!selectedTrack || !uploadedFileUrl || submitting || uploading"
          :loading="submitting"
          @click="submitMV"
        />
        <Button
          v-if="submittedVideoId"
          label="مشاهده ویدیو"
          icon="pi pi-external-link"
          severity="secondary"
          class="border-border-subtle! bg-surface-hover! text-primary! hover:bg-surface-active! min-h-11! rounded-xl! border! px-4!"
          @click="viewVideo"
        />
        <Button
          v-if="submittedVideoId"
          label="بازگشت به آهنگ‌ها"
          icon="pi pi-arrow-right"
          severity="secondary"
          text
          class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4!"
          @click="goToTracks"
        />
      </div>
    </section>

    <!-- Status card -->
    <Transition name="fade-slide">
      <div
        v-if="statusMessage"
        role="status"
        class="rounded-2xl border p-4 text-sm"
        :class="
          statusError
            ? 'border-danger/25 bg-danger-subtle text-danger'
            : 'border-success/25 bg-success-subtle text-success'
        "
      >
        <div class="flex items-center gap-2">
          <component
            :is="statusError ? CircleAlert : CheckCircle"
            aria-hidden="true"
            class="h-4.5 w-4.5 shrink-0"
          />
          <span>{{ statusMessage }}</span>
        </div>
      </div>
    </Transition>

    <!-- Processing info after successful submit -->
    <Transition name="fade-slide">
      <div
        v-if="submittedVideoId && !statusError"
        class="glass-panel border-border-subtle mt-4 overflow-hidden rounded-2xl border"
      >
        <div class="bg-accent-subtle/60 flex items-center gap-3 p-4">
          <div class="bg-accent-subtle flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
            <Loader2 aria-hidden="true" class="text-accent h-5 w-5 animate-spin motion-reduce:animate-none" />
          </div>
          <div>
            <p class="text-primary text-sm font-medium">ویدیوی شما در حال پردازش است…</p>
            <p class="text-tertiary mt-0.5 text-xs">
              این فرایند معمولاً بین {{ toPersianDigits(1) }} تا {{ toPersianDigits(5) }} دقیقه
              زمان می‌برد.
            </p>
          </div>
        </div>
        <div class="border-border-subtle border-t px-4 py-3">
          <p class="text-secondary text-xs leading-relaxed">
            صدای آهنگ انتخاب‌شده روی ویدیو قرار می‌گیرد. پردازش در پس‌زمینه انجام می‌شود و می‌توانید
            این صفحه را ببندید و بعداً وضعیت آن را بررسی کنید.
          </p>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import {
  Check,
  CheckCircle,
  ChevronLeft,
  CircleAlert,
  Headphones,
  Info,
  Loader2,
  Music,
  Search,
} from 'lucide-vue-next'
import Button from 'primevue/button'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import { useToast } from 'primevue/usetoast'
import { computed, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import type { Track } from '@/services/api/catalog/tracks'

import { AdminSectionHeader } from '@/components/admin'
import AdminAudioPreview from '@/components/admin/AdminAudioPreview.vue'
import { useRequest } from '@/composables/useRequest'
import { useTracksApi } from '@/services/api/catalog/tracks/routes'
import { useMediaApi } from '@/services/api/media/routes'
import { useUserAuthStore } from '@/stores/user-auth'
import { toPersianDigits } from '@/utils/persian'

// Matches backend/internal/modules/media/handler.go hardLimit = 60 << 20
const MAX_VIDEO_MB = 60
const MAX_VIDEO_BYTES = MAX_VIDEO_MB * 1024 * 1024
const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/quicktime', 'video/webm'])

const tracksApi = useTracksApi()
const mediaApi = useMediaApi()
const router = useRouter()
const authStore = useUserAuthStore()
const previewAudioUrl = computed<null | string>(() => {
  const t = selectedTrack.value
  if (!t?.id) return null
  const apiBase = String(import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '')
  const streamUrl = `${apiBase}/admin/player/tracks/${encodeURIComponent(String(t.id))}/stream`
  const token = authStore.token
  return token ? `${streamUrl}?token=${encodeURIComponent(token)}` : (t.audio_url ?? streamUrl)
})

const toast = useToast()

// ── Steps ──
const steps = [
  { key: 'track', label: 'انتخاب آهنگ' },
  { key: 'upload', label: 'آپلود ویدیو' },
  { key: 'submit', label: 'ثبت نهایی' },
]

const currentStep = computed(() => {
  if (submittedVideoId.value) return 3
  if (uploadedFileUrl.value && selectedTrack.value) return 2
  if (selectedTrack.value) return 1
  return 0
})

function stepClass(i: number) {
  if (currentStep.value > i) return 'bg-accent text-accent-text'
  if (currentStep.value === i) return 'bg-accent-subtle text-accent ring-1 ring-accent/40'
  return 'bg-surface-active text-tertiary'
}

function stepComplete(i: number) {
  return currentStep.value > i
}

// ── Track search ──
const searchQuery = ref('')
const searching = ref(false)
const searchResults = ref<Track[]>([])
const selectedTrack = ref<null | Track>(null)
let searchTimer: null | ReturnType<typeof setTimeout> = null
let lastSearchTerm = ''

onUnmounted(() => {
  if (searchTimer) clearTimeout(searchTimer)
})

function onSearchInput() {
  if (searchTimer) clearTimeout(searchTimer)
  const q = searchQuery.value.trim()
  lastSearchTerm = q
  if (!q) {
    searchResults.value = []
    searching.value = false
    return
  }
  searching.value = true
  searchTimer = setTimeout(async () => {
    try {
      const tracks = await tracksApi.getTracks({ limit: 10, q })
      if (lastSearchTerm !== q) return
      searchResults.value = tracks || []
    } catch {
      if (lastSearchTerm === q) searchResults.value = []
    } finally {
      if (lastSearchTerm === q) searching.value = false
    }
  }, 300)
}

function selectTrack(track: Track) {
  selectedTrack.value = track
  if (track.id) {
    tracksApi
      .getTrack(track.id)
      .then((fullTrack) => {
        if (fullTrack && selectedTrack.value?.id === track.id) {
          selectedTrack.value = fullTrack
        }
      })
      .catch(() => {})
  }
}

// ── Sync offsets ──
const trackStartMs = ref(0)
const trackEndMs = ref(0)

// ── File upload ──
const fileInputRef = ref<HTMLInputElement | null>(null)
const uploadedFile = ref<File | null>(null)
const uploadedFileUrl = ref('')
const uploading = ref(false)
const uploadProgress = ref(0)
const dragOver = ref(false)

const dropZoneClass = computed(() => {
  if (uploadedFileUrl.value) return 'border-accent/40 bg-accent-subtle/20'
  if (dragOver.value) return 'border-accent/60 bg-accent-subtle/30 scale-[1.01] motion-reduce:scale-100'
  return 'border-border-default hover:border-accent/40 hover:bg-surface-hover/50'
})

function handleFile(file: File) {
  if (!ALLOWED_VIDEO_TYPES.has(file.type) && !/\.(mp4|webm|mov)$/i.test(file.name)) {
    toast.add({
      detail: 'لطفاً یک فایل با فرمت MP4، WebM یا MOV انتخاب کنید.',
      life: 4000,
      severity: 'warn',
      summary: 'فرمت فایل مجاز نیست',
    })
    return
  }

  if (file.size > MAX_VIDEO_BYTES) {
    toast.add({
      detail: `حداکثر حجم مجاز برای آپلود ویدیو ${toPersianDigits(MAX_VIDEO_MB)} مگابایت است.`,
      life: 4500,
      severity: 'warn',
      summary: 'حجم فایل بیش از حد مجاز است',
    })
    return
  }

  uploadedFile.value = file
  uploadedFileUrl.value = ''
  void uploadToMedia(file)
}

function onFileChange(e: Event) {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) handleFile(file)
  target.value = ''
}

function onFileDrop(e: DragEvent) {
  dragOver.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file) handleFile(file)
}

function triggerFileInput() {
  fileInputRef.value?.click()
}

async function uploadToMedia(file: File) {
  uploading.value = true
  uploadProgress.value = 0
  try {
    const result = await mediaApi.uploadAdminMedia(
      'video',
      file,
      { silent: true },
      {
        onUploadProgress: (e) => {
          if (e.total) {
            uploadProgress.value = Math.round((e.loaded / e.total) * 100)
          }
        },
      },
    )
    if (!result?.url) {
      throw new Error('نشانی فایل از سرور دریافت نشد.')
    }
    uploadedFileUrl.value = result.url
    toast.add({ life: 3000, severity: 'success', summary: 'فایل ویدیو آپلود شد' })
  } catch (err: unknown) {
    const msg =
      err instanceof Error
        ? err.message
        : (err as { message?: string })?.message || 'آپلود ویدیو ناموفق بود.'
    toast.add({ life: 5000, severity: 'error', summary: msg })
    uploadedFile.value = null
  } finally {
    uploading.value = false
  }
}

// ── Submit MV ──
const submitting = ref(false)
const submittedVideoId = ref('')
const statusMessage = ref('')
const statusError = ref(false)

function goToTracks() {
  router.push({ name: 'admin.tracks' })
}

async function submitMV() {
  if (!selectedTrack.value || !uploadedFileUrl.value) return
  submitting.value = true
  statusMessage.value = ''
  statusError.value = false
  try {
    const result = await useRequest<{ id: string }>(
      `/admin/tracks/${selectedTrack.value.id}/mv`,
      {
        data: {
          raw_video_url: uploadedFileUrl.value,
          title: `${selectedTrack.value.title} - Official Music Video`,
          track_end_ms: trackEndMs.value,
          track_start_ms: trackStartMs.value,
        },
        method: 'POST',
      },
      { silent: true },
    )
    submittedVideoId.value = result.id
    statusMessage.value = 'موزیک‌ویدیو برای پردازش با موفقیت ثبت شد.'
    toast.add({ life: 4000, severity: 'success', summary: 'موزیک‌ویدیو ثبت شد' })
  } catch (err: unknown) {
    statusError.value = true
    statusMessage.value =
      err instanceof Error
        ? err.message
        : (err as { message?: string })?.message || 'ثبت موزیک‌ویدیو ناموفق بود.'
    toast.add({ life: 5000, severity: 'error', summary: statusMessage.value })
  } finally {
    submitting.value = false
  }
}

function viewVideo() {
  if (submittedVideoId.value) {
    router.push({ name: 'app.music-video', params: { videoId: submittedVideoId.value } })
  }
}
</script>

<style scoped>
.track-list-enter-active {
  transition:
    opacity 0.25s ease-out,
    transform 0.25s ease-out;
}
.track-list-leave-active {
  transition:
    opacity 0.2s ease-in,
    transform 0.2s ease-in;
}
.track-list-enter-from {
  opacity: 0;
  transform: translateY(-8px);
}
.track-list-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

.fade-slide-enter-active {
  transition:
    opacity 0.3s ease-out,
    transform 0.3s ease-out;
}
.fade-slide-leave-active {
  transition:
    opacity 0.2s ease-in,
    transform 0.2s ease-in;
}
.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

@media (prefers-reduced-motion: reduce) {
  .track-list-enter-active,
  .track-list-leave-active,
  .fade-slide-enter-active,
  .fade-slide-leave-active {
    transition: none;
  }
  .track-list-enter-from,
  .track-list-leave-to,
  .fade-slide-enter-from,
  .fade-slide-leave-to {
    opacity: 1;
    transform: none;
  }
}
</style>
