<template>
  <div dir="rtl" class="space-y-4">
    <!-- Filters toolbar -->
    <div class="glass-panel border-border-subtle rounded-2xl border p-4">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.4fr_auto] lg:items-end">
        <div>
          <label for="featured-status-filter" class="text-secondary mb-1.5 block text-xs font-medium">
            فیلتر بر اساس وضعیت
          </label>
          <Select
            input-id="featured-status-filter"
            aria-label="فیلتر بر اساس وضعیت"
            v-model="filter.status"
            :options="statusOptions"
            option-label="label"
            option-value="value"
            placeholder="همه وضعیت‌ها"
            class="min-h-11! w-full!"
            :pt="{
              root: {
                class: 'rounded-xl! border-border-subtle! bg-surface-hover! text-primary!',
              },
              overlay: { class: 'bg-surface-popover! border-border-strong!' },
            }"
            @change="onFilterChange"
          />
        </div>

        <div>
          <label for="featured-live-filter" class="text-secondary mb-1.5 block text-xs font-medium">
            بازه زمانی
          </label>
          <Select
            input-id="featured-live-filter"
            aria-label="فیلتر بر اساس بازه زمانی"
            v-model="liveExpired"
            :options="liveExpiredOptions"
            option-label="label"
            option-value="value"
            placeholder="همه"
            class="min-h-11! w-full!"
            :pt="{
              root: {
                class: 'rounded-xl! border-border-subtle! bg-surface-hover! text-primary!',
              },
              overlay: { class: 'bg-surface-popover! border-border-strong!' },
            }"
            @change="onFilterChange"
          />
        </div>

        <div>
          <label for="featured-search-input" class="text-secondary mb-1.5 block text-xs font-medium">
            جستجو
          </label>
          <InputText
            id="featured-search-input"
            v-model="filter.search"
            placeholder="جستجوی عنوان یا نام آهنگ و هنرمند…"
            class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! w-full! rounded-xl!"
            @keyup.enter="onFilterChange"
          />
        </div>

        <Button
          icon="pi pi-refresh"
          text
          rounded
          :loading="loading"
          aria-label="به‌روزرسانی فهرست"
          v-tooltip.top="'به‌روزرسانی'"
          class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! min-w-11! shrink-0!"
          @click="fetchFeatured"
        />
      </div>
    </div>

    <!-- Error state -->
    <div
      v-if="loadError && !loading"
      class="glass-panel border-danger/25 rounded-2xl border p-5"
      role="alert"
    >
      <div class="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <p class="text-danger text-sm">{{ loadError }}</p>
        <Button
          label="تلاش مجدد"
          icon="pi pi-refresh"
          size="small"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
          @click="fetchFeatured"
        />
      </div>
    </div>

    <!-- Content panel -->
    <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
      <!-- Loading skeleton -->
      <div v-if="loading" class="divide-border-subtle divide-y">
        <div v-for="i in 6" :key="i" class="flex items-center gap-3 px-5 py-4">
          <div class="bg-surface-active h-11 w-11 shrink-0 animate-pulse rounded-lg motion-reduce:animate-none" />
          <div class="flex-1 space-y-2">
            <div class="bg-surface-active h-3.5 w-44 animate-pulse rounded motion-reduce:animate-none" />
            <div class="bg-surface-hover h-3 w-64 animate-pulse rounded motion-reduce:animate-none" />
          </div>
          <div class="bg-surface-active h-7 w-20 animate-pulse rounded-full motion-reduce:animate-none" />
        </div>
      </div>

      <!-- Empty state -->
      <AdminEmptyState
        v-else-if="filteredItems.length === 0"
        icon="pi pi-star"
        title="مورد ویژه‌ای موجود نیست"
        description="برای نمایش آهنگ‌ها در بخش ویژه صفحه اصلی، نخستین کمپین را بسازید."
      >
        <template #action>
          <Button
            label="افزودن مورد ویژه"
            icon="pi pi-plus"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
            @click="openCreateDialog"
          />
        </template>
      </AdminEmptyState>

      <!-- Items -->
      <template v-else>
        <!-- Mobile card list -->
        <div class="divide-border-subtle divide-y md:hidden">
          <article
            v-for="item in filteredItems"
            :key="item.featured_id"
            class="space-y-3 p-4"
          >
            <div class="flex items-start gap-3">
              <div
                class="bg-surface-2 border-border-subtle h-12 w-12 shrink-0 overflow-hidden rounded-lg border"
              >
                <img
                  v-if="getCoverUrl(item)"
                  :src="getCoverUrl(item)!"
                  :alt="item.card?.title || item.title || 'کاور آهنگ'"
                  class="h-full w-full object-cover"
                  @error="($event.target as HTMLImageElement).style.display = 'none'"
                />
                <div v-else class="flex h-full w-full items-center justify-center">
                  <Music aria-hidden="true" class="text-tertiary h-4 w-4" />
                </div>
              </div>
              <div class="min-w-0 flex-1">
                <p class="text-primary truncate text-sm font-semibold">
                  {{ item.title || item.card?.title || 'بدون عنوان' }}
                </p>
                <p class="text-tertiary mt-0.5 truncate text-xs">
                  {{ item.card?.artist_name || 'هنرمند ناشناس' }}
                </p>
                <div class="mt-2 flex flex-wrap items-center gap-2">
                  <span
                    class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium"
                    :class="statusBadgeClass(item.derived_status)"
                  >
                    {{ item.derived_status_label }}
                  </span>
                  <span class="text-tertiary text-xs tabular-nums">
                    اولویت: {{ toPersianDigits(item.priority) }}
                  </span>
                </div>
              </div>
            </div>

            <div v-if="item.start_at || item.end_at" class="text-secondary space-y-1 text-xs tabular-nums">
              <p v-if="item.start_at">شروع: {{ formatTehranDate(item.start_at) }}</p>
              <p v-if="item.end_at">پایان: {{ formatTehranDate(item.end_at) }}</p>
            </div>

            <div class="flex items-center justify-end gap-2">
              <Button
                icon="pi pi-pencil"
                text
                rounded
                aria-label="ویرایش مورد ویژه"
                class="text-secondary! hover:bg-surface-hover! hover:text-accent! min-h-11! min-w-11!"
                @click="openEditDialog(item)"
              />
              <Button
                icon="pi pi-trash"
                text
                rounded
                :disabled="deleting"
                aria-label="حذف مورد ویژه"
                class="text-secondary! hover:bg-danger-subtle! hover:text-danger! min-h-11! min-w-11!"
                @click="openDeleteDialog(item)"
              />
            </div>
          </article>
        </div>

        <!-- Desktop table -->
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full min-w-180 text-sm">
            <thead>
              <tr class="border-border-subtle bg-surface-hover/50 border-b text-start">
                <th class="text-tertiary px-5 py-3 text-start text-xs font-semibold">آهنگ</th>
                <th class="text-tertiary px-5 py-3 text-start text-xs font-semibold">عنوان</th>
                <th class="text-tertiary px-5 py-3 text-start text-xs font-semibold">وضعیت</th>
                <th class="text-tertiary px-5 py-3 text-start text-xs font-semibold">اولویت</th>
                <th class="text-tertiary px-5 py-3 text-start text-xs font-semibold">دوره زمانی</th>
                <th class="text-tertiary px-5 py-3 text-end text-xs font-semibold">عملیات</th>
              </tr>
            </thead>
            <tbody class="divide-border-subtle divide-y">
              <tr
                v-for="item in filteredItems"
                :key="item.featured_id"
                class="hover:bg-surface-hover/60 transition-colors motion-reduce:transition-none"
              >
                <td class="px-5 py-4">
                  <div class="flex items-center gap-3">
                    <div
                      class="bg-surface-2 border-border-subtle h-10 w-10 shrink-0 overflow-hidden rounded-lg border"
                    >
                      <img
                        v-if="getCoverUrl(item)"
                        :src="getCoverUrl(item)!"
                        :alt="item.card?.title || item.title || 'کاور آهنگ'"
                        class="h-full w-full object-cover"
                        @error="($event.target as HTMLImageElement).style.display = 'none'"
                      />
                      <div v-else class="flex h-full w-full items-center justify-center">
                        <Music aria-hidden="true" class="text-tertiary h-4 w-4" />
                      </div>
                    </div>
                    <div class="min-w-0">
                      <p class="text-primary truncate text-sm font-medium">
                        {{ item.card?.title || 'بدون عنوان' }}
                      </p>
                      <p class="text-tertiary truncate text-xs">
                        {{ item.card?.artist_name || 'هنرمند ناشناس' }}
                      </p>
                    </div>
                  </div>
                </td>

                <td class="max-w-56 px-5 py-4">
                  <p class="text-primary truncate text-sm" :title="item.title || ''">
                    {{ item.title || 'بدون عنوان' }}
                  </p>
                  <p
                    v-if="item.description"
                    class="text-tertiary truncate text-xs"
                    :title="item.description"
                  >
                    {{ item.description }}
                  </p>
                </td>

                <td class="px-5 py-4">
                  <span
                    class="inline-flex rounded-full px-2.5 py-1 text-xs font-medium"
                    :class="statusBadgeClass(item.derived_status)"
                  >
                    {{ item.derived_status_label }}
                  </span>
                </td>

                <td class="text-primary px-5 py-4 text-sm tabular-nums">
                  {{ toPersianDigits(item.priority) }}
                </td>

                <td class="text-secondary px-5 py-4 text-xs tabular-nums">
                  <div v-if="item.start_at">
                    <span class="text-tertiary">شروع: </span>
                    <span class="text-primary">{{ formatTehranDate(item.start_at) }}</span>
                  </div>
                  <div v-if="item.end_at" class="mt-1">
                    <span class="text-tertiary">پایان: </span>
                    <span class="text-primary">{{ formatTehranDate(item.end_at) }}</span>
                  </div>
                  <span v-if="!item.start_at && !item.end_at" class="text-tertiary">—</span>
                </td>

                <td class="px-5 py-4 text-end">
                  <div class="flex items-center justify-end gap-1.5">
                    <Button
                      icon="pi pi-pencil"
                      text
                      rounded
                      aria-label="ویرایش مورد ویژه"
                      v-tooltip.top="'ویرایش'"
                      class="text-secondary! hover:bg-surface-hover! hover:text-accent! min-h-11! min-w-11!"
                      @click="openEditDialog(item)"
                    />
                    <Button
                      icon="pi pi-trash"
                      text
                      rounded
                      :disabled="deleting"
                      aria-label="حذف مورد ویژه"
                      v-tooltip.top="'حذف'"
                      class="text-secondary! hover:bg-danger-subtle! hover:text-danger! min-h-11! min-w-11!"
                      @click="openDeleteDialog(item)"
                    />
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div
          v-if="total > limit"
          class="border-border-subtle flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3"
        >
          <span class="text-secondary text-xs tabular-nums">
            نمایش {{ toPersianDigits(offset + 1) }} تا
            {{ toPersianDigits(Math.min(offset + limit, total)) }} از
            {{ toPersianDigits(total) }}
          </span>
          <div class="flex items-center gap-1.5">
            <Button
              icon="pi pi-chevron-right"
              text
              rounded
              :disabled="offset === 0"
              aria-label="صفحه قبل"
              class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! min-w-11!"
              @click="prevPage"
            />
            <Button
              icon="pi pi-chevron-left"
              text
              rounded
              :disabled="offset + limit >= total"
              aria-label="صفحه بعد"
              class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! min-w-11!"
              @click="nextPage"
            />
          </div>
        </div>
      </template>
    </div>

    <!-- Form dialog -->
    <FeaturedFormDialog
      v-model:visible="formDialogVisible"
      :item="editingItem"
      :saving="saving"
      :api-error="dialogError"
      @save="handleFormSave"
    />

    <!-- Delete confirm -->
    <AdminDeleteConfirm
      v-model:visible="deleteConfirmVisible"
      :deleting="deleting"
      :item-name="deleteTarget?.title || deleteTarget?.card?.title || 'مورد ویژه'"
      title="حذف مورد ویژه"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { Music } from 'lucide-vue-next'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'

