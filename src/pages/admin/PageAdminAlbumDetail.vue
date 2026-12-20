<template>
  <div dir="rtl" class="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 lg:px-8">
    <Button
      label="بازگشت به آلبوم‌ها"
      icon="pi pi-arrow-right"
      severity="secondary"
      text
      size="small"
      class="text-secondary! hover:bg-surface-hover! hover:text-primary! mb-4! min-h-11! rounded-xl! px-3!"
      @click="router.push({ name: 'admin.albums' })"
    />

    <!-- Loading Skeleton -->
    <div v-if="loading" class="glass-panel border-border-subtle rounded-2xl border p-6">
      <div class="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div
          class="bg-surface-active aspect-square w-44 shrink-0 animate-pulse rounded-2xl lg:w-52 motion-reduce:animate-none"
        />
        <div class="flex-1 space-y-3">
          <div
            class="bg-surface-active h-8 w-56 max-w-full animate-pulse rounded-lg motion-reduce:animate-none"
          />
          <div
            class="bg-surface-hover h-4 w-40 animate-pulse rounded motion-reduce:animate-none"
          />
          <div
            class="bg-surface-hover h-4 w-64 animate-pulse rounded motion-reduce:animate-none"
          />
        </div>
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="glass-panel border-border-subtle rounded-2xl border">
      <AdminEmptyState
        icon="pi pi-exclamation-triangle"
        title="بارگذاری آلبوم ناموفق بود"
        :description="error"
      >
        <template #action>
          <Button
            label="تلاش مجدد"
            icon="pi pi-refresh"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
            @click="loadAlbum"
          />
        </template>
      </AdminEmptyState>
    </div>

    <template v-else-if="album">
      <!-- Hero Panel -->
      <section class="glass-panel border-border-subtle rounded-2xl border p-5 sm:p-6">
        <div class="flex flex-col gap-6 lg:flex-row lg:items-start">
          <div class="shrink-0">
            <div
              class="border-border-subtle bg-surface-2 relative aspect-square w-44 overflow-hidden rounded-2xl border shadow-lg lg:w-56"
            >
              <img
                v-if="album.cover_url && !coverFailed"
                :src="album.cover_url"
                :alt="album.title"
                class="h-full w-full object-cover"
                @error="coverFailed = true"
              />
              <div v-else class="flex h-full w-full items-center justify-center">
                <Image aria-hidden="true" class="text-tertiary h-12 w-12" />
              </div>
            </div>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2.5">
              <h1 class="text-primary text-2xl font-bold lg:text-3xl" dir="auto">
                {{ album.title }}
              </h1>
              <span
                v-if="albumTypeLabel"
                class="border-border-subtle bg-surface-hover text-secondary rounded-full border px-2.5 py-0.5 text-xs font-medium"
              >
                {{ albumTypeLabel }}
              </span>
            </div>

            <div class="text-secondary mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <button
                v-if="artist"
                type="button"
                class="text-accent hover:text-accent-hover inline-flex min-h-9 cursor-pointer items-center gap-1.5 transition-colors motion-reduce:transition-none"
                @click="router.push({ name: 'admin.artist.detail', params: { id: artist.id } })"
              >
                <User aria-hidden="true" class="h-4 w-4 shrink-0" />
                <span>{{ artist.name }}</span>
              </button>
              <span v-else-if="album.artist_name" class="inline-flex items-center gap-1.5">
                <User aria-hidden="true" class="text-tertiary h-4 w-4 shrink-0" />
                <span>{{ album.artist_name }}</span>
              </span>

              <span v-if="formattedReleaseDate" class="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar aria-hidden="true" class="text-tertiary h-4 w-4 shrink-0" />
                <span>{{ formattedReleaseDate }}</span>
              </span>

              <span class="inline-flex items-center gap-1.5 tabular-nums">
                <Music aria-hidden="true" class="text-tertiary h-4 w-4 shrink-0" />
                <span>{{ toPersianDigits(albumTracks.length) }} آهنگ</span>
              </span>
            </div>

            <div class="mt-6 flex flex-wrap gap-2.5">
              <Button
                label="دریافت کاور"
                icon="pi pi-refresh"
                size="small"
                severity="secondary"
                :loading="enriching"
                class="border-warning/25! bg-warning-subtle! text-warning! hover:bg-warning/20! min-h-11! rounded-xl! border! px-4!"
                @click="handleEnrich"
              />
              <Button
                label="ویرایش آلبوم"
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

      <!-- Album Tracks -->
      <section class="mt-8">
        <h2 class="text-primary mb-4 text-lg font-semibold tabular-nums">
          آهنگ‌های آلبوم ({{ toPersianDigits(albumTracks.length) }})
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
            v-else-if="albumTracks.length === 0"
            icon="pi pi-music"
            title="هنوز آهنگی در این آلبوم ثبت نشده است"
            description="می‌توانید از بخش آهنگ‌ها، قطعات را به این آلبوم متصل کنید."
          />

          <div v-else class="divide-border-subtle divide-y">
            <div
              v-for="(track, i) in albumTracks"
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
                {{ toPersianDigits(track.track_number || i + 1) }}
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
                  <p v-if="track.artist_name" class="text-tertiary truncate text-xs">
                    {{ track.artist_name }}
                  </p>
                </div>
                <span
                  v-if="track.duration_seconds"
                  class="text-tertiary shrink-0 text-xs tabular-nums"
                >
                  {{ formatTimePersian(track.duration_seconds) }}
                </span>
                <ChevronLeft aria-hidden="true" class="text-tertiary h-4 w-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </template>

    <AlbumFormDialog
      v-model="showForm"
      :album="editingAlbum"
      :saving="saving"
      @submit="handleEditSubmit"
    />

    <AdminDeleteConfirm
      v-model="showDelete"
      title="حذف آلبوم"
      :item-name="album?.title"
      :deleting="deleting"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { Calendar, ChevronLeft, Image, Loader2, Music, Pause, Play, User } from 'lucide-vue-next'
