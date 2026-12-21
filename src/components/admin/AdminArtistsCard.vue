<template>
  <div dir="rtl">
    <!-- Toolbar -->
    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex flex-wrap items-center gap-3">
        <span class="text-tertiary text-sm tabular-nums">
          {{ toPersianDigits(filteredArtists.length) }} هنرمند
        </span>
        <div class="bg-border-default hidden h-4 w-px sm:block" />
        <div class="relative w-full sm:w-64">
          <Search
            aria-hidden="true"
            class="text-tertiary pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2"
          />
          <InputText
            v-model="searchQuery"
            placeholder="جستجوی هنرمندان…"
            aria-label="جستجوی هنرمندان"
            class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! w-full! rounded-xl! ps-10! text-sm!"
          />
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <Button
          label="تکمیل خودکار همه"
          icon="pi pi-sparkles"
          size="small"
          outlined
          :loading="enrichingAll"
          aria-label="تکمیل خودکار اطلاعات همه هنرمندان"
          class="border-border-default! text-secondary! hover:text-primary! min-h-11! shrink-0! rounded-xl! px-3.5!"
          @click="handleEnrichAll"
        />
        <Button
          label="افزودن هنرمند"
          icon="pi pi-plus"
          size="small"
          aria-label="افزودن هنرمند"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! shrink-0! rounded-xl! px-4!"
          @click="openCreate"
        />
      </div>
    </div>

    <!-- Content -->
    <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
      <!-- Loading State -->
      <div v-if="loading" class="divide-border-subtle divide-y">
        <div v-for="i in 5" :key="i" class="flex items-center gap-4 px-5 py-4">
          <div class="bg-surface-active h-11 w-11 shrink-0 animate-pulse rounded-full motion-reduce:animate-none" />
          <div class="flex-1 space-y-2">
            <div class="bg-surface-active h-4 w-32 animate-pulse rounded motion-reduce:animate-none" />
            <div class="bg-surface-hover h-3 w-48 animate-pulse rounded motion-reduce:animate-none" />
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <AdminEmptyState
        v-else-if="filteredArtists.length === 0 && !searchQuery"
        icon="pi pi-users"
        title="هنوز هنرمندی ثبت نشده است"
        description="برای شروع، نخستین هنرمند را به کاتالوگ اضافه کنید."
      >
        <template #action>
          <Button
            label="افزودن هنرمند"
            icon="pi pi-plus"
            size="small"
            aria-label="افزودن هنرمند"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
            @click="openCreate"
          />
        </template>
      </AdminEmptyState>

      <!-- No Results -->
      <AdminEmptyState
        v-else-if="filteredArtists.length === 0 && searchQuery"
        icon="pi pi-search"
        title="نتیجه‌ای یافت نشد"
        :description="`هیچ هنرمندی مطابق با «${searchQuery}» پیدا نشد.`"
      />

      <!-- Bulk selection bar -->
      <div
        v-if="!loading && filteredArtists.length > 0"
        class="border-border-subtle bg-surface-hover/40 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5 sm:px-5"
      >
        <label class="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-secondary">
          <input
            type="checkbox"
            :checked="isAllVisibleSelected"
            :indeterminate.prop="isSomeVisibleSelected"
            aria-label="انتخاب همه هنرمندان این صفحه"
            class="accent-accent h-4 w-4 cursor-pointer rounded"
            @change="toggleAllVisible"
          />
          <span v-if="selectedCount > 0" class="text-primary font-semibold tabular-nums">
            {{ toPersianDigits(selectedCount) }} هنرمند انتخاب شده
          </span>
          <span v-else>انتخاب همه موارد این صفحه</span>
        </label>

        <div v-if="selectedCount > 0" class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="text-tertiary hover:text-primary text-xs underline-offset-4 hover:underline"
            @click="clearSelection"
          >
            لغو انتخاب
          </button>
          <Button
            label="تکمیل خودکار"
            icon="pi pi-sparkles"
            size="small"
            outlined
            :loading="bulkWorking"
            class="border-border-default! text-secondary! hover:text-primary! min-h-9! rounded-xl! px-3!"
            @click="handleBulkEnrich"
          />
          <Button
            label="حذف انتخاب‌شده‌ها"
            icon="pi pi-trash"
            size="small"
            severity="danger"
            outlined
            :loading="bulkWorking"
            class="min-h-9! rounded-xl! px-3!"
            @click="openBulkDeleteConfirm"
          />
        </div>
      </div>

      <!-- Artist List -->
      <div v-if="filteredArtists.length > 0" class="divide-border-subtle divide-y">
        <div
          v-for="artist in paginatedArtists"
          :key="artist.id"
          class="group hover:bg-surface-hover/60 flex flex-col gap-3 px-4 py-4 transition-colors sm:flex-row sm:items-center sm:px-5 motion-reduce:transition-none"
        >
          <div class="flex min-w-0 flex-1 items-center gap-3.5">
            <input
              type="checkbox"
              :checked="isSelected(artist.id)"
              :aria-label="`انتخاب ${artist.name}`"
              class="accent-accent h-4 w-4 shrink-0 cursor-pointer rounded"
              @change="toggleItem(artist.id)"
            />
            <!-- Avatar -->
            <div
              class="bg-surface-2 border-border-subtle relative h-11 w-11 shrink-0 overflow-hidden rounded-full border"
            >
              <img
                v-if="artist.image_url"
                :src="artist.image_url"
                :alt="artist.name"
                loading="lazy"
                class="h-full w-full object-cover"
                @error="($event.target as HTMLImageElement).style.display = 'none'"
              />
              <div
                v-else
                class="text-tertiary flex h-full w-full items-center justify-center text-sm font-semibold"
              >
                {{ artist.name.charAt(0).toUpperCase() }}
              </div>
            </div>

            <!-- Info -->
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5">
                <p class="text-primary truncate text-sm font-medium">{{ artist.name }}</p>
                <BadgeCheck
                  v-if="artist.is_verified"
                  aria-hidden="true"
                  class="text-accent h-4 w-4 shrink-0"
                  v-tooltip.top="'تأییدشده'"
                />
              </div>
              <p class="text-tertiary mt-0.5 truncate text-xs">
                <template v-if="artist.bio">{{ artist.bio }}</template>
                <template v-else>بدون زندگی‌نامه</template>
                <template v-if="artist.monthly_listeners">
                  <span class="mx-1.5">·</span>
                  <span class="tabular-nums">{{ formatListeners(artist.monthly_listeners) }} شنونده ماهانه</span>
                </template>
              </p>
            </div>
          </div>

          <!-- Actions (always visible on mobile/tablet, hover/focus on desktop) -->
          <div
            class="flex shrink-0 items-center justify-end gap-1 opacity-100 transition-opacity lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100 motion-reduce:transition-none"
          >
            <Button
              icon="pi pi-eye"
              text
              rounded
              size="small"
              aria-label="مشاهده هنرمند"
              v-tooltip.top="'مشاهده'"
              class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! min-w-11!"
              @click="router.push({ name: 'admin.artist.detail', params: { id: artist.id } })"
            />
            <Button
              icon="pi pi-refresh"
              text
              rounded
              size="small"
              :loading="enrichingId === artist.id"
              aria-label="تکمیل اطلاعات هنرمند"
              v-tooltip.top="'تکمیل اطلاعات'"
              class="text-secondary! hover:bg-warning-subtle! hover:text-warning! min-h-11! min-w-11!"
              @click="handleEnrich(artist)"
            />
            <Button
              icon="pi pi-pencil"
              text
              rounded
              size="small"
              aria-label="ویرایش هنرمند"
              v-tooltip.top="'ویرایش'"
              class="text-secondary! hover:bg-surface-hover! hover:text-accent! min-h-11! min-w-11!"
              @click="openEdit(artist)"
            />
            <Button
              icon="pi pi-trash"
              text
              rounded
              size="small"
              aria-label="حذف هنرمند"
              v-tooltip.top="'حذف'"
              class="text-secondary! hover:bg-danger-subtle! hover:text-danger! min-h-11! min-w-11!"
              @click="openDeleteConfirm(artist)"
            />
          </div>
        </div>
      </div>

      <AdminPaginationBar
        v-if="!loading && filteredArtists.length > 0"
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :range-end="rangeEnd"
        :range-start="rangeStart"
        :total-items="totalItems"
        :total-pages="totalPages"
      />
    </div>

    <!-- Form Dialog -->
    <ArtistFormDialog
      v-model="showForm"
      :artist="selectedArtist"
      :saving="saving"
      @submit="handleSubmit"
    />

    <!-- Delete Confirm -->
    <AdminDeleteConfirm
      v-model="showDelete"
      :title="bulkDeleteMode ? 'حذف گروهی هنرمندان' : 'حذف هنرمند'"
      :item-name="
        bulkDeleteMode
          ? `${toPersianDigits(selectedCount)} هنرمند انتخاب‌شده`
          : deleteTarget?.name
      "
      :deleting="deleting || bulkWorking"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { BadgeCheck, Search } from 'lucide-vue-next'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import type { Artist } from '@/services/api/catalog/artists'