import type {
  CreateFeaturedRequest,
  FeaturedListItem,
  UpdateFeaturedRequest,
} from '@/services/api/featured'

import AdminDeleteConfirm from '@/components/admin/AdminDeleteConfirm.vue'
import AdminEmptyState from '@/components/admin/AdminEmptyState.vue'
import FeaturedFormDialog from '@/components/admin/FeaturedFormDialog.vue'
import {
  computeFeaturedStatus,
  type DerivedFeaturedStatus,
  formatTehranDate,
  useAdminFeatured,
} from '@/composables/admin/useAdminFeatured'
import { toPersianDigits } from '@/utils/persian'

const toast = useToast()
const {
  createFeatured,
  deleteFeatured,
  deleting,
  error: loadError,
  fetchFeatured,
  filter,
  items,
  limit,
  loading,
  offset,
  saving,
  setFilter,
  setPage,
  total,
  updateFeatured,
} = useAdminFeatured()

const liveExpired = ref<'expired' | 'live' | null>(null)
const formDialogVisible = ref(false)
const deleteConfirmVisible = ref(false)
const editingItem = ref<FeaturedListItem | null>(null)
const deleteTarget = ref<FeaturedListItem | null>(null)
const dialogError = ref<null | string>(null)

const statusOptions = [
  { label: 'همه وضعیت‌ها', value: 'all' },
  { label: 'پیش‌نویس', value: 'draft' },
  { label: 'فعال', value: 'published' },
  { label: 'غیرفعال', value: 'disabled' },
]

