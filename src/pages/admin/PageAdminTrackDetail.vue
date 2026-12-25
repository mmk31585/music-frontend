<template>
  <div dir="rtl" class="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 lg:px-8">
    <Button
      label="بازگشت به آهنگ‌ها"
      icon="pi pi-arrow-right"
      severity="secondary"
      text
      size="small"
      class="text-secondary! hover:bg-surface-hover! hover:text-primary! mb-4! min-h-11! rounded-xl! px-3!"
      @click="router.push({ name: 'admin.tracks' })"
    />

    <!-- Loading Skeleton -->
    <div v-if="loading" class="glass-panel border-border-subtle rounded-2xl border p-6">
      <div class="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div
          class="bg-surface-active aspect-square w-36 shrink-0 animate-pulse rounded-2xl lg:w-44 motion-reduce:animate-none"
        />
        <div class="flex-1 space-y-3">
          <div
            class="bg-surface-active h-8 w-64 max-w-full animate-pulse rounded-lg motion-reduce:animate-none"
          />
          <div
            class="bg-surface-hover h-4 w-40 animate-pulse rounded motion-reduce:animate-none"
          />
          <div
            class="bg-surface-hover h-4 w-56 animate-pulse rounded motion-reduce:animate-none"
          />
        </div>
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="glass-panel border-border-subtle rounded-2xl border">
      <AdminEmptyState
        icon="pi pi-exclamation-triangle"
        title="بارگذاری آهنگ ناموفق بود"
        :description="error"
      >
        <template #action>
          <Button
            label="تلاش مجدد"
            icon="pi pi-refresh"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
            @click="loadTrack"
          />
        </template>
      </AdminEmptyState>
    </div>

    <template v-else-if="track">
      <!-- Hero Panel -->
      <section class="glass-panel border-border-subtle rounded-2xl border p-5 sm:p-6">
        <div class="flex flex-col gap-6 lg:flex-row lg:items-start">
          <div class="shrink-0">
            <div
              class="border-border-subtle bg-surface-2 relative aspect-square w-36 overflow-hidden rounded-2xl border shadow-lg sm:w-40 lg:w-48"
            >
              <img
                v-if="track.cover_url && !coverFailed"
                :src="track.cover_url"
                :alt="track.title"
                class="h-full w-full object-cover"
                @error="coverFailed = true"
              />
              <div v-else class="flex h-full w-full items-center justify-center">
                <Headphones aria-hidden="true" class="text-tertiary h-10 w-10" />
              </div>
            </div>

            <div class="text-tertiary mt-3 space-y-1.5 text-xs tabular-nums">
              <div class="flex items-center gap-1.5">
                <Play aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
                <span>{{ formatPlayCount(track.play_count) }} پخش</span>
              </div>
              <div v-if="track.duration_seconds" class="flex items-center gap-1.5">
                <Clock aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
                <span>{{ formatTimePersian(track.duration_seconds) }}</span>
              </div>
            </div>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2.5">
              <h1 class="text-primary text-2xl font-bold lg:text-3xl" dir="auto">
                {{ track.title }}
              </h1>
              <span
                v-if="track.explicit"
                class="border-warning/30 bg-warning-subtle text-warning rounded-full border px-2.5 py-0.5 text-xs font-medium"
              >
                صریح (E)
              </span>
              <span
                class="rounded-full border px-2.5 py-0.5 text-xs font-medium"
                :class="trackStatusMeta.className"
              >
                {{ trackStatusMeta.label }}
              </span>
              <span
                class="rounded-full border px-2.5 py-0.5 text-xs font-medium"
                :class="
                  track.is_public
                    ? 'border-accent/25 bg-accent-subtle text-accent'
                    : 'border-border-subtle bg-surface-hover text-tertiary'
                "
              >
                {{ track.is_public ? 'عمومی' : 'خصوصی' }}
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
              <span v-else-if="track.artist_name" class="inline-flex items-center gap-1.5">
                <User aria-hidden="true" class="text-tertiary h-4 w-4 shrink-0" />
                <span>{{ track.artist_name }}</span>
              </span>

              <button
                v-if="parentAlbum"
                type="button"
                class="text-accent hover:text-accent-hover inline-flex min-h-9 cursor-pointer items-center gap-1.5 transition-colors motion-reduce:transition-none"
                @click="router.push({ name: 'admin.album.detail', params: { id: parentAlbum.id } })"
              >
                <Book aria-hidden="true" class="h-4 w-4 shrink-0" />
                <span>{{ parentAlbum.title }}</span>
              </button>

              <span v-if="track.track_number != null" class="text-tertiary tabular-nums">
                قطعه {{ toPersianDigits(track.track_number) }}
              </span>
            </div>

            <div v-if="track.genres?.length" class="mt-3 flex flex-wrap items-center gap-2">
              <span
                v-for="genre in track.genres"
                :key="genre.id"
                class="border-border-subtle bg-surface-hover text-secondary inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs"
              >
                <Tag aria-hidden="true" class="text-tertiary h-3 w-3" />
                <span>{{ genre.name }}</span>
              </span>
            </div>

            <!-- Audio preview -->
            <div v-if="track.audio_url" class="mt-5 max-w-xl">
              <AdminAudioPreview :src="previewAudioUrl" />
            </div>

            <!-- Actions -->
            <div class="mt-6 flex flex-wrap items-center gap-2.5">
              <Button
                v-if="trackStatus !== 'published'"
                label="انتشار"
                icon="pi pi-send"
                size="small"
                :loading="publishing"
                class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
                @click="handlePublishTrack"
              />
              <Button
                label="ویرایش آهنگ"
                icon="pi pi-pencil"
                size="small"
                :severity="trackStatus !== 'published' ? 'secondary' : undefined"
                :class="
                  trackStatus !== 'published'
                    ? 'border-border-subtle! bg-surface-hover! text-primary! hover:bg-surface-active! min-h-11! rounded-xl! border! px-4!'
                    : 'bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!'
                "
                @click="openEdit"
              />
              <Select
                v-model="selectedLyricsLanguage"
                :options="lyricsLanguageOptions"
                option-label="label"
                option-value="value"
                aria-label="زبان متن آهنگ"
                class="border-border-subtle! bg-surface-hover! text-primary! min-h-11! w-36! rounded-xl!"
                panel-class="bg-surface-popover! border-border-strong!"
              />
              <Button
                :label="aiPolling ? 'در حال تولید متن…' : 'دریافت متن (LRC)'"
                icon="pi pi-cloud-download"
                size="small"
                severity="secondary"
                :loading="fetchingLrc || aiPolling"
                class="border-border-subtle! bg-surface-hover! text-accent! hover:bg-surface-active! min-h-11! rounded-xl! border! px-4!"
                @click="handleFetchLRC"
              />
              <Button
                label="تکمیل اطلاعات"
                icon="pi pi-sync"
                size="small"
                severity="secondary"
                :loading="enriching"
                class="border-border-subtle! bg-surface-hover! text-warning! hover:bg-warning-subtle! min-h-11! rounded-xl! border! px-4!"
                @click="handleEnrichTrack"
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

      <!-- Parent Album Card -->
      <section v-if="parentAlbum" class="mt-6">
        <h2 class="text-primary mb-3 text-base font-semibold">آلبوم مرتبط</h2>
        <button
          type="button"
          class="glass-panel hover-lift border-border-subtle hover:border-border-hover flex w-full max-w-md cursor-pointer items-center gap-4 rounded-2xl border p-4 text-start transition-colors motion-reduce:transition-none"
          @click="router.push({ name: 'admin.album.detail', params: { id: parentAlbum.id } })"
        >
          <div
            class="border-border-subtle bg-surface-2 flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border"
          >
            <img
              v-if="parentAlbum.cover_url && !albumCoverFailed"
              :src="parentAlbum.cover_url"
              :alt="parentAlbum.title"
              class="h-full w-full object-cover"
              @error="albumCoverFailed = true"
            />
            <Image v-else aria-hidden="true" class="text-tertiary h-6 w-6" />
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-primary truncate text-sm font-semibold" dir="auto">
              {{ parentAlbum.title }}
            </p>
            <p v-if="parentAlbum.artist_name" class="text-tertiary mt-0.5 truncate text-xs">
              {{ parentAlbum.artist_name }}
            </p>
          </div>
          <ChevronLeft aria-hidden="true" class="text-tertiary h-4 w-4 shrink-0" />
        </button>
      </section>

      <!-- Metadata Summary -->
      <section class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div class="glass-panel border-border-subtle rounded-2xl border p-4">
          <p class="text-tertiary text-xs">مدت زمان</p>
          <p class="text-primary mt-1 text-base font-semibold tabular-nums">
            {{ formatTimePersian(track.duration_seconds) }}
          </p>
        </div>
        <div class="glass-panel border-border-subtle rounded-2xl border p-4">
          <p class="text-tertiary text-xs">تعداد پخش</p>
          <p class="text-primary mt-1 text-base font-semibold tabular-nums">
            {{ formatPlayCount(track.play_count) }}
          </p>
        </div>
        <div class="glass-panel border-border-subtle rounded-2xl border p-4">
          <p class="text-tertiary text-xs">شماره قطعه</p>
          <p class="text-primary mt-1 text-base font-semibold tabular-nums">
            {{ track.track_number != null ? toPersianDigits(track.track_number) : '—' }}
          </p>
        </div>
        <div class="glass-panel border-border-subtle rounded-2xl border p-4">
          <p class="text-tertiary text-xs">تعداد عوامل / هنرمندان</p>
          <p class="text-primary mt-1 text-base font-semibold tabular-nums">
            {{ toPersianDigits(track.artists?.length || (track.artist_id ? 1 : 0)) }}
          </p>
        </div>
      </section>

      <!-- Lyrics Display -->
      <section class="mt-6">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-primary text-base font-semibold">متن آهنگ</h2>
          <div v-if="trackLyrics?.content" class="flex items-center gap-2">
            <span
              class="border-border-subtle bg-surface-hover text-secondary rounded-full border px-2.5 py-0.5 text-xs"
            >
              {{ trackLyrics.language || selectedLyricsLanguage }}
            </span>
            <span
              class="rounded-full border px-2.5 py-0.5 text-xs font-medium"
              :class="
                trackLyrics.type === 'lrc' || trackLyrics.type === 'synced'
                  ? 'border-accent/25 bg-accent-subtle text-accent'
                  : 'border-border-subtle bg-surface-hover text-tertiary'
              "
            >
              {{
                trackLyrics.type === 'lrc' || trackLyrics.type === 'synced'
                  ? 'همگام‌شده (LRC)'
                  : 'متن ساده'
              }}
            </span>
          </div>
        </div>

        <div class="glass-panel border-border-subtle rounded-2xl border p-5">
          <p v-if="loadingLyrics" class="text-tertiary text-sm">در حال بارگذاری متن آهنگ…</p>
          <pre
            v-else-if="trackLyrics?.content"
            dir="auto"
            class="text-secondary max-h-96 overflow-y-auto font-sans text-sm leading-7 whitespace-pre-wrap"
          >{{ trackLyrics.content }}</pre>
          <p v-else class="text-tertiary text-sm">
            هنوز متنی برای این آهنگ ثبت نشده است.
          </p>
        </div>
      </section>
    </template>

    <TrackFormDialog
      v-model:visible="showForm"
      mode="edit"
      :track="editingTrack"
      :loading="saving"
      :artists-options="artistOptions"
      :albums-options="albumOptions"
      :genres-options="genreOptions"
      @submit="handleEditSubmit"
      @cancel="closeForm"
    />

    <AdminDeleteConfirm
      v-model="showDelete"
      title="حذف آهنگ"
      :item-name="track?.title"
      :deleting="deleting"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { Book, ChevronLeft, Clock, Headphones, Image, Play, Tag, User } from 'lucide-vue-next'
