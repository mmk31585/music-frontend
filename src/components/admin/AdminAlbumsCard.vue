<template>
  <div dir="rtl">
    <!-- Toolbar -->
    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex flex-wrap items-center gap-3">
        <span class="text-tertiary text-sm tabular-nums">
          {{ toPersianDigits(filteredAlbums.length) }} آلبوم
        </span>
        <div class="bg-border-default hidden h-4 w-px sm:block" />
        <InputText
          v-model="searchQuery"
          placeholder="جستجوی آلبوم یا هنرمند…"
          aria-label="جستجوی آلبوم‌ها"
          class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! w-full! rounded-xl! text-sm! sm:w-64!"
        />
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <Button
          label="تکمیل خودکار همه"
          icon="pi pi-sparkles"
          size="small"
          outlined
          :loading="enrichingAll"
          aria-label="تکمیل خودکار کاور همه آلبوم‌ها"
          class="border-border-default! text-secondary! hover:text-primary! min-h-11! shrink-0! rounded-xl! px-3.5!"
          @click="handleEnrichAll"
        />
        <Button
          label="افزودن آلبوم"
          icon="pi pi-plus"
          size="small"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! shrink-0! rounded-xl! px-4!"
          @click="openCreate"
        />
      </div>
    </div>

    <!-- Content -->
    <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
      <!-- Loading -->
      <div v-if="loading" class="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 lg:grid-cols-4">
        <div v-for="i in 8" :key="i" class="space-y-3">
          <div class="bg-surface-active aspect-square animate-pulse rounded-xl motion-reduce:animate-none" />
          <div class="bg-surface-active h-4 w-3/4 animate-pulse rounded motion-reduce:animate-none" />
          <div class="bg-surface-hover h-3 w-1/2 animate-pulse rounded motion-reduce:animate-none" />
        </div>
      </div>

      <!-- Empty -->
      <AdminEmptyState
        v-else-if="filteredAlbums.length === 0 && !searchQuery"
        icon="pi pi-book"
        title="هنوز آلبومی ثبت نشده است"
        description="برای دسته‌بندی آهنگ‌ها، نخستین آلبوم خود را ایجاد کنید."
      >
        <template #action>
          <Button
            label="افزودن آلبوم"
            icon="pi pi-plus"
            size="small"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
            @click="openCreate"
          />
        </template>
      </AdminEmptyState>

      <AdminEmptyState
        v-else-if="filteredAlbums.length === 0 && searchQuery"
        icon="pi pi-search"
        title="نتیجه‌ای یافت نشد"
        :description="`هیچ آلبومی مطابق با «${searchQuery}» پیدا نشد.`"
      />

      <!-- Album Grid -->
      <div v-else class="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 md:grid-cols-3 lg:grid-cols-4">
        <div
          v-for="album in filteredAlbums"
          :key="album.id"
          class="group hover-lift border-border-subtle bg-surface-1/60 rounded-xl border p-2.5 motion-reduce:transition-none"
        >
          <!-- Cover -->
          <div
            class="border-border-subtle bg-surface-2 relative aspect-square overflow-hidden rounded-lg border"
          >
            <img
              v-if="album.cover_url"
              :src="album.cover_url"
              :alt="album.title"
              loading="lazy"
              class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
              @error="($event.target as HTMLImageElement).style.display = 'none'"
            />
            <div v-else class="flex h-full w-full items-center justify-center">
              <Image aria-hidden="true" class="text-tertiary h-8 w-8" />
            </div>

            <!-- Desktop overlay actions (visible on hover/focus) -->
            <div
              class="from-bg-overlay/90 via-bg-overlay/30 absolute inset-0 hidden items-end justify-end gap-1.5 bg-linear-to-t to-transparent p-2.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 lg:flex motion-reduce:transition-none"
            >
              <Button
                icon="pi pi-eye"
                rounded
                size="small"
                aria-label="مشاهده آلبوم"
                v-tooltip.top="'مشاهده'"
                class="bg-surface-active! text-primary! hover:bg-surface-hover! min-h-9! min-w-9!"
                @click="router.push({ name: 'admin.album.detail', params: { id: album.id } })"
              />
              <Button
                icon="pi pi-refresh"
                rounded
                size="small"
                :loading="enrichingId === album.id"
                aria-label="دریافت خودکار کاور"
                v-tooltip.top="'دریافت کاور'"
                class="bg-surface-active! text-warning! hover:bg-warning-subtle! min-h-9! min-w-9!"
                @click="handleEnrich(album)"
              />
              <Button
                icon="pi pi-pencil"
                rounded
                size="small"
                aria-label="ویرایش آلبوم"
                v-tooltip.top="'ویرایش'"
                class="bg-surface-active! text-primary! hover:bg-surface-hover! min-h-9! min-w-9!"
                @click="openEdit(album)"
              />
              <Button
                icon="pi pi-trash"
                rounded
                size="small"
                aria-label="حذف آلبوم"
                v-tooltip.top="'حذف'"
                class="bg-surface-active! text-danger! hover:bg-danger-subtle! min-h-9! min-w-9!"
                @click="openDeleteConfirm(album)"
              />
            </div>
          </div>

          <!-- Info -->
          <div class="mt-2.5 min-w-0">
            <p class="text-primary truncate text-sm font-medium">{{ album.title }}</p>
            <p class="text-tertiary mt-0.5 truncate text-xs">
              {{ album.artist_name || 'هنرمند ناشناس' }}
            </p>
          </div>

          <!-- Mobile / tablet always-visible actions -->
          <div class="mt-2.5 flex items-center justify-end gap-1 lg:hidden">
            <Button
              icon="pi pi-eye"
              text
              rounded
              size="small"
              aria-label="مشاهده آلبوم"
              class="text-secondary! hover:text-primary! min-h-11! min-w-11!"
              @click="router.push({ name: 'admin.album.detail', params: { id: album.id } })"
            />
            <Button
              icon="pi pi-refresh"
              text
              rounded
              size="small"
              :loading="enrichingId === album.id"
              aria-label="دریافت خودکار کاور"
              class="text-warning! hover:bg-warning-subtle! min-h-11! min-w-11!"
              @click="handleEnrich(album)"
            />
            <Button
              icon="pi pi-pencil"
              text
              rounded
              size="small"
              aria-label="ویرایش آلبوم"
              class="text-secondary! hover:text-accent! min-h-11! min-w-11!"
              @click="openEdit(album)"
            />
            <Button
              icon="pi pi-trash"
              text
              rounded
              size="small"
              aria-label="حذف آلبوم"
              class="text-danger! hover:bg-danger-subtle! min-h-11! min-w-11!"
              @click="openDeleteConfirm(album)"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Form Dialog -->
    <AlbumFormDialog
      v-model="showForm"
      :album="selectedAlbum"
      :saving="saving"
      @submit="handleSubmit"
    />

    <!-- Delete Confirm -->
    <AdminDeleteConfirm
      v-model="showDelete"
      title="حذف آلبوم"
      :item-name="deleteTarget?.title"
      :deleting="deleting"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { Image } from 'lucide-vue-next'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import type { Album } from '@/services/api/catalog/albums'