const liveExpiredOptions = [
  { label: 'همه', value: null },
  { label: 'فعال‌های زنده', value: 'live' },
  { label: 'منقضی‌شده‌ها', value: 'expired' },
]

const filteredItems = computed(() => {
  let result = items.value
  if (filter.value.status !== 'all') {
    result = result.filter((item) => item.status === filter.value.status)
  }
  if (liveExpired.value === 'live') {
    result = result.filter((item) => computeFeaturedStatus(item) === 'published')
  } else if (liveExpired.value === 'expired') {
    result = result.filter((item) => computeFeaturedStatus(item) === 'expired')
  }
  if (filter.value.search) {
    const q = filter.value.search.toLowerCase().trim()
    result = result.filter(
      (item) =>
        item.card?.title?.toLowerCase().includes(q) ||
        item.card?.artist_name?.toLowerCase().includes(q) ||
        item.title?.toLowerCase().includes(q),
    )
  }
  return result
})

onMounted(() => {
  void fetchFeatured().catch(() => {
    // Error message stored in loadError
  })
})

async function confirmDelete() {
  if (!deleteTarget.value) return
  try {
    await deleteFeatured(deleteTarget.value.featured_id)
    toast.add({ life: 2500, severity: 'success', summary: 'مورد ویژه حذف شد' })
    deleteConfirmVisible.value = false
    deleteTarget.value = null
  } catch {
    toast.add({ life: 3000, severity: 'error', summary: 'حذف مورد ویژه ناموفق بود' })
  }
}

