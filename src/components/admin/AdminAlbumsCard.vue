<template>
  <div>
    <!-- Toolbar -->
    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-3">
        <span class="text-tertiary text-sm tabular-nums">
          {{ filteredAlbums.length }} album{{ filteredAlbums.length !== 1 ? 's' : '' }}
        </span>
        <div class="bg-border-default h-4 w-px" />
        <InputText
          v-model="searchQuery"
          placeholder="Search albums..."
          class="border-border-default! bg-surface-hover! text-primary! placeholder:text-muted! h-9! w-56! rounded-lg! text-sm!"
        />
      </div>

      <Button
        label="Add album"
        icon="pi pi-plus"
        size="small"
        class="bg-accent! text-accent-text! hover:bg-accent-hover! rounded-xl! px-4!"
        @click="openCreate"
      />
    </div>

    <!-- Content -->
    <div class="border-border-default bg-surface-raised overflow-hidden rounded-2xl border">
      <!-- Loading -->
      <div v-if="loading" class="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 lg:grid-cols-4">
        <div v-for="i in 8" :key="i" class="space-y-3">
          <div class="bg-surface-overlay aspect-square animate-pulse rounded-xl" />
          <div class="bg-surface-overlay h-4 w-3/4 animate-pulse rounded" />
          <div class="bg-surface-active h-3 w-1/2 animate-pulse rounded" />
        </div>
      </div>

      <!-- Empty -->
      <AdminEmptyState
        v-else-if="filteredAlbums.length === 0 && !searchQuery"
        icon="pi pi-book"
        title="No albums yet"
        description="Create your first album to organize tracks."
      >
        <template #action>
          <Button
            label="Add album"
            icon="pi pi-plus"
            size="small"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! rounded-xl! px-4!"
            @click="openCreate"
          />
        </template>
      </AdminEmptyState>

      <AdminEmptyState
        v-else-if="filteredAlbums.length === 0 && searchQuery"
        icon="pi pi-search"
        title="No results found"
        :description="`No albums matching &quot;${searchQuery}&quot;`"
      />

      <!-- Album Grid -->
      <div v-else class="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 lg:grid-cols-4">
        <div v-for="album in filteredAlbums" :key="album.id" class="group cursor-default">
          <!-- Cover -->
          <div
            class="border-border-default bg-surface-overlay relative aspect-square overflow-hidden rounded-xl border"
          >
            <img
              v-if="album.cover_url"
              :src="album.cover_url"
              :alt="album.title"
              class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              @error="($event.target as HTMLImageElement).style.display = 'none'"
            />
            <div v-else class="flex h-full w-full items-center justify-center">
              <Image aria-hidden="true" class="text-muted text-3xl" />
            </div>

            <!-- Overlay actions -->
            <div
              class="from-bg-overlay absolute inset-0 flex items-end justify-end gap-1 bg-linear-to-t via-transparent p-3 opacity-0 transition-opacity group-hover:opacity-100"
            >
              <Button
                icon="pi pi-eye"
                rounded
                size="small"
                class="bg-surface-active! text-primary! hover:bg-surface-hover! h-8! w-8!"
                @click="router.push({ name: 'admin.album.detail', params: { id: album.id } })"
              />
              <Button
                icon="pi pi-refresh"
                rounded
                size="small"
                :loading="enrichingId === album.id"
                class="surface-card! text-warning! hover:bg-warning-subtle! h-8! w-8!"
                v-tooltip.top="'Fetch cover'"
                @click="handleEnrich(album)"
              />
              <Button
                icon="pi pi-pencil"
                rounded
                size="small"
                class="bg-surface-active! text-primary! hover:bg-surface-hover! h-8! w-8!"
                @click="openEdit(album)"
              />
              <Button
                icon="pi pi-trash"
                rounded
                size="small"
                class="surface-card! text-danger! hover:bg-danger-subtle! h-8! w-8!"
                @click="openDeleteConfirm(album)"
              />
            </div>
          </div>

          <!-- Info -->
          <div class="mt-2.5 min-w-0">
            <p class="text-primary truncate text-sm font-medium">{{ album.title }}</p>
            <p class="text-tertiary mt-0.5 truncate text-xs">
              {{ album.artist_name || 'Unknown artist' }}
            </p>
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
      title="Delete album"
      :item-name="deleteTarget?.title"
      :deleting="deleting"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { Image } from 'lucide-vue-next'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import type { Album } from '@/services/api/catalog/albums'

import { type AlbumFormPayload, useAdminAlbums } from '@/composables/admin/useAdminAlbums'
import { useAlbumsApi } from '@/services/api/catalog/albums'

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
    toast.add({ life: 2500, severity: 'success', summary: 'Album deleted' })
    showDelete.value = false
    deleteTarget.value = null
  } catch {
    toast.add({ life: 3000, severity: 'error', summary: 'Delete failed' })
  }
}

async function handleEnrich(album: Album) {
  enrichingId.value = album.id
  try {
    await albumsApi.adminEnrichAlbum(album.id)
    toast.add({
      detail: 'Cover art fetched from external sources',
      life: 3000,
      severity: 'success',
      summary: 'Album enriched',
    })
    await fetchAlbums()
  } catch {
    toast.add({
      detail: 'Could not fetch album cover. Check external service connectivity.',
      life: 4000,
      severity: 'error',
      summary: 'Enrich failed',
    })
  } finally {
    enrichingId.value = null
  }
}

async function handleSubmit(payload: AlbumFormPayload) {
  try {
    if (selectedAlbum.value) {
      await updateAlbum(selectedAlbum.value.id, payload)
      toast.add({ life: 2500, severity: 'success', summary: 'Album updated' })
    } else {
      await createAlbum(payload)
      toast.add({ life: 2500, severity: 'success', summary: 'Album created' })
    }
    showForm.value = false
  } catch {
    toast.add({ life: 3000, severity: 'error', summary: 'Operation failed' })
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
<style scoped>
@media (prefers-reduced-motion: reduce) {
  .animate-pulse {
    animation: none !important;
  }
  .animate-spin {
    animation: none !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  .animate-pulse {
    animation: none !important;
  }
  .animate-spin {
    animation: none !important;
  }
}
</style>
