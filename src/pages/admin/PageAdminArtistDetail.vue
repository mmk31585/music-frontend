<template>
  <div dir="rtl" class="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 lg:px-8">
    <Button
      label="بازگشت به هنرمندان"
      icon="pi pi-arrow-right"
      severity="secondary"
      text
      size="small"
      class="text-secondary! hover:bg-surface-hover! hover:text-primary! mb-4! min-h-11! rounded-xl! px-3!"
      @click="router.push({ name: 'admin.artists' })"
    />

    <!-- Loading Skeleton -->
    <div v-if="loading" class="glass-panel border-border-subtle rounded-2xl border p-6">
      <div class="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div
          class="bg-surface-active h-40 w-40 shrink-0 animate-pulse rounded-2xl lg:h-52 lg:w-52 motion-reduce:animate-none"
        />
        <div class="flex-1 space-y-3">
          <div
            class="bg-surface-active h-8 w-48 max-w-full animate-pulse rounded-lg motion-reduce:animate-none"
          />
          <div
            class="bg-surface-hover h-4 w-72 max-w-full animate-pulse rounded motion-reduce:animate-none"
          />
          <div
            class="bg-surface-hover h-20 w-full animate-pulse rounded-xl motion-reduce:animate-none"
          />
        </div>
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="glass-panel border-border-subtle rounded-2xl border">
      <AdminEmptyState
        icon="pi pi-exclamation-triangle"
        title="بارگذاری اطلاعات هنرمند ناموفق بود"
        :description="error"
      >
        <template #action>
          <Button
            label="تلاش مجدد"
            icon="pi pi-refresh"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
            @click="loadArtist"
          />
        </template>
      </AdminEmptyState>
    </div>

    <template v-else-if="artist">
      <!-- Hero Panel -->
      <section class="glass-panel border-border-subtle rounded-2xl border p-5 sm:p-6">
        <div class="flex flex-col gap-6 lg:flex-row lg:items-start">
          <div class="shrink-0">
            <div
              class="border-border-subtle bg-surface-2 relative h-40 w-40 overflow-hidden rounded-2xl border shadow-lg lg:h-56 lg:w-56"
            >
              <img
                v-if="artist.image_url && !imageFailed"
                :src="artist.image_url"
                :alt="artist.name"
                class="h-full w-full object-cover"
                @error="imageFailed = true"
              />
              <div v-else class="flex h-full w-full items-center justify-center">
                <User aria-hidden="true" class="text-tertiary h-12 w-12" />
              </div>
            </div>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2.5">
              <h1 class="text-primary text-2xl font-bold lg:text-3xl" dir="auto">
                {{ artist.name }}
              </h1>
              <BadgeCheck
                v-if="artist.is_verified"
                aria-hidden="true"
                class="text-accent h-5 w-5 shrink-0"
                v-tooltip.top="'تأییدشده'"
              />
            </div>

            <div v-if="artist.monthly_listeners" class="text-secondary mt-2 text-sm tabular-nums">
              {{ formatListeners(artist.monthly_listeners) }} شنونده ماهانه
            </div>

            <div
              v-if="artist.bio"
              class="border-border-subtle bg-surface-hover/50 mt-4 rounded-xl border p-4"
            >
              <p class="text-tertiary text-xs font-medium">زندگی‌نامه</p>
              <p class="text-secondary mt-2 text-sm leading-relaxed" dir="auto">
                {{ artist.bio }}
              </p>
            </div>

            <div class="mt-6 flex flex-wrap gap-2.5">
              <Button
                label="تکمیل اطلاعات"
                icon="pi pi-refresh"
                size="small"
                severity="secondary"
                :loading="enriching"
                class="border-warning/25! bg-warning-subtle! text-warning! hover:bg-warning/20! min-h-11! rounded-xl! border! px-4!"
                @click="handleEnrich"
              />
              <Button
                label="ویرایش هنرمند"
                icon="pi pi-pencil"
                size="small"
                class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
                @click="openEdit"
              />
              <Button
                label="حذف"
                icon="pi pi-trash"
                size="small"
                severity="danger"
                class="border-danger/25! bg-danger-subtle! text-danger! hover:bg-danger/20! min-h-11! rounded-xl! border! px-4!"
                @click="openDeleteConfirm"
              />
            </div>
          </div>
        </div>
      </section>

      <!-- Albums -->
      <section class="mt-8">
        <h2 class="text-primary mb-4 text-lg font-semibold tabular-nums">
          آلبوم‌ها ({{ toPersianDigits(albums.length) }})
        </h2>

        <div
          v-if="loadingAlbums"
          class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
        >
          <div v-for="i in 5" :key="i" class="space-y-3">
            <div
              class="bg-surface-active aspect-square animate-pulse rounded-xl motion-reduce:animate-none"
            />
            <div
              class="bg-surface-hover h-4 w-3/4 animate-pulse rounded motion-reduce:animate-none"
            />
          </div>
        </div>

        <div
          v-else-if="albums.length === 0"
          class="glass-panel border-border-subtle rounded-2xl border"
        >
          <AdminEmptyState
            icon="pi pi-book"
            title="آلبومی ثبت نشده است"
            description="این هنرمند هنوز آلبومی ندارد."
          />
        </div>

        <div v-else class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          <button
            v-for="alb in albums"
            :key="alb.id"
            type="button"
            class="group hover-lift glass-panel border-border-subtle cursor-pointer rounded-xl border p-2.5 text-start motion-reduce:transition-none"
            @click="router.push({ name: 'admin.album.detail', params: { id: alb.id } })"
          >
            <div
              class="border-border-subtle bg-surface-2 relative aspect-square overflow-hidden rounded-lg border"
            >
              <img
                v-if="alb.cover_url && !failedAlbumCovers.has(String(alb.id))"
                :src="alb.cover_url"
                :alt="alb.title"
                loading="lazy"
                class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                @error="failedAlbumCovers.add(String(alb.id))"
              />
              <div v-else class="flex h-full w-full items-center justify-center">
                <Image aria-hidden="true" class="text-tertiary h-8 w-8" />
              </div>
            </div>
            <p class="text-primary mt-2 truncate text-sm font-medium" dir="auto">
              {{ alb.title }}
            </p>
          </button>
        </div>
      </section>

      <!-- Tracks -->
      <section class="mt-8">
        <h2 class="text-primary mb-4 text-lg font-semibold tabular-nums">
          آهنگ‌ها ({{ toPersianDigits(tracks.length) }})
        </h2>

        <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
          <div v-if="loadingTracks" class="divide-border-subtle divide-y">
            <div v-for="i in 5" :key="i" class="flex items-center gap-3 px-4 py-3">
              <div
                class="bg-surface-active h-11 w-11 shrink-0 animate-pulse rounded-xl motion-reduce:animate-none"
              />
              <div
                class="bg-surface-hover h-4 w-48 animate-pulse rounded motion-reduce:animate-none"
              />
            </div>
          </div>

          <AdminEmptyState
            v-else-if="tracks.length === 0"
            icon="pi pi-music"
            title="آهنگی ثبت نشده است"
            description="این هنرمند هنوز آهنگی ندارد."
          />

          <div v-else class="divide-border-subtle divide-y">
            <div
              v-for="(track, i) in tracks"
              :key="track.id"
              class="hover:bg-surface-hover/60 flex items-center gap-3 px-3 py-2.5 transition-colors sm:px-4 motion-reduce:transition-none"
            >
              <button
                type="button"
                class="text-tertiary hover:bg-accent-subtle hover:text-accent flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-40 motion-reduce:transition-none"
                :disabled="loadingTrackId === String(track.id)"
                :aria-label="
                  isTrackPlaying(track) && player.isPlaying.value
                    ? `توقف ${track.title}`
                    : `پخش ${track.title}`
                "
                :title="isTrackPlaying(track) ? 'در حال پخش' : 'پخش آهنگ'"
                @click.stop="handlePlayTrack(track)"
              >
                <Loader2
                  v-if="loadingTrackId === String(track.id)"
                  aria-hidden="true"
                  class="h-4 w-4 animate-spin motion-reduce:animate-none"
                />
                <Pause
                  v-else-if="isTrackPlaying(track) && player.isPlaying.value"
                  aria-hidden="true"
                  class="text-accent h-4 w-4"
                />
                <Play v-else aria-hidden="true" class="h-4 w-4" />
              </button>

              <span class="text-tertiary hidden w-6 text-center text-xs tabular-nums sm:inline">
                {{ toPersianDigits(i + 1) }}
              </span>

              <button
                type="button"
                class="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 text-start"
                @click="router.push({ name: 'admin.track.detail', params: { id: track.id } })"
              >
                <div class="min-w-0 flex-1">
                  <p class="text-primary truncate text-sm font-medium" dir="auto">
                    {{ track.title }}
                  </p>
                  <p v-if="track.duration_seconds" class="text-tertiary text-xs tabular-nums">
                    {{ formatTimePersian(track.duration_seconds) }}
                  </p>
                </div>
                <ChevronLeft aria-hidden="true" class="text-tertiary h-4 w-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </template>

    <ArtistFormDialog
      v-model="showForm"
      :artist="editingArtist"
      :saving="saving"
      @submit="handleEditSubmit"
    />

    <AdminDeleteConfirm
      v-model="showDelete"
      title="حذف هنرمند"
      :item-name="artist?.name"
      :deleting="deleting"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { BadgeCheck, ChevronLeft, Image, Loader2, Pause, Play, User } from 'lucide-vue-next'