function getCoverUrl(item: FeaturedListItem): null | string {
  const card = item.card
  return card?.cover_medium || card?.cover_large || card?.cover_small || card?.cover_url || null
}

async function handleFormSave(payload: CreateFeaturedRequest | UpdateFeaturedRequest) {
  dialogError.value = null
  try {
    if (editingItem.value?.featured_id) {
      await updateFeatured(editingItem.value.featured_id, payload)
      toast.add({ life: 2500, severity: 'success', summary: 'مورد ویژه به‌روزرسانی شد' })
    } else {
      await createFeatured(payload as CreateFeaturedRequest)
      toast.add({ life: 2500, severity: 'success', summary: 'مورد ویژه ایجاد شد' })
    }
    formDialogVisible.value = false
    editingItem.value = null
    await fetchFeatured()
  } catch (err) {
    dialogError.value =
      err instanceof Error ? err.message : 'ذخیره مورد ویژه با خطا مواجه شد.'
  }
}

function nextPage() {
  setPage(Math.floor(offset.value / limit.value) + 2)
  void fetchFeatured()
}

function onFilterChange() {
  setFilter({
    ...filter.value,
    expired: liveExpired.value === 'expired' ? true : undefined,
    live: liveExpired.value === 'live' ? true : undefined,
  })
  setPage(1)
  void fetchFeatured()
}

function openCreateDialog() {
  dialogError.value = null
  editingItem.value = null
  formDialogVisible.value = true
}

function openDeleteDialog(item: FeaturedListItem) {
  deleteTarget.value = item
  deleteConfirmVisible.value = true
}

function openEditDialog(item: FeaturedListItem) {
  dialogError.value = null
  editingItem.value = item
  formDialogVisible.value = true
}

function prevPage() {
  if (offset.value > 0) {
    setPage(Math.max(1, Math.floor(offset.value / limit.value)))
    void fetchFeatured()
  }
}

function statusBadgeClass(status: DerivedFeaturedStatus): string {
  switch (status) {
    case 'disabled':
      return 'bg-danger-subtle text-danger'
    case 'draft':
      return 'bg-info-subtle text-info'
    case 'expired':
      return 'bg-surface-active text-tertiary'
    case 'published':
      return 'bg-accent-subtle text-accent'
    case 'scheduled':
      return 'bg-warning-subtle text-warning'
    default:
      return 'bg-surface-active text-tertiary'
  }
}

defineExpose({ openCreateDialog })
</script>