import Button from 'primevue/button'
import Select from 'primevue/select'
import { useToast } from 'primevue/usetoast'
import { computed, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { TrackFormPayload } from '@/components/admin/TrackFormDialog.vue'
import type { Album } from '@/services/api/catalog/albums'
import type { Artist } from '@/services/api/catalog/artists'
import type {
  Track,
  TrackArtistRequest,
  TrackStatus,
  TrackUpdatePayload,
} from '@/services/api/catalog/tracks'
import type { Lyrics } from '@/services/api/lyrics'

import AdminAudioPreview from '@/components/admin/AdminAudioPreview.vue'
import AdminDeleteConfirm from '@/components/admin/AdminDeleteConfirm.vue'
import AdminEmptyState from '@/components/admin/AdminEmptyState.vue'
import TrackFormDialog from '@/components/admin/TrackFormDialog.vue'
import { useAdminAlbums } from '@/composables/admin/useAdminAlbums'
import { useAdminArtists } from '@/composables/admin/useAdminArtists'
import { useAdminGenres } from '@/composables/admin/useAdminGenres'
import { client } from '@/composables/useRequest'
import { useAlbumsApi } from '@/services/api/catalog/albums'
import { useArtistsApi } from '@/services/api/catalog/artists'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { useLyricsApi } from '@/services/api/lyrics'
import { LyricsApiRoutes } from '@/services/api/lyrics/enums'
import { useUserAuthStore } from '@/stores/user-auth'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

type CatalogId = number | string

type CatalogOption = {
  avatar_url?: null | string
  cover_url?: null | string
  id: CatalogId
  image_url?: null | string
  name: string
  slug?: string
}

interface EditingTrack extends Track {
  genre_ids?: CatalogId[]
  lyrics?: string
  lyrics_language?: string
  lyrics_type?: 'plain' | 'synced'
}

const router = useRouter()
const route = useRoute()
const toast = useToast()
const tracksApi = useTracksApi()
const artistsApi = useArtistsApi()
const albumsApi = useAlbumsApi()
const lyricsApi = useLyricsApi()

const { artists, fetchArtists } = useAdminArtists()
const { albums, fetchAlbums } = useAdminAlbums()
const { fetchGenres, genres } = useAdminGenres()

const TRACK_STATUS_META: Record<TrackStatus, { className: string; label: string }> = {
  approved: {
    className: 'border-info/30 bg-info-subtle text-info',
    label: 'تأیید شده',
  },
  draft: {
    className: 'border-border-subtle bg-surface-hover text-tertiary',
    label: 'پیش‌نویس',
  },
  needs_review: {
    className: 'border-warning/30 bg-warning-subtle text-warning',
    label: 'نیاز به بررسی',
  },
  published: {
    className: 'border-accent/25 bg-accent-subtle text-accent',
    label: 'منتشر شده',
  },
}

const lyricsLanguageOptions = [
  { label: 'فارسی (fa)', value: 'fa' },
  { label: 'انگلیسی (en)', value: 'en' },
  { label: 'عربی (ar)', value: 'ar' },
  { label: 'ترکی (tr)', value: 'tr' },
]

const authStore = useUserAuthStore()
const track = ref<null | Track>(null)
const previewAudioUrl = computed<null | string>(() => {
  const t = track.value
  if (!t?.id) return null
  const apiBase = String(import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '')
  const streamUrl = `${apiBase}/admin/player/tracks/${encodeURIComponent(String(t.id))}/stream`
  const token = authStore.token
  return token ? `${streamUrl}?token=${encodeURIComponent(token)}` : (t.audio_url ?? streamUrl)
})
const artist = ref<Artist | null>(null)
const parentAlbum = ref<Album | null>(null)
const trackLyrics = ref<Lyrics | null>(null)
const loadingLyrics = ref(false)
const selectedLyricsLanguage = ref('fa')
const loading = ref(true)
const error = ref('')
const coverFailed = ref(false)
const albumCoverFailed = ref(false)

const showForm = ref(false)
const editingTrack = ref<EditingTrack | null>(null)
const hadExistingLyrics = ref(false)
const saving = ref(false)
const publishing = ref(false)
const showDelete = ref(false)
const deleting = ref(false)
const fetchingLrc = ref(false)
const aiPolling = ref(false)
const enriching = ref(false)
let pollTimer: null | ReturnType<typeof setTimeout> = null

const trackStatus = computed<TrackStatus>(() => track.value?.status ?? 'draft')
const trackStatusMeta = computed(
  () => TRACK_STATUS_META[trackStatus.value] ?? TRACK_STATUS_META.draft,
)

const artistOptions = computed(() =>
  normalizeCatalogOptions(artists.value as unknown as Array<Record<string, unknown>>),
)

const albumOptions = computed(() =>
  normalizeCatalogOptions(albums.value as unknown as Array<Record<string, unknown>>),
)

const genreOptions = computed(() =>
  normalizeCatalogOptions(genres.value as unknown as Array<Record<string, unknown>>),
)

void loadTrack()
void Promise.allSettled([fetchArtists(), fetchAlbums(), fetchGenres()])

onUnmounted(() => {
  stopPolling()
})

function closeForm() {
  showForm.value = false
  editingTrack.value = null
  hadExistingLyrics.value = false
}

function formatPlayCount(count: number): string {
  if (count >= 1_000_000) {
    return `${toPersianDigits((count / 1_000_000).toFixed(1).replace(/\.0$/, ''))} میلیون`
  }
  if (count >= 1_000) {
    return `${toPersianDigits((count / 1_000).toFixed(1).replace(/\.0$/, ''))} هزار`
  }
  return toPersianDigits(count)
}

async function handleDelete() {
  if (!track.value) return
  deleting.value = true
  try {
    await tracksApi.adminDeleteTrack(track.value.id)
    toast.add({ life: 2500, severity: 'success', summary: 'آهنگ حذف شد' })
    router.push({ name: 'admin.tracks' })
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطای ناشناخته',
      life: 3000,
      severity: 'error',
      summary: 'حذف آهنگ ناموفق بود',
    })
  } finally {
    deleting.value = false
  }
}

