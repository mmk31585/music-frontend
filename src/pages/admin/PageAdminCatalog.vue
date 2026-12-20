<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="کاتالوگ"
      title="نمای کلی کاتالوگ"
      description="تمامی بخش‌های کاتالوگ عمومی را مرور و محتوا را مدیریت کنید."
    >
      <template #actions>
        <Button
          label="به‌روزرسانی"
          icon="pi pi-refresh"
          text
          size="small"
          :loading="loading"
          class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-3!"
          @click="fetchCatalog"
        />
      </template>
    </AdminSectionHeader>

    <!-- Partial / full error notice -->
    <div
      v-if="loadError && !loading"
      role="alert"
      class="glass-panel border-warning/25 mb-6 flex flex-col items-start justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center"
    >
      <p class="text-warning text-sm">{{ loadError }}</p>
      <Button
        label="تلاش مجدد"
        icon="pi pi-refresh"
        size="small"
        class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! shrink-0! rounded-xl! px-4!"
        @click="fetchCatalog"
      />
    </div>

    <!-- Stats Row -->
    <section class="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <AdminStatCard
        label="آهنگ‌ها"
        :value="totalTracks"
        icon="pi pi-play-circle"
        color="emerald"
        :loading="loading"
      />
      <AdminStatCard
        label="هنرمندان"
        :value="totalArtists"
        icon="pi pi-users"
        color="blue"
        :loading="loading"
      />
      <AdminStatCard
        label="آلبوم‌ها"
        :value="totalAlbums"
        icon="pi pi-book"
        color="purple"
        :loading="loading"
      />
      <AdminStatCard
        label="ژانرها"
        :value="totalGenres"
        icon="pi pi-tags"
        color="amber"
        :loading="loading"
      />
    </section>

    <!-- Content Grid -->
    <section class="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
      <!-- Tracks Panel -->
      <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
        <div
          class="border-border-subtle flex items-center justify-between gap-3 border-b px-5 py-4"
        >
          <div class="flex items-center gap-3">
            <div
              class="bg-accent-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            >
              <PlayCircle aria-hidden="true" class="text-accent h-4 w-4" />
            </div>
            <h2 class="text-primary text-base font-semibold">آهنگ‌ها</h2>
          </div>
          <div class="flex items-center gap-3">
            <span class="text-tertiary text-xs tabular-nums">
              {{ toPersianDigits(tracks.length) }}
            </span>
            <RouterLink
              to="/admin/tracks"
              class="text-accent hover:text-accent-hover inline-flex min-h-11 items-center gap-1 text-xs font-medium transition-colors motion-reduce:transition-none"
            >
              <span>مشاهده همه</span>
              <span aria-hidden="true">←</span>
            </RouterLink>
          </div>
        </div>

        <div v-if="loading" class="divide-border-subtle divide-y">
          <div v-for="i in 6" :key="i" class="flex items-center gap-3 px-5 py-3.5">
            <div
              class="bg-surface-active h-10 w-10 shrink-0 animate-pulse rounded-lg motion-reduce:animate-none"
            />
            <div class="flex-1 space-y-1.5">
              <div
                class="bg-surface-active h-3.5 w-32 animate-pulse rounded motion-reduce:animate-none"
              />
              <div
                class="bg-surface-hover h-3 w-44 animate-pulse rounded motion-reduce:animate-none"
              />
            </div>
          </div>
        </div>

        <AdminEmptyState
          v-else-if="tracks.length === 0"
          icon="pi pi-play-circle"
          title="آهنگی یافت نشد"
          description="هنوز آهنگی در کاتالوگ عمومی ثبت نشده است."
        />

        <div v-else class="divide-border-subtle max-h-125 divide-y overflow-y-auto">
          <div
            v-for="(track, i) in tracks"
            :key="track.id"
            class="group hover:bg-surface-hover/60 flex items-center gap-3 px-4 py-3 transition-colors sm:px-5 motion-reduce:transition-none"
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

            <div
              class="bg-surface-2 border-border-subtle h-10 w-10 shrink-0 overflow-hidden rounded-lg border"
            >
              <img
                v-if="track.cover_url"
                :src="track.cover_url"
                :alt="track.title"
                loading="lazy"
                class="h-full w-full object-cover"
                @error="($event.target as HTMLImageElement).style.display = 'none'"
              />
              <div v-else class="flex h-full w-full items-center justify-center">
                <Music aria-hidden="true" class="text-tertiary h-4 w-4" />
              </div>
            </div>

            <div class="min-w-0 flex-1">
              <p class="text-primary truncate text-sm font-medium">{{ track.title }}</p>
              <p class="text-tertiary truncate text-xs">
                {{ track.artist_name || 'هنرمند ناشناس' }}
                <span v-if="track.album_title"> · {{ track.album_title }}</span>
              </p>
            </div>

            <span class="text-tertiary shrink-0 text-xs tabular-nums">
              {{ formatTimePersian(track.duration_seconds) }}
            </span>
          </div>
        </div>
      </div>

      <!-- Secondary Column -->
      <div class="space-y-6">
        <!-- Artists Panel -->
        <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
          <div
            class="border-border-subtle flex items-center justify-between gap-3 border-b px-5 py-4"
          >
            <div class="flex items-center gap-3">
              <div
                class="bg-info-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              >
                <Users aria-hidden="true" class="text-info h-4 w-4" />
              </div>
              <h2 class="text-primary text-base font-semibold">هنرمندان</h2>
            </div>
            <RouterLink
              to="/admin/artists"
              class="text-accent hover:text-accent-hover inline-flex min-h-11 items-center gap-1 text-xs font-medium transition-colors motion-reduce:transition-none"
            >
              <span>مدیریت</span>
              <span aria-hidden="true">←</span>
            </RouterLink>
          </div>

          <div v-if="loading" class="divide-border-subtle divide-y">
            <div v-for="i in 4" :key="i" class="flex items-center gap-3 px-5 py-3">
              <div
                class="bg-surface-active h-9 w-9 shrink-0 animate-pulse rounded-full motion-reduce:animate-none"
              />
              <div
                class="bg-surface-active h-3.5 w-28 animate-pulse rounded motion-reduce:animate-none"
              />
            </div>
          </div>

          <div v-else-if="artists.length === 0" class="py-10 text-center">
            <p class="text-tertiary text-sm">هنرمندی یافت نشد</p>
          </div>

          <div v-else class="divide-border-subtle max-h-60 divide-y overflow-y-auto">
            <div
              v-for="artist in artists"
              :key="artist.id"
              class="hover:bg-surface-hover/60 flex items-center gap-3 px-5 py-3 transition-colors motion-reduce:transition-none"
            >
              <div
                class="bg-surface-2 border-border-subtle flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border"
              >
                <img
                  v-if="artist.image_url && artist.image_url.length > 5"
                  :src="artist.image_url"
                  :alt="artist.name"
                  loading="lazy"
                  class="h-full w-full object-cover"
                  @error="($event.target as HTMLImageElement).style.display = 'none'"
                />
                <span v-else class="text-tertiary text-xs font-semibold">
                  {{ artist.name.charAt(0).toUpperCase() }}
                </span>
              </div>
              <p class="text-primary truncate text-sm">{{ artist.name }}</p>
              <BadgeCheck
                v-if="artist.is_verified"
                aria-hidden="true"
                class="text-accent h-4 w-4 shrink-0"
              />
            </div>
          </div>
        </div>

        <!-- Albums Panel -->
        <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
          <div
            class="border-border-subtle flex items-center justify-between gap-3 border-b px-5 py-4"
          >
            <div class="flex items-center gap-3">
              <div
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/12"
              >
                <Book aria-hidden="true" class="h-4 w-4 text-purple-400" />
              </div>
              <h2 class="text-primary text-base font-semibold">آلبوم‌ها</h2>
            </div>
            <RouterLink
              to="/admin/albums"
              class="text-accent hover:text-accent-hover inline-flex min-h-11 items-center gap-1 text-xs font-medium transition-colors motion-reduce:transition-none"
            >
              <span>مدیریت</span>
              <span aria-hidden="true">←</span>
            </RouterLink>
          </div>

          <div v-if="loading" class="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3">
            <div v-for="i in 3" :key="i" class="space-y-2">
              <div
                class="bg-surface-active aspect-square animate-pulse rounded-lg motion-reduce:animate-none"
              />
              <div
                class="bg-surface-hover h-3 w-3/4 animate-pulse rounded motion-reduce:animate-none"
              />
            </div>
          </div>

          <div v-else-if="albums.length === 0" class="py-10 text-center">
            <p class="text-tertiary text-sm">آلبومی یافت نشد</p>
          </div>

          <div v-else class="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3">
            <div
              v-for="album in albums.slice(0, 6)"
              :key="album.id"
              class="hover-lift min-w-0 rounded-lg"
            >
              <div
                class="bg-surface-2 border-border-subtle aspect-square overflow-hidden rounded-lg border"
              >
                <img
                  v-if="album.cover_url"
                  :src="album.cover_url"
                  :alt="album.title"
                  loading="lazy"
                  class="h-full w-full object-cover"
                  @error="($event.target as HTMLImageElement).style.display = 'none'"
                />
                <div v-else class="flex h-full w-full items-center justify-center">
                  <Image aria-hidden="true" class="text-tertiary h-5 w-5" />
                </div>
              </div>
              <p class="text-primary mt-1.5 truncate text-xs font-medium">{{ album.title }}</p>
              <p class="text-tertiary truncate text-xs">{{ album.artist_name || '—' }}</p>
            </div>
          </div>
        </div>

        <!-- Genres Panel -->
        <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
          <div
            class="border-border-subtle flex items-center justify-between gap-3 border-b px-5 py-4"
          >
            <div class="flex items-center gap-3">
              <div
                class="bg-warning-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              >
                <Tags aria-hidden="true" class="text-warning h-4 w-4" />
              </div>
              <h2 class="text-primary text-base font-semibold">ژانرها</h2>
            </div>
            <RouterLink
              to="/admin/genres"
              class="text-accent hover:text-accent-hover inline-flex min-h-11 items-center gap-1 text-xs font-medium transition-colors motion-reduce:transition-none"
            >
              <span>مدیریت</span>
              <span aria-hidden="true">←</span>
            </RouterLink>
          </div>

          <div v-if="loading" class="flex flex-wrap gap-2 p-5">
            <div
              v-for="(width, idx) in genreSkeletonWidths"
              :key="idx"
              class="bg-surface-active h-8 animate-pulse rounded-full motion-reduce:animate-none"
              :style="{ width: `${width}px` }"
            />
          </div>

          <div v-else-if="genres.length === 0" class="py-10 text-center">
            <p class="text-tertiary text-sm">ژانری یافت نشد</p>
          </div>

          <div v-else class="flex flex-wrap gap-2 p-5">
            <span
              v-for="genre in genres"
              :key="genre.id"
              class="border-border-subtle bg-surface-hover text-secondary rounded-full border px-3.5 py-1.5 text-xs"
            >
              {{ genre.name }}
            </span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { BadgeCheck, Book, Image, Loader2, Music, Pause, Play, PlayCircle, Tags, Users } from 'lucide-vue-next'
