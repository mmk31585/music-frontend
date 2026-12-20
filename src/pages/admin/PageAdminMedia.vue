<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="آپلود و مدیریت"
      title="رسانه‌ها"
      description="فایل‌های صوتی و تصاویر کاور کاتالوگ خود را آپلود و مدیریت کنید."
    />

    <!-- Upload shortcuts -->
    <div class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <button
        v-for="item in uploadTypes"
        :key="item.kind"
        type="button"
        class="glass-panel hover-lift border-border-subtle hover:border-border-hover group flex min-h-11 w-full cursor-pointer items-center gap-4 rounded-2xl border p-4 text-start transition-colors motion-reduce:transition-none"
        @click="openUpload(item.kind)"
      >
        <div
          class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
          :class="item.iconBg"
        >
          <i aria-hidden="true" :class="[item.icon, item.iconColor, 'text-base']" />
        </div>
        <div class="min-w-0 flex-1">
          <h3 class="text-primary text-sm font-semibold">{{ item.title }}</h3>
          <p class="text-tertiary mt-0.5 text-xs">{{ item.subtitle }}</p>
        </div>
        <Upload
          aria-hidden="true"
          class="text-tertiary group-hover:text-accent h-4 w-4 shrink-0 transition-colors motion-reduce:transition-none"
        />
      </button>
    </div>

    <!-- Media list -->
    <div class="glass-panel border-border-subtle mt-6 overflow-hidden rounded-2xl border p-4 sm:p-5">
      <div class="mb-4 flex items-center justify-between gap-3">
        <h3 class="text-primary text-sm font-semibold tabular-nums">
          همه رسانه‌ها ({{ toPersianDigits(mediaList.length) }})
        </h3>
        <Button
          icon="pi pi-refresh"
          text
          rounded
          size="small"
          :loading="loading"
          aria-label="به‌روزرسانی فهرست رسانه‌ها"
          v-tooltip.top="'به‌روزرسانی'"
          class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! min-w-11!"
          @click="fetchMediaList"
        />
      </div>

      <div v-if="loading" class="space-y-2.5">
        <div
          v-for="i in 4"
          :key="i"
          class="bg-surface-active h-16 animate-pulse rounded-xl motion-reduce:animate-none"
        />
      </div>

      <AdminEmptyState
        v-else-if="loadError"
        icon="pi pi-exclamation-triangle"
        title="بارگذاری رسانه‌ها ناموفق بود"
        :description="loadError"
      >
        <template #action>
          <Button
            label="تلاش مجدد"
            icon="pi pi-refresh"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
            @click="fetchMediaList"
          />
        </template>
      </AdminEmptyState>

      <div v-else-if="paginatedItems.length" class="space-y-2.5">
        <div
          v-for="item in paginatedItems"
          :key="item.id"
          class="group border-border-subtle bg-surface-hover/50 hover:bg-surface-hover flex flex-col gap-3 rounded-xl border px-4 py-3 transition-colors sm:flex-row sm:items-center motion-reduce:transition-none"
        >
          <div class="flex min-w-0 flex-1 items-center gap-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              :class="item.mediaType === 'audio' ? 'bg-info-subtle' : 'bg-accent-subtle'"
            >
              <Music
                v-if="item.mediaType === 'audio'"
                aria-hidden="true"
                class="text-info h-4 w-4"
              />
              <Image v-else aria-hidden="true" class="text-accent h-4 w-4" />
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-primary truncate text-sm font-medium">
                {{ item.originalFilename || item.objectKey.split('/').pop() }}
              </p>
              <p class="text-tertiary mt-0.5 flex flex-wrap items-center gap-x-2 text-xs tabular-nums">
                <span>{{ formatFileSize(item.fileSize) }}</span>
                <span aria-hidden="true">•</span>
                <span>{{ item.mimeType || '—' }}</span>
                <span aria-hidden="true">•</span>
                <span>{{ formatJalaliDate(item.createdAt) }}</span>
              </p>
            </div>
          </div>

          <div
            class="flex shrink-0 items-center justify-end gap-1 opacity-100 transition-opacity lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100 motion-reduce:transition-none"
          >
            <Button
              v-if="item.publicUrl"
              icon="pi pi-external-link"
              text
              rounded
              size="small"
              aria-label="باز کردن فایل در تب جدید"
              v-tooltip.top="'باز کردن'"
              class="text-secondary! hover:bg-surface-active! hover:text-primary! min-h-11! min-w-11!"
              @click="openUrl(item.publicUrl)"
            />
            <Button
              icon="pi pi-trash"
              text
              rounded
              size="small"
              aria-label="حذف رسانه"
              v-tooltip.top="'حذف'"
              class="text-secondary! hover:bg-danger-subtle! hover:text-danger! min-h-11! min-w-11!"
              @click="confirmDelete(item)"
            />
          </div>
        </div>
      </div>

      <AdminEmptyState
        v-else
        icon="pi pi-inbox"
        title="هنوز رسانه‌ای آپلود نشده است"
        description="برای شروع، فایل صوتی یا تصویر کاور آپلود کنید."
      />

      <div v-if="mediaList.length > pageSize" class="mt-4">
        <Paginator
          v-model:first="firstRecord"
          :rows="pageSize"
          :total-records="mediaList.length"
          :pt="{
            root: 'bg-transparent! border-border-subtle! text-secondary!',
            page: 'text-secondary! hover:bg-surface-hover! min-h-10! min-w-10!',
            pageSelected: 'bg-accent! text-accent-text!',
            first: 'text-secondary! min-h-10! min-w-10!',
            prev: 'text-secondary! min-h-10! min-w-10!',
            next: 'text-secondary! min-h-10! min-w-10!',
            last: 'text-secondary! min-h-10! min-w-10!',
          }"
        />
      </div>
    </div>

    <UploadMediaDialog v-model="showUploadDialog" :kind="selectedKind" @uploaded="onUploaded" />

    <AdminDeleteConfirm
      v-model="showDeleteConfirm"
      title="حذف رسانه"
      :item-name="deleteTarget?.originalFilename || 'این فایل'"
      :deleting="deleting"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { Image, Music, Upload } from 'lucide-vue-next'