async function handleEditSubmit(payload: TrackFormPayload) {
  if (!track.value) return
  saving.value = true
  try {
    let trackArtists: TrackArtistRequest[] | undefined
    if (payload.credits?.length) {
      trackArtists = payload.credits.map((credit, index) => ({
        artist_id: credit.artist_id,
        position: index,
        role: credit.role,
      }))
    } else {
      const primaryId = payload.artist_ids?.[0]
      if (primaryId) {
        trackArtists = [{ artist_id: primaryId, position: 0, role: 'primary' }]
        if (payload.featured_artist_ids?.length) {
          trackArtists.push(
            ...payload.featured_artist_ids.map((id, index) => ({
              artist_id: id,
              position: index + 1,
              role: 'featured' as const,
            })),
          )
        }
      }
    }

    // Backend UpdateRequest uses `cleared_fields` with snake_case DB column names
    const clearedFields: string[] = []
    if (payload.album_id === null && track.value.album_id != null) clearedFields.push('album_id')
    if (payload.track_number === null && track.value.track_number != null)
      clearedFields.push('track_number')
    if (payload.cover_url === null && track.value.cover_url != null) clearedFields.push('cover_url')
    if (payload.audio_url === null && track.value.audio_url != null) clearedFields.push('audio_url')

    const updatePayload: TrackUpdatePayload = {
      artist_id: payload.artist_ids?.[0] ?? null,
      artists: trackArtists,
      explicit: payload.explicit ?? false,
      genre_ids: payload.genre_ids ?? [],
      is_public: track.value.is_public ?? true,
      title: payload.title,
    }
    if (payload.album_id !== null || clearedFields.includes('album_id')) {
      updatePayload.album_id = payload.album_id ?? null
    }
    if (payload.track_number !== null || clearedFields.includes('track_number')) {
      updatePayload.track_number = payload.track_number ?? null
    }
    if (payload.cover_url !== null || clearedFields.includes('cover_url')) {
      updatePayload.cover_url = payload.cover_url ?? null
    }
    if (payload.audio_url !== null || clearedFields.includes('audio_url')) {
      updatePayload.audio_url = payload.audio_url ?? null
    }
    if (payload.duration_seconds != null) {
      updatePayload.duration_seconds = payload.duration_seconds
    }
    if (payload.status) {
      updatePayload.status = payload.status
    }
    if (clearedFields.length > 0) {
      updatePayload.cleared_fields = clearedFields
    }

    const updated = await tracksApi.adminUpdateTrack(track.value.id, updatePayload)
    track.value = updated
    coverFailed.value = false

    // Refresh related artist & album if IDs changed
    const [artistData, albumData] = await Promise.all([
      updated.artist_id
        ? artistsApi.getArtist(String(updated.artist_id)).catch(() => null)
        : Promise.resolve(null),
      updated.album_id
        ? albumsApi.getAlbum(String(updated.album_id)).catch(() => null)
        : Promise.resolve(null),
    ])
    artist.value = artistData
    parentAlbum.value = albumData
    albumCoverFailed.value = false

    // Sync lyrics — backend strictly validates `type` as 'plain' | 'lrc'
    const content = payload.lyrics?.trim() ?? ''
    if (content) {
      const language = payload.lyrics_language?.trim() || 'fa'
      const apiType = payload.lyrics_type === 'synced' ? 'lrc' : 'plain'

      let existingId: null | number | string = null
      try {
        const allLyrics = await lyricsApi.getLyricsByTrackID(track.value.id, { silent: true })
        const target = allLyrics.find((l) => l.language === language) ?? allLyrics[0]
        existingId = target?.id ?? null
      } catch {
        // No existing lyrics
      }

      if (existingId) {
        await lyricsApi.adminUpdateLyrics(existingId, {
          content,
          language,
          type: apiType,
        })
      } else {
        await lyricsApi.adminCreateLyrics({
          content,
          language,
          track_id: track.value.id,
          type: apiType,
        })
      }
    } else if (hadExistingLyrics.value) {
      try {
        const allLyrics = await lyricsApi.getLyricsByTrackID(track.value.id, { silent: true })
        for (const l of allLyrics) {
          if (l?.id) await lyricsApi.adminDeleteLyrics(l.id)
        }
      } catch {
        // Nothing to delete
      }
    }

    closeForm()
    await refreshLyrics(String(track.value.id), payload.lyrics_language?.trim() || undefined)
    toast.add({ life: 2500, severity: 'success', summary: 'آهنگ به‌روزرسانی شد' })
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطای ناشناخته',
      life: 3000,
      severity: 'error',
      summary: 'به‌روزرسانی آهنگ ناموفق بود',
    })
  } finally {
    saving.value = false
  }
}