import Button from 'primevue/button'
import { computed, onMounted, ref } from 'vue'

import AdminEmptyState from '@/components/admin/AdminEmptyState.vue'
import AdminSectionHeader from '@/components/admin/AdminSectionHeader.vue'
import AdminStatCard from '@/components/admin/AdminStatCard.vue'
import { usePlayer } from '@/composables/player'
import { useRequest } from '@/composables/useRequest'
import { buildPlaybackTrack } from '@/factories/playbackTrack'
import { type Album, useAlbumsApi } from '@/services/api/catalog/albums'
import { type Artist, useArtistsApi } from '@/services/api/catalog/artists'
import { type Genre, useGenresApi } from '@/services/api/catalog/genres'
import { type Track, useTracksApi } from '@/services/api/catalog/tracks'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

interface CatalogStats {
  total_albums: number
  total_artists: number
  total_genres: number
  total_tracks: number
}

const { getTracks } = useTracksApi()
const { getArtists } = useArtistsApi()
const { getAlbums } = useAlbumsApi()
const { getGenres } = useGenresApi()

const genreSkeletonWidths = [68, 92, 76, 108, 84, 96]

const loading = ref(false)
const loadError = ref('')
const loadingTrackId = ref<null | string>(null)
const tracks = ref<Track[]>([])
const artists = ref<Artist[]>([])
const albums = ref<Album[]>([])
const genres = ref<Genre[]>([])
const stats = ref<CatalogStats | null>(null)
const player = usePlayer()