import Button from 'primevue/button'
import { useToast } from 'primevue/usetoast'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { AlbumFormPayload } from '@/composables/admin/useAdminAlbums'
import type { Album } from '@/services/api/catalog/albums'
import type { Artist } from '@/services/api/catalog/artists'
import type { Track } from '@/services/api/catalog/tracks'

import AdminDeleteConfirm from '@/components/admin/AdminDeleteConfirm.vue'
import AdminEmptyState from '@/components/admin/AdminEmptyState.vue'
import AlbumFormDialog from '@/components/admin/AlbumFormDialog.vue'
import { usePlayer } from '@/composables/player'
import { client } from '@/composables/useRequest'
import { buildPlaybackTrack as factoryBuildPlaybackTrack } from '@/factories/playbackTrack'
import { useAlbumsApi } from '@/services/api/catalog/albums'
import { AlbumApiRoutes } from '@/services/api/catalog/albums/enums'
import { useArtistsApi } from '@/services/api/catalog/artists'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

const router = useRouter()
const route = useRoute()
const toast = useToast()
const albumsApi = useAlbumsApi()
const artistsApi = useArtistsApi()
const tracksApi = useTracksApi()
const player = usePlayer()

const album = ref<Album | null>(null)
const artist = ref<Artist | null>(null)
const albumTracks = ref<Track[]>([])
const loading = ref(true)
const error = ref('')
const loadingTracks = ref(false)
const coverFailed = ref(false)

const showForm = ref(false)
const editingAlbum = ref<Album | null>(null)
const saving = ref(false)
const showDelete = ref(false)
const deleting = ref(false)
const enriching = ref(false)
const loadingTrackId = ref<null | string>(null)

const albumTypeLabels: Record<string, string> = {
  album: 'آلبوم',
  compilation: 'مجموعه',
  dj_mix: 'دی‌جی میکس',
  ep: 'ای‌پی (EP)',
  live: 'اجرای زنده',
  mixtape: 'میکس‌تیپ',
  remix: 'ریمیکس',
  single: 'تک‌آهنگ',
  soundtrack: 'موسیقی متن',
}

const albumTypeLabel = computed(() =>
  album.value?.album_type ? (albumTypeLabels[album.value.album_type] ?? album.value.album_type) : '',
)

const formattedReleaseDate = computed(() => {
  const raw = album.value?.release_date
  if (!raw) return ''
  const parsed = new Date(raw)
  if (Number.isNaN(parsed.getTime())) return toPersianDigits(raw.slice(0, 10))
  try {
    return new Intl.DateTimeFormat('fa-IR').format(parsed)
  } catch {
    return toPersianDigits(raw.slice(0, 10))
  }
})

void loadAlbum()

function buildPlaybackTrack(track: Track) {
  return factoryBuildPlaybackTrack({
    album_id: track.album_id ?? album.value?.id ?? null,
    album_title: album.value?.title ?? null,
    artist_id: track.artist_id ?? artist.value?.id ?? null,
    artist_name: track.artist_name || artist.value?.name || 'هنرمند ناشناس',
    audio_url: track.audio_url ?? null,
    cover_url: track.cover_url || album.value?.cover_url || null,
    duration_seconds: track.duration_seconds ?? null,
    id: String(track.id),
    title: track.title || 'بدون عنوان',
  })
}