import { type ArtistFormPayload, useAdminArtists } from '@/composables/admin/useAdminArtists'
import { useListPagination, useMultiSelect } from '@/composables/admin/useAdminListPagination'
import { useArtistsApi } from '@/services/api/catalog/artists'
import { toPersianDigits } from '@/utils/persian'

import AdminDeleteConfirm from './AdminDeleteConfirm.vue'
import AdminEmptyState from './AdminEmptyState.vue'
import AdminPaginationBar from './AdminPaginationBar.vue'
import ArtistFormDialog from './ArtistFormDialog.vue'

const router = useRouter()
const toast = useToast()
const artistsApi = useArtistsApi()
const {
  artists,
  createArtist,
  deleteArtist,
  deleting,
  fetchArtists,
  loading,
  saving,
  updateArtist,
} = useAdminArtists()

const searchQuery = ref('')
const showForm = ref(false)
const showDelete = ref(false)
const selectedArtist = ref<Artist | null>(null)
const deleteTarget = ref<Artist | null>(null)
const enrichingId = ref<null | number | string>(null)
const enrichingAll = ref(false)

async function handleEnrichAll() {
  enrichingAll.value = true
  try {
    await artistsApi.adminEnrichAllArtists()
    toast.add({
      detail: 'غنی‌سازی خودکار هنرمندان در پس‌زمینه آغاز شد.',
      life: 3500,
      severity: 'info',
      summary: 'در حال پردازش',
    })
    setTimeout(() => {
      void fetchArtists()
    }, 3500)
  } catch {
    toast.add({ life: 3000, severity: 'error', summary: 'خطا در شروع غنی‌سازی هنرمندان' })
  } finally {
    enrichingAll.value = false
  }
}