const totalTracks = computed(() => stats.value?.total_tracks ?? tracks.value.length)
const totalArtists = computed(() => stats.value?.total_artists ?? artists.value.length)
const totalAlbums = computed(() => stats.value?.total_albums ?? albums.value.length)
const totalGenres = computed(() => stats.value?.total_genres ?? genres.value.length)

async function fetchCatalog() {
  loading.value = true
  loadError.value = ''
  try {
    const [statsRes, tracksRes, artistsRes, albumsRes, genresRes] = await Promise.allSettled([
      useRequest<CatalogStats>('/admin/catalog/stats', { method: 'GET' }, { silent: true }),
      getTracks({ limit: 20 }),
      getArtists(),
      getAlbums({ limit: 6 }),
      getGenres(),
    ])

    let failures = 0
    if (statsRes.status === 'fulfilled') stats.value = statsRes.value
    else stats.value = null

    if (tracksRes.status === 'fulfilled') tracks.value = tracksRes.value
    else failures += 1

    if (artistsRes.status === 'fulfilled') artists.value = artistsRes.value
    else failures += 1

    if (albumsRes.status === 'fulfilled') albums.value = albumsRes.value
    else failures += 1

    if (genresRes.status === 'fulfilled') genres.value = genresRes.value
    else failures += 1

    if (failures === 4) {
      loadError.value = 'بارگذاری اطلاعات کاتالوگ با خطا مواجه شد.'
    } else if (failures > 0) {
      loadError.value = 'بخشی از اطلاعات کاتالوگ بارگذاری نشد.'
    }
  } finally {
    loading.value = false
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

onMounted(fetchCatalog)
</script>