import Button from 'primevue/button'
import { useToast } from 'primevue/usetoast'
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { ArtistFormPayload } from '@/composables/admin/useAdminArtists'
import type { Album } from '@/services/api/catalog/albums'
import type { Artist } from '@/services/api/catalog/artists'
import type { Track } from '@/services/api/catalog/tracks'

import AdminDeleteConfirm from '@/components/admin/AdminDeleteConfirm.vue'
import AdminEmptyState from '@/components/admin/AdminEmptyState.vue'
import ArtistFormDialog from '@/components/admin/ArtistFormDialog.vue'
import { usePlayer } from '@/composables/player'
import { client } from '@/composables/useRequest'
import { buildPlaybackTrack as factoryBuildPlaybackTrack } from '@/factories/playbackTrack'
import { useAlbumsApi } from '@/services/api/catalog/albums'
import { useArtistsApi } from '@/services/api/catalog/artists'
import { ArtistApiRoutes } from '@/services/api/catalog/artists/enums'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

const router = useRouter()
const route = useRoute()
const toast = useToast()
const artistsApi = useArtistsApi()
const albumsApi = useAlbumsApi()
const tracksApi = useTracksApi()
const player = usePlayer()

const artist = ref<Artist | null>(null)
const albums = ref<Album[]>([])
const tracks = ref<Track[]>([])
const loading = ref(true)
const error = ref('')
const loadingAlbums = ref(false)
const loadingTracks = ref(false)
const imageFailed = ref(false)
const failedAlbumCovers = reactive(new Set<string>())