async function handleEnrichTrack() {
  if (!track.value) return
  enriching.value = true
  try {
    await tracksApi.adminEnrichTrack(track.value.id)
    toast.add({ life: 3000, severity: 'success', summary: 'تکمیل اطلاعات آهنگ انجام شد' })
    await loadTrack()
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطای ناشناخته',
      life: 3000,
      severity: 'error',
      summary: 'تکمیل اطلاعات ناموفق بود',
    })
  } finally {
    enriching.value = false
  }
}

async function handlePublishTrack() {
  if (!track.value) return
  publishing.value = true
  try {
    const updated = await tracksApi.adminPublishTrack(track.value.id)
    track.value = updated
    toast.add({
      detail: `آهنگ «${updated.title}» منتشر شد.`,
      life: 2500,
      severity: 'success',
      summary: 'آهنگ منتشر شد',
    })
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطای ناشناخته',
      life: 3000,
      severity: 'error',
      summary: 'انتشار آهنگ ناموفق بود',
    })
  } finally {
    publishing.value = false
  }
}

async function handleFetchLRC() {
  if (!track.value) return
  fetchingLrc.value = true
  const trackId = String(track.value.id)
  const language = selectedLyricsLanguage.value || 'fa'
  try {
    const response = await client.post<{
      data?: Lyrics
      job_id?: string
      message?: string
      source: 'ai' | 'lrclib' | 'none' | 'openrouter'
      success: boolean
      track_id?: string
    }>(LyricsApiRoutes.ADMIN_FETCH_OR_GENERATE.replace(':trackId', trackId), { language })
    const result = response.data
    if (result.source === 'lrclib' || result.source === 'openrouter') {
      if (result.data?.content) {
        trackLyrics.value = result.data
      }
      toast.add({
        life: 3000,
        severity: 'success',
        summary:
          result.source === 'lrclib'
            ? 'متن آهنگ از LRCLIB دریافت و ذخیره شد.'
            : 'متن آهنگ با هوش مصنوعی دریافت و ذخیره شد.',
      })
      await refreshLyrics(trackId, language)
    } else if (result.source === 'ai') {
      toast.add({
        detail:
          'متن در اینترنت یافت نشد. تولید متن از روی فایل صوتی آغاز شد؛ این فرایند ممکن است چند دقیقه طول بکشد.',
        life: 5000,
        severity: 'info',
        summary: 'تولید متن با هوش مصنوعی آغاز شد',
      })
      startAiPolling(trackId)
    } else {
      toast.add({
        detail: result.message || 'نتیجه‌ای از LRCLIB یا سرویس هوش مصنوعی یافت نشد.',
        life: 4000,
        severity: 'warn',
        summary: 'متنی برای این آهنگ یافت نشد',
      })
    }
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'خطای ناشناخته',
      life: 3000,
      severity: 'error',
      summary: 'دریافت متن آهنگ ناموفق بود',
    })
  } finally {
    fetchingLrc.value = false
  }
}

