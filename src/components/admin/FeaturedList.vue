<template>
  <div class="mb-6">
    <!-- Toolbar: filters + actions -->
    <div class="flex flex-wrap items-center gap-3 mb-4">
      <div class="flex-1 min-w-[200px]">
        <label class="mb-1 block text-xs font-medium text-slate-400">
          {{ $t('featured.filter_status') }}
        </label>
        <Select
          v-model="filter.status"
          :options="statusOptions"
          optionLabel="label"
          optionValue="value"
          placeholder="{{ $t('featured.all_statuses') }}"
          class="w-full"
          input-class="rounded-xl! border-white/8! bg-white/3! text-white! placeholder:text-slate-600!"
          panel-class="bg-surface-overlay! border-white/8!"
          @change="onFilterChange"
        />
      </div>

      <div class="flex-1 min-w-[200px]">
        <label class="mb-1 block text-xs font-medium text-slate-400">
          {{ $t('featured.filter_live_expired') }}
        </label>
        <Select
          v-model="filter.liveExpired"
          :options="liveExpiredOptions"
          optionLabel="label"
          optionValue="value"
          placeholder="{{ $t('featured.all') }}"
          class="w-full"
          input-class="rounded-xl! border-white/8! bg-white/3! text-white! placeholder:text-slate-600!"
          panel-class="bg-surface-overlay! border-white/8!"
          @change="onFilterChange"
        />
      </div>

      <div class="flex-1 min-w-[240px]">
        <label class="mb-1 block text-xs font-medium text-slate-400">
          {{ $t('featured.search') }}
        </label>
        <InputText
          v-model="filter.search"
          placeholder="{{ $t('featured.search_placeholder') }}"
          class="w-full rounded-xl! border-white/8! bg-white/3! text-white! placeholder:text-slate-600! focus:border-emerald-500/40!"
          @keyup.enter="onFilterChange"
        />
      </div>

      <Button
        icon="pi pi-refresh"
        :loading="loading"
        class="text-slate-400! hover:text-white!"
        @click="fetchFeatured"
        aria-label="Refresh"
      />
      <Button
        label="{{ $t('featured.create_new') }}"
        icon="pi pi-plus"
        class="rounded-xl! bg-emerald-500! text-black! hover:bg-emerald-400!"
        @click="openCreateDialog"
      />
    </div>

    <!-- Empty state -->
    <div v-if="!loading && filteredItems.length === 0" class="py-12 text-center">
      <div class="flex items-center justify-center h-16 w-16 rounded-full bg-white/4 mx-auto mb-3">
        <Inbox aria-hidden="true" class="text-xs text-slate-700" />
      </div>
      <p class="text-sm text-slate-500">{{ $t('featured.no_items') }}</p>
      <Button
        v-if="!loading"
        label="{{ $t('featured.create_new') }}"
        icon="pi pi-plus"
        class="mt-3 rounded-xl! bg-emerald-500! text-black! hover:bg-emerald-400!"
        @click="openCreateDialog"
      />
    </div>

    <!-- Loading skeleton -->
    <div v-if="loading" class="divide-y divide-white/4">
      <div v-for="i in 6" :key="i" class="flex items-center gap-3 px-5 py-4">
        <div class="h-10 w-10 animate-pulse rounded-md bg-white/6" />
        <div class="flex-1 space-y-2">
          <div class="h-3 w-48 animate-pulse rounded bg-white/6" />
          <div class="h-2.5 w-64 animate-pulse rounded bg-white/4" />
          <div class="h-2.5 w-40 animate-pulse rounded bg-white/4" />
        </div>
        <div class="h-8 w-20 animate-pulse rounded bg-white/6" />
        <div class="h-8 w-12 animate-pulse rounded bg-white/6" />
      </div>
    </div>

    <!-- List table -->
    <div v-else class="overflow-hidden rounded-2xl border border-white/6 bg-white/2">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-white/6 bg-white/3">
            <th class="px-5 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
              {{ $t('featured.column_track') }}
            </th>
            <th class="px-5 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
              {{ $t('featured.column_title') }}
            </th>
            <th class="px-5 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
              {{ $t('featured.column_status') }}
            </th>
            <th class="px-5 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
              {{ $t('featured.column_priority') }}
            </th>
            <th class="px-5 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">
              {{ $t('featured.column_period') }}
            </th>
            <th class="px-5 py-3 text-right text-xs font-semibold text-slate-400 uppercase tracking-wider">
              {{ $t('featured.column_actions') }}
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-white/4">
          <tr
            v-for="item in filteredItems"
            :key="item.featured_id"
            class="group hover:bg-white/3 transition-colors"
          >
            <td class="px-5 py-4">
              <div class="flex items-center gap-3">
                <div
                  class="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-white/6"
                >
                  <img
                    v-if="item.card?.cover_medium || item.card?.cover_small"
                    :src="item.card?.cover_medium || item.card?.cover_small"
                    :alt="item.card?.title"
                    class="h-full w-full object-cover"
                    @error="($event.target as HTMLImageElement).style.display = 'none'"
                  />
                  <div v-else class="flex h-full w-full items-center justify-center">
                    <Music aria-hidden="true" class="text-xs text-slate-700" />
                  </div>
                </div>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-medium text-white">
                    {{ item.card?.title || $t('common.untitled') }}
                  </p>
                  <p class="truncate text-xs text-slate-500">
                    {{ item.card?.artist_name || $t('common.unknown_artist') }}
                  </p>
                </div>
              </div>
            </td>

            <td class="px-5 py-4">
              <p class="text-sm text-white truncate" :title="item.title || ''">
                {{ item.title || $t('common.no_title') }}
              </p>
              <p v-if="item.description" class="text-xs text-slate-500 truncate" :title="item.description">
                {{ item.description }}
              </p>
            </td>

            <td class="px-5 py-4">
              <Chip
                :label="item.derived_status_label"
                :variant="item.derived_status_variant"
                class="text-xs"
              />
            </td>

            <td class="px-5 py-4">
              <span class="text-sm text-white tabular-nums">{{ item.priority }}</span>
            </td>

            <td class="px-5 py-4">
              <div class="text-sm text-slate-300">
                <div v-if="item.start_at_tehran">
                  <span class="text-xs text-slate-500">{{ $t('featured.starts') }}</span>
                  <div class="text-white">{{ item.start_at_tehran }}</div>
                </div>
                <div v-if="item.end_at_tehran" class="mt-1">
                  <span class="text-xs text-slate-500">{{ $t('featured.ends') }}</span>
                  <div class="text-white">{{ item.end_at_tehran }}</div>
                </div>
              </div>
            </td>

            <td class="px-5 py-4 text-right">
              <div class="flex items-center justify-end gap-2">
                <Button
                  icon="pi pi-pencil"
                  text
                  size="small"
                  class="text-slate-400! hover:text-emerald-400!"
                  @click="openEditDialog(item)"
                  :aria-label="$t('featured.edit') + ' ' + item.featured_id"
                />
                <Button
                  icon="pi pi-trash"
                  text
                  size="small"
                  class="text-slate-400! hover:text-red-400!"
                  :disabled="deleting"
                  @click="openDeleteDialog(item)"
                  :aria-label="$t('featured.delete') + ' ' + item.featured_id"
                />
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Pagination -->
      <div v-if="total > limit" class="px-5 py-3 border-t border-white/6 flex items-center justify-between">
        <span class="text-sm text-slate-400">
          {{ $t('featured.showing') }} {{ offset + 1 }} - {{ Math.min(offset + limit, total) }}
          {{ $t('featured.of') }} {{ total }}
        </span>
        <div class="flex gap-1">
          <Button
            icon="pi pi-chevron-left"
            text
            :disabled="offset === 0"
            class="rounded-full! p-2! text-xs!"
            @click="prevPage"
            :aria-label="$t('featured.prev_page')"
          />
          <Button
            icon="pi pi-chevron-right"
            text
            :disabled="offset + limit >= total"
            class="rounded-full! p-2! text-xs!"
            @click="nextPage"
            :aria-label="$t('featured.next_page')"
          />
        </div>
      </div>
    </div>

    <!-- Featured Track Picker Dialog -->
    <FeaturedTrackPicker
      v-model:visible="trackPickerVisible"
      :saving="trackPickerSaving"
      @select="onTrackSelected"
    />

    <!-- Featured Form Dialog -->
    <FeaturedFormDialog
      v-model:visible="formDialogVisible"
      :item="editingItem"
      :saving="saving"
      @save="handleFormSave"
      @delete="openDeleteDialog"
    />

    <!-- Delete Confirm -->
    <AdminDeleteConfirm
      v-model:visible="deleteConfirmVisible"
      :deleting="deleting"
      item-name="مورد ویژه"
      title="{{ $t('featured.delete_confirm_title') }}"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-unused-vars */