const showForm = ref(false)
const editingArtist = ref<Artist | null>(null)
const saving = ref(false)
const showDelete = ref(false)
const deleting = ref(false)
const enriching = ref(false)
const loadingTrackId = ref<null | string>(null)

void loadArtist()

function buildPlaybackTrack(track: Track) {
  return factoryBuildPlaybackTrack({
    album_id: track.album_id ?? null,
    artist_id: track.artist_id ?? artist.value?.id ?? null,
    artist_name: artist.value?.name || 'هنرمند ناشناس',
    audio_url: track.audio_url ?? null,
    cover_url: track.cover_url || null,
    duration_seconds: track.duration_seconds ?? null,
    id: String(track.id),
    title: track.title || 'بدون عنوان',
  })
}

function formatListeners(count: number): string {
  if (count >= 1_000_000) {
    return `${toPersianDigits((count / 1_000_000).toFixed(1).replace(/\.0$/, ''))} میلیون`
  }
  if (count >= 1_000) {
    return `${toPersianDigits((count / 1_000).toFixed(1).replace(/\.0$/, ''))} هزار`
  }
  return toPersianDigits(count)
}

async function handleDelete() {
  if (!artist.value) return
  deleting.value = true
  try {
    await artistsApi.adminDeleteArtist(artist.value.id)
    toast.add({ life: 2500, severity: 'success', summary: 'هنرمند حذف شد' })
    router.push({ name: 'admin.artists' })
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطای ناشناخته',
      life: 3000,
      severity: 'error',
      summary: 'حذف هنرمند ناموفق بود',
    })
  } finally {
    deleting.value = false
  }
}