async function refreshLyrics(trackId: string, preferredLanguage?: string) {
  loadingLyrics.value = true
  try {
    let fetched = await lyricsApi.getTrackLyrics(trackId, preferredLanguage, { silent: true })
    if (!fetched?.content && preferredLanguage) {
      fetched = await lyricsApi.getTrackLyrics(trackId, undefined, { silent: true })
    }
    if (fetched?.content) {
      trackLyrics.value = fetched
      if (fetched.language && lyricsLanguageOptions.some((o) => o.value === fetched.language)) {
        selectedLyricsLanguage.value = fetched.language
      }
    } else {
      trackLyrics.value = null
    }
  } catch {
    trackLyrics.value = null
  } finally {
    loadingLyrics.value = false
  }
}

async function loadTrack() {
  const id = String(route.params.id ?? '')
  loading.value = true
  error.value = ''
  coverFailed.value = false
  albumCoverFailed.value = false
  try {
    const loadedTrack = await tracksApi.getTrack(id)
    track.value = loadedTrack

    const [artistResult, albumResult] = await Promise.allSettled([
      loadedTrack.artist_id
        ? artistsApi.getArtist(String(loadedTrack.artist_id))
        : Promise.resolve(null),
      loadedTrack.album_id
        ? albumsApi.getAlbum(String(loadedTrack.album_id))
        : Promise.resolve(null),
      refreshLyrics(id),
    ])

    artist.value = artistResult.status === 'fulfilled' ? artistResult.value : null
    parentAlbum.value = albumResult.status === 'fulfilled' ? albumResult.value : null
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'خطا در بارگذاری اطلاعات آهنگ.'
  } finally {
    loading.value = false
  }
}