import { Music } from 'lucide-vue-next'
import { Chip } from 'primevue/chip'
import { InputText } from 'primevue/inputtext'
import { Select } from 'primevue/select'
import { computed, ref } from 'vue'

import {
  useAdminFeatured,
  computeFeaturedStatus,
} from '@/composables/admin/useAdminFeatured'
import AdminDeleteConfirm from '@/components/admin/AdminDeleteConfirm.vue'
import FeaturedFormDialog from '@/components/admin/FeaturedFormDialog.vue'
import { FeaturedTrackPicker } from '@/components/admin/FeaturedTrackPicker.vue'

const featured = useAdminFeatured()

const trackPickerVisible = ref(false)
const trackPickerSaving = ref(false)
const formDialogVisible = ref(false)
const deleteConfirmVisible = ref(false)
const editingItem = ref<null | typeof featured.items.value[0]>(null)

const statusOptions = [
  { label: 'همه', value: 'all' },
  { label: 'پیش‌نویس', value: 'draft' },
  { label: 'فعال', value: 'published' },
  { label: 'غیرفعال', value: 'disabled' },
]

const liveExpiredOptions = [
  { label: 'همه', value: null },
  { label: 'فعال‌های زنده', value: 'live' },
  { label: 'منقضی شده‌ها', value: 'expired' },
]