async function handleDelete() {
  if (!album.value) return
  deleting.value = true
  try {
    await albumsApi.adminDeleteAlbum(album.value.id)
    toast.add({ life: 2500, severity: 'success', summary: 'آلبوم حذف شد' })
    router.push({ name: 'admin.albums' })
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطای ناشناخته',
      life: 3000,
      severity: 'error',
      summary: 'حذف آلبوم ناموفق بود',
    })
  } finally {
    deleting.value = false
  }
}

async function handleEditSubmit(payload: AlbumFormPayload) {
  if (!album.value) return
  saving.value = true
  try {
    const updated = await albumsApi.adminUpdateAlbum(album.value.id, payload)
    album.value = updated
    coverFailed.value = false
    showForm.value = false
    toast.add({ life: 2500, severity: 'success', summary: 'آلبوم به‌روزرسانی شد' })
    if (updated.artist_id) {
      artist.value = await artistsApi.getArtist(String(updated.artist_id)).catch(() => null)
    }
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطای ناشناخته',
      life: 3000,
      severity: 'error',
      summary: 'به‌روزرسانی آلبوم ناموفق بود',
    })
  } finally {
    saving.value = false
  }
}

async function handleEnrich() {
  if (!album.value) return
  enriching.value = true
  const prevCover = (album.value.cover_url ?? '').trim()
  try {
    const response = await client.post<{
      cover_url?: null | string
      data?: Album | null
      message?: string
      success?: boolean
      updated?: boolean
    }>(AlbumApiRoutes.ADMIN_ENRICH.replace(':albumId', String(album.value.id)))
    const body = response.data ?? {}
    const enrichedData = body.data ?? null
    const message = body.message?.trim() ?? ''
    const nextCover = (enrichedData?.cover_url ?? body.cover_url ?? '').trim()

    const hasNewData =
      body.updated === false
        ? false
        : message && /no new|not found|nothing/i.test(message)
          ? false
          : body.updated === true
            ? true
            : Boolean(nextCover && nextCover !== prevCover)

    if (hasNewData) {
      if (enrichedData) {
        album.value = enrichedData
        coverFailed.value = false
      } else if (body.cover_url) {
        album.value = { ...album.value, cover_url: body.cover_url }
        coverFailed.value = false
      }
      toast.add({
        detail: 'کاور جدید آلبوم از منابع خارجی دریافت و اعمال شد.',
        life: 3000,
        severity: 'success',
        summary: 'اطلاعات آلبوم تکمیل شد',
      })
      await loadAlbum()
    } else {
      toast.add({
        detail: message || 'تصویر کاور جدیدی برای این آلبوم یافت نشد.',
        life: 3500,
        severity: 'info',
        summary: 'کاور جدیدی یافت نشد',
      })
    }
  } catch (err) {
    toast.add({
      detail:
        err instanceof Error
          ? err.message
          : 'دریافت کاور آلبوم ممکن نشد. اتصال به سرویس خارجی را بررسی کنید.',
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

async function loadAlbum() {
  const id = String(route.params.id ?? '')
  loading.value = true
  loadingTracks.value = true
  error.value = ''
  coverFailed.value = false
  try {
    const loadedAlbum = await albumsApi.getAlbum(id)
    album.value = loadedAlbum

    const [artistRes, tracksRes] = await Promise.allSettled([
      loadedAlbum.artist_id
        ? artistsApi.getArtist(String(loadedAlbum.artist_id))
        : Promise.resolve(null),
      tracksApi.getTracks({ album_id: id, limit: 100 }),
    ])

    artist.value = artistRes.status === 'fulfilled' ? artistRes.value : null
    albumTracks.value =
      tracksRes.status === 'fulfilled'
        ? [...tracksRes.value].sort(
            (a, b) => (a.track_number ?? Number.MAX_SAFE_INTEGER) - (b.track_number ?? Number.MAX_SAFE_INTEGER),
          )
        : []
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'خطا در بارگذاری اطلاعات آلبوم.'
  } finally {
    loading.value = false
    loadingTracks.value = false
  }
}

function openDeleteConfirm() {
  showDelete.value = true
}

function openEdit() {
  editingAlbum.value = album.value
  showForm.value = true
}
</script>