function normalizeCatalogOptions(
  items: Array<Record<string, unknown>> | null | undefined,
): CatalogOption[] {
  if (!Array.isArray(items)) return []
  const out: CatalogOption[] = []
  for (const item of items) {
    const id = (item.id ?? item.artist_id ?? item.album_id ?? item.genre_id) as
      | CatalogId
      | undefined
    const name = (item.name ??
      item.title ??
      item.artist_name ??
      item.album_title ??
      item.genre_name) as string | undefined
    if (id === undefined || id === null || !name) continue
    out.push({
      avatar_url: (item.avatar_url ?? item.image_url ?? null) as null | string,
      cover_url: (item.cover_url ?? item.image_url ?? null) as null | string,
      id,
      image_url: (item.image_url ?? item.avatar_url ?? item.cover_url ?? null) as null | string,
      name,
      slug: item.slug as string | undefined,
    })
  }
  return out
}

function openDeleteConfirm() {
  showDelete.value = true
}

async function openEdit() {
  if (!track.value) return

  const augmented: EditingTrack = {
    ...track.value,
    genre_ids: (track.value.genres ?? []).map((g: { id: CatalogId }) => g.id),
  }
  hadExistingLyrics.value = false

  try {
    const lyrics = await lyricsApi.getTrackLyrics(track.value.id, undefined, { silent: true })
    if (lyrics?.content) {
      augmented.lyrics = lyrics.content
      augmented.lyrics_language = lyrics.language || 'fa'
      augmented.lyrics_type =
        lyrics.type === 'lrc' || lyrics.type === 'synced' ? 'synced' : 'plain'
      hadExistingLyrics.value = true
    }
  } catch {
    // No lyrics stored yet
  }

  editingTrack.value = augmented
  showForm.value = true
}