const filteredItems = computed(() => {
  let result = items.value
  if (filter.value.status !== 'all') {
    result = result.filter((item) => item.status === filter.value.status)
  }
  if (filter.value.liveExpired === 'live') {
    result = result.filter((item) => computeFeaturedStatus(item) === 'published')
  } else if (filter.value.liveExpired === 'expired') {
    result = result.filter((item) => computeFeaturedStatus(item) === 'expired')
  }
  if (filter.value.search) {
    const q = filter.value.search.toLowerCase()
    result = result.filter(
      (item) =>
        item.card?.title?.toLowerCase().includes(q) ||
        item.card?.artist_name?.toLowerCase().includes(q) ||
        item.title?.toLowerCase().includes(q),
    )
  }
  return result
})

async function confirmDelete() {
  if (!editingItem.value) return
  deleteConfirmVisible.value = false
  try {
    await deleteFeatured(editingItem.value.featured_id)
  } finally {
    editingItem.value = null
  }
}

async function handleFormSave(payload: any) {
  if (editingItem.value?.featured_id) {
    await updateFeatured(editingItem.value.featured_id, payload)
  } else {
    await createFeatured(payload)
  }
  formDialogVisible.value = false
  editingItem.value = null
  await fetchFeatured()
}

function nextPage() {
  setPage(Math.floor(offset.value / limit.value) + 2)
  void fetchFeatured()
}

function onFilterChange() {
  setFilter({ ...filter.value })
  setPage(1)
  void fetchFeatured()
}

function onTrackSelected(trackId: string) {
  trackPickerVisible.value = false
  // Pre-fill form with selected track
  editingItem.value = {
    card: undefined,
    featured_id: '',
    priority: 0,
    status: 'draft',
    track_id: trackId,
  } as any
  formDialogVisible.value = true
}

function openCreateDialog() {
  editingItem.value = null
  formDialogVisible.value = true
}

function openDeleteDialog(item: typeof items.value[0]) {
  editingItem.value = item
  deleteConfirmVisible.value = true
}

function openEditDialog(item: typeof items.value[0]) {
  editingItem.value = item
  formDialogVisible.value = true
}

function prevPage() {
  if (offset.value > 0) {
    setPage(Math.max(1, Math.floor(offset.value / limit.value)))
    void fetchFeatured()
  }
}
</script>

<style scoped>
/* RTL-aware table alignment */
[dir='rtl'] th,
[dir='rtl'] td {
  text-align: right;
}
[dir='rtl'] thead th:last-child,
[dir='rtl'] tbody td:last-child {
  text-align: left;
}
</style>