const filteredArtists = computed(() => {
  const q = searchQuery.value.toLowerCase().trim()
  if (!q) return artists.value
  return artists.value.filter(
    (a) => a.name.toLowerCase().includes(q) || a.bio?.toLowerCase().includes(q),
  )
})

const {
  currentPage,
  pageSize,
  paginatedItems: paginatedArtists,
  rangeEnd,
  rangeStart,
  totalItems,
  totalPages,
} = useListPagination(filteredArtists, 20)

const {
  clearSelection,
  isAllVisibleSelected,
  isSelected,
  isSomeVisibleSelected,
  selectedCount,
  selectedIds,
  toggleAllVisible,
  toggleItem,
} = useMultiSelect(paginatedArtists)

const bulkWorking = ref(false)
const bulkDeleteMode = ref(false)

onMounted(fetchArtists)

function formatListeners(count: number): string {
  if (count >= 1_000_000) {
    return `${toPersianDigits((count / 1_000_000).toFixed(1).replace(/\.0$/, ''))} میلیون`
  }
  if (count >= 1_000) {
    return `${toPersianDigits((count / 1_000).toFixed(1).replace(/\.0$/, ''))} هزار`
  }
  return toPersianDigits(count)
}

function openBulkDeleteConfirm() {
  if (selectedCount.value === 0) return
  bulkDeleteMode.value = true
  deleteTarget.value = null
  showDelete.value = true
}