async function handleEditSubmit(payload: ArtistFormPayload) {
  if (!artist.value) return
  saving.value = true
  try {
    const updated = await artistsApi.adminUpdateArtist(artist.value.id, payload)
    artist.value = updated
    imageFailed.value = false
    showForm.value = false
    toast.add({ life: 2500, severity: 'success', summary: 'هنرمند به‌روزرسانی شد' })
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطای ناشناخته',
      life: 3000,
      severity: 'error',
      summary: 'به‌روزرسانی هنرمند ناموفق بود',
    })
  } finally {
    saving.value = false
  }
}

async function handleEnrich() {
  if (!artist.value) return
  enriching.value = true
  const prevImage = (artist.value.image_url ?? '').trim()
  const prevBio = (artist.value.bio ?? '').trim()
  try {
    const response = await client.post<{
      data?: Artist | null
      image_url?: null | string
      message?: string
      success?: boolean
      updated?: boolean
    }>(ArtistApiRoutes.ADMIN_ENRICH.replace(':artistId', String(artist.value.id)))
    const body = response.data ?? {}
    const enrichedData = body.data ?? null
    const message = body.message?.trim() ?? ''
    const nextImage = (enrichedData?.image_url ?? body.image_url ?? '').trim()
    const nextBio = (enrichedData?.bio ?? '').trim()

    const hasNewData =
      body.updated === false
        ? false
        : message && /no new|not found|nothing/i.test(message)
          ? false
          : body.updated === true
            ? true
            : Boolean((nextImage && nextImage !== prevImage) || (nextBio && nextBio !== prevBio))

    if (hasNewData) {
      if (enrichedData) {
        artist.value = enrichedData
        imageFailed.value = false
      } else if (body.image_url) {
        artist.value = { ...artist.value, image_url: body.image_url }
        imageFailed.value = false
      }
      toast.add({
        detail: 'اطلاعات جدید هنرمند از منابع خارجی دریافت و اعمال شد.',
        life: 3000,
        severity: 'success',
        summary: 'اطلاعات هنرمند تکمیل شد',
      })
      await loadArtist()
    } else {
      toast.add({
        detail: message || 'تصویر یا زندگی‌نامه جدیدی برای این هنرمند یافت نشد.',
        life: 3500,
        severity: 'info',
        summary: 'اطلاعات جدیدی یافت نشد',
      })
    }
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'تکمیل اطلاعات هنرمند ممکن نشد.',
      life: 4000,
      severity: 'error',
      summary: 'تکمیل اطلاعات ناموفق بود',
    })
  } finally {
    enriching.value = false
  }
}

async function handlePlayTrack(track: Track) {
  loadingTrackId.value = String(track.id)
  try {
    await player.toggleTrack(buildPlaybackTrack(track))
  } finally {
    loadingTrackId.value = null
  }
}

function isTrackPlaying(track: Track): boolean {
  return player.currentTrack.value?.id === String(track.id)
}

async function loadArtist() {
  const id = String(route.params.id ?? '')
  loading.value = true
  loadingAlbums.value = true
  loadingTracks.value = true
  error.value = ''
  imageFailed.value = false
  failedAlbumCovers.clear()
  try {
    const artistData = await artistsApi.getArtist(id)
    artist.value = artistData

    const [albumsRes, tracksRes] = await Promise.allSettled([
      albumsApi.getAlbums({ artist_id: id, limit: 100 }),
      tracksApi.getTracks({ artist_id: id, limit: 100 }),
    ])

    albums.value = albumsRes.status === 'fulfilled' ? albumsRes.value : []
    tracks.value = tracksRes.status === 'fulfilled' ? tracksRes.value : []
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'خطا در بارگذاری اطلاعات هنرمند.'
  } finally {
    loading.value = false
    loadingAlbums.value = false
    loadingTracks.value = false
  }
}

function openDeleteConfirm() {
  showDelete.value = true
}

function openEdit() {
  editingArtist.value = artist.value
  showForm.value = true
}
</script>