import { type AlbumFormPayload, useAdminAlbums } from '@/composables/admin/useAdminAlbums'
import { useAlbumsApi } from '@/services/api/catalog/albums'
import { toPersianDigits } from '@/utils/persian'

import AdminDeleteConfirm from './AdminDeleteConfirm.vue'
import AdminEmptyState from './AdminEmptyState.vue'
import AlbumFormDialog from './AlbumFormDialog.vue'

const router = useRouter()
const toast = useToast()
const albumsApi = useAlbumsApi()
const { albums, createAlbum, deleteAlbum, deleting, fetchAlbums, loading, saving, updateAlbum } =
  useAdminAlbums()

const searchQuery = ref('')
const showForm = ref(false)
const showDelete = ref(false)
const selectedAlbum = ref<Album | null>(null)
const deleteTarget = ref<Album | null>(null)
const enrichingId = ref<null | number | string>(null)
const enrichingAll = ref(false)

async function handleEnrichAll() {
  enrichingAll.value = true
  try {
    await albumsApi.adminEnrichAllAlbums()
    toast.add({
      detail: 'غنی‌سازی خودکار کاور آلبوم‌ها در پس‌زمینه آغاز شد.',
      life: 3500,
      severity: 'info',
      summary: 'در حال پردازش',
    })
    setTimeout(() => {
      void fetchAlbums()
    }, 3500)
  } catch {
    toast.add({ life: 3000, severity: 'error', summary: 'خطا در شروع غنی‌سازی آلبوم‌ها' })
  } finally {
    enrichingAll.value = false
  }
}

const filteredAlbums = computed(() => {
  const q = searchQuery.value.toLowerCase().trim()
  if (!q) return albums.value
  return albums.value.filter(
    (a) => a.title.toLowerCase().includes(q) || a.artist_name?.toLowerCase().includes(q),
  )
})

onMounted(fetchAlbums)

async function handleDelete() {
  if (!deleteTarget.value) return
  try {
    await deleteAlbum(deleteTarget.value.id)
    toast.add({ life: 2500, severity: 'success', summary: 'آلبوم حذف شد' })
    showDelete.value = false
    deleteTarget.value = null
  } catch {
    toast.add({ life: 3000, severity: 'error', summary: 'حذف آلبوم ناموفق بود' })
  }
}

async function handleEnrich(album: Album) {
  enrichingId.value = album.id
  try {
    await albumsApi.adminEnrichAlbum(album.id)
    toast.add({
      detail: 'تصویر کاور از منابع خارجی دریافت شد.',
      life: 3000,
      severity: 'success',
      summary: 'اطلاعات آلبوم تکمیل شد',
    })
    await fetchAlbums()
  } catch {
    toast.add({
      detail: 'دریافت کاور آلبوم ممکن نشد. اتصال به سرویس خارجی را بررسی کنید.',
      life: 4000,
      severity: 'error',
      summary: 'تکمیل اطلاعات ناموفق بود',
    })
  } finally {
    enrichingId.value = null
  }
}

async function handleSubmit(payload: AlbumFormPayload) {
  try {
    if (selectedAlbum.value) {
      await updateAlbum(selectedAlbum.value.id, payload)
      toast.add({ life: 2500, severity: 'success', summary: 'آلبوم به‌روزرسانی شد' })
    } else {
      await createAlbum(payload)
      toast.add({ life: 2500, severity: 'success', summary: 'آلبوم ایجاد شد' })
    }
    showForm.value = false
  } catch {
    toast.add({ life: 3000, severity: 'error', summary: 'عملیات ناموفق بود' })
  }
}

function openCreate() {
  selectedAlbum.value = null
  showForm.value = true
}

function openDeleteConfirm(album: Album) {
  deleteTarget.value = album
  showDelete.value = true
}

function openEdit(album: Album) {
  selectedAlbum.value = album
  showForm.value = true
}
</script>