async function handleBulkEnrich() {
  if (selectedIds.value.size === 0) return
  bulkWorking.value = true
  try {
    const ids = Array.from(selectedIds.value)
    for (const id of ids) {
      await artistsApi.adminEnrichArtist(id).catch(() => {})
    }
    toast.add({
      life: 3000,
      severity: 'success',
      summary: `تکمیل خودکار ${toPersianDigits(ids.length)} هنرمند انجام شد`,
    })
    clearSelection()
    await fetchArtists()
  } finally {
    bulkWorking.value = false
  }
}

async function handleDelete() {
  if (bulkDeleteMode.value) {
    bulkWorking.value = true
    try {
      const ids = Array.from(selectedIds.value)
      const results = await Promise.allSettled(ids.map((id) => deleteArtist(id)))
      const failed = results.filter((r) => r.status === 'rejected').length
      const deleted = ids.length - failed
      if (deleted > 0) {
        toast.add({
          life: 2500,
          severity: 'success',
          summary: `${toPersianDigits(deleted)} هنرمند حذف شد`,
        })
      }
      if (failed > 0) {
        toast.add({
          life: 3000,
          severity: 'warn',
          summary: `حذف ${toPersianDigits(failed)} هنرمند ناموفق بود`,
        })
      }
      showDelete.value = false
      bulkDeleteMode.value = false
      clearSelection()
      await fetchArtists()
    } finally {
      bulkWorking.value = false
    }
    return
  }

  if (!deleteTarget.value) return
  try {
    await deleteArtist(deleteTarget.value.id)
    toast.add({ life: 2500, severity: 'success', summary: 'هنرمند حذف شد' })
    showDelete.value = false
    deleteTarget.value = null
  } catch {
    toast.add({ life: 3000, severity: 'error', summary: 'حذف هنرمند ناموفق بود' })
  }
}

async function handleEnrich(artist: Artist) {
  enrichingId.value = artist.id
  try {
    await artistsApi.adminEnrichArtist(artist.id)
    toast.add({
      detail: 'اطلاعات هنرمند از منابع خارجی دریافت و به‌روزرسانی شد.',
      life: 3000,
      severity: 'success',
      summary: 'اطلاعات هنرمند تکمیل شد',
    })
    await fetchArtists()
  } catch {
    toast.add({
      detail: 'تکمیل اطلاعات هنرمند ممکن نشد. اتصال به سرویس خارجی را بررسی کنید.',
      life: 4000,
      severity: 'error',
      summary: 'تکمیل اطلاعات ناموفق بود',
    })
  } finally {
    enrichingId.value = null
  }
}

async function handleSubmit(payload: ArtistFormPayload) {
  try {
    if (selectedArtist.value) {
      await updateArtist(selectedArtist.value.id, payload)
      toast.add({ life: 2500, severity: 'success', summary: 'هنرمند به‌روزرسانی شد' })
    } else {
      await createArtist(payload)
      toast.add({ life: 2500, severity: 'success', summary: 'هنرمند ایجاد شد' })
    }
    showForm.value = false
  } catch {
    toast.add({ life: 3000, severity: 'error', summary: 'عملیات ناموفق بود' })
  }
}

function openCreate() {
  selectedArtist.value = null
  showForm.value = true
}

function openDeleteConfirm(artist: Artist) {
  deleteTarget.value = artist
  showDelete.value = true
}

function openEdit(artist: Artist) {
  selectedArtist.value = artist
  showForm.value = true
}
</script>