function startAiPolling(trackId: string) {
  stopPolling()
  aiPolling.value = true
  let attempts = 0
  const maxAttempts = 30

  const poll = async () => {
    attempts++
    try {
      const status = await lyricsApi.aiStatus(trackId)
      if (status.status === 'completed') {
        stopPolling()
        toast.add({
          life: 3000,
          severity: 'success',
          summary: 'متن آهنگ با هوش مصنوعی تولید و ذخیره شد.',
        })
        await refreshLyrics(trackId, selectedLyricsLanguage.value)
        return
      }
      if (status.status === 'failed') {
        stopPolling()
        toast.add({
          detail: status.message || 'خطای ناشناخته',
          life: 5000,
          severity: 'warn',
          summary: 'تولید متن با هوش مصنوعی ناموفق بود',
        })
        return
      }
    } catch {
      // Ignore transient poll errors
    }

    if (attempts < maxAttempts) {
      pollTimer = setTimeout(() => {
        void poll()
      }, 3000)
    } else {
      stopPolling()
      toast.add({
        detail: 'لطفاً دقایقی دیگر دوباره بررسی کنید.',
        life: 5000,
        severity: 'warn',
        summary: 'تولید متن با هوش مصنوعی همچنان در حال انجام است',
      })
    }
  }

  pollTimer = setTimeout(() => {
    void poll()
  }, 3000)
}

function stopPolling() {
  if (pollTimer) {
    clearTimeout(pollTimer)
    pollTimer = null
  }
  aiPolling.value = false
}
</script>