import Button from 'primevue/button'
import Paginator from 'primevue/paginator'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'

import type { Media } from '@/services/api/media'

import { AdminSectionHeader } from '@/components/admin'
import AdminDeleteConfirm from '@/components/admin/AdminDeleteConfirm.vue'
import AdminEmptyState from '@/components/admin/AdminEmptyState.vue'
import UploadMediaDialog from '@/components/admin/UploadMediaDialog.vue'
import { useMediaApi } from '@/services/api/media'
import { formatJalaliDate, toPersianDigits } from '@/utils/persian'

type UploadKind = 'album-cover' | 'artist-image' | 'track-audio' | 'track-cover'

interface UploadTypeConfig {
  icon: string
  iconBg: string
  iconColor: string
  kind: UploadKind
  subtitle: string
  title: string
}

const uploadTypes: UploadTypeConfig[] = [
  {
    icon: 'pi pi-music',
    iconBg: 'bg-info-subtle',
    iconColor: 'text-info',
    kind: 'track-audio',
    subtitle: 'MP3، FLAC، OGG، WAV تا ۳۰ مگابایت',
    title: 'فایل صوتی آهنگ',
  },
  {
    icon: 'pi pi-image',
    iconBg: 'bg-accent-subtle',
    iconColor: 'text-accent',
    kind: 'track-cover',
    subtitle: 'JPEG، PNG، WebP تا ۵ مگابایت',
    title: 'کاور آهنگ',
  },
  {
    icon: 'pi pi-book',
    iconBg: 'bg-purple-500/12',
    iconColor: 'text-purple-400',
    kind: 'album-cover',
    subtitle: 'JPEG، PNG، WebP تا ۵ مگابایت',
    title: 'کاور آلبوم',
  },
  {
    icon: 'pi pi-user',
    iconBg: 'bg-warning-subtle',
    iconColor: 'text-warning',
    kind: 'artist-image',
    subtitle: 'JPEG، PNG، WebP تا ۵ مگابایت',
    title: 'تصویر هنرمند',
  },
]

const mediaApi = useMediaApi()
const toast = useToast()

const showUploadDialog = ref(false)
const selectedKind = ref<UploadKind>('track-audio')

const mediaList = ref<Media[]>([])
const loading = ref(false)
const loadError = ref('')
const showDeleteConfirm = ref(false)
const deleteTarget = ref<Media | null>(null)
const deleting = ref(false)

const pageSize = 10
const firstRecord = ref(0)

const paginatedItems = computed(() => {
  const end = firstRecord.value + pageSize
  return mediaList.value.slice(firstRecord.value, end)
})

async function fetchMediaList() {
  loading.value = true
  loadError.value = ''
  try {
    mediaList.value = await mediaApi.listAdminMedia()
    firstRecord.value = 0
  } catch (err) {
    loadError.value = err instanceof Error ? err.message : 'خطا در دریافت فهرست رسانه‌ها.'
  } finally {
    loading.value = false
  }
}

onMounted(fetchMediaList)

function confirmDelete(item: Media) {
  deleteTarget.value = item
  showDeleteConfirm.value = true
}

function formatFileSize(bytes?: null | number): string {
  if (bytes == null) return '—'
  if (bytes >= 1024 * 1024) {
    return `${toPersianDigits((bytes / (1024 * 1024)).toFixed(1))} مگابایت`
  }
  if (bytes >= 1024) {
    return `${toPersianDigits((bytes / 1024).toFixed(1))} کیلوبایت`
  }
  return `${toPersianDigits(bytes)} بایت`
}

async function handleDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await mediaApi.deleteAdminMedia(String(deleteTarget.value.id))
    toast.add({ life: 2500, severity: 'success', summary: 'رسانه حذف شد' })
    showDeleteConfirm.value = false
    deleteTarget.value = null
    await fetchMediaList()
  } catch {
    toast.add({ life: 3000, severity: 'error', summary: 'حذف رسانه ناموفق بود' })
  } finally {
    deleting.value = false
  }
}

function onUploaded() {
  void fetchMediaList()
}

function openUpload(kind: UploadKind) {
  selectedKind.value = kind
  showUploadDialog.value = true
}

function openUrl(url?: null | string) {
  if (url) window.open(url, '_blank', 'noopener,noreferrer')
}
</script>
