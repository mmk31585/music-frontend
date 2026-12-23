<template>
  <div
    dir="rtl"
    class="browse-page mx-auto w-full max-w-7xl overflow-x-clip px-3.5 pt-4 pb-36 sm:px-6 sm:pt-6 lg:px-8"
  >
    <!-- Editorial Hero Header -->
    <section
      class="glass-panel border-border-subtle relative mb-8 overflow-hidden rounded-2xl p-5 sm:mb-10 sm:rounded-3xl sm:p-8"
    >
      <div
        aria-hidden="true"
        class="bg-accent/14 pointer-events-none absolute -top-24 -inset-s-16 h-60 w-60 rounded-full blur-3xl"
      />
      <div
        aria-hidden="true"
        class="pointer-events-none absolute -inset-e-16 -bottom-24 h-56 w-56 rounded-full bg-violet-500/12 blur-3xl"
      />

      <div class="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-3.5 sm:items-center sm:gap-4">
          <div
            class="bg-accent-subtle text-accent border-accent/25 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border sm:h-14 sm:w-14"
          >
            <Compass aria-hidden="true" class="h-6 w-6 sm:h-7 sm:w-7" />
          </div>
          <div class="min-w-0">
            <p class="text-accent text-xs font-bold">کاوش و کشف</p>
            <h1 class="text-primary mt-0.5 text-2xl font-black tracking-tight sm:text-3xl">
              مرور موسیقی و تازه‌ها
            </h1>
            <p class="text-secondary mt-1 text-sm">
              جدیدترین آهنگ‌ها، آلبوم‌های تازه و سبک‌های محبوب را کشف کنید.
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <RouterLink
            to="/ai/mood-explorer"
            class="border-border-default bg-surface-2 text-primary hover:border-border-strong hover:bg-surface-active focus-visible:outline-accent inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 sm:min-h-[40px]"
          >
            <Sparkles aria-hidden="true" class="text-accent h-4 w-4" />
            <span>کشف بر اساس حال‌وهوا</span>
          </RouterLink>

          <RouterLink
            to="/recommendations"
            class="bg-accent text-accent-text hover:bg-accent-hover focus-visible:outline-accent inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-xs font-bold shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 sm:min-h-[40px]"
          >
            <Flame aria-hidden="true" class="h-4 w-4" />
            <span>پیشنهادهای ویژه</span>
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- Loading skeleton -->
    <div v-if="loading" class="space-y-10" aria-busy="true" aria-label="در حال بارگذاری محتوای مرور">
      <div v-for="section in 3" :key="section" class="space-y-4">
        <div class="bg-surface-active h-6 w-44 animate-pulse rounded-lg" />
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          <div
            v-for="card in 5"
            :key="card"
            class="bg-surface-2 border-border-subtle aspect-square animate-pulse rounded-2xl border"
          />
        </div>
      </div>
    </div>

    <div v-else class="space-y-11 sm:space-y-14">
      <!-- 1. New Tracks (تازه‌منتشرشده‌ها) -->
      <section v-if="newTracks.length" aria-labelledby="browse-new-tracks">
        <HomeSectionHeader
          id="browse-new-tracks"
          title="تازه‌منتشرشده‌ها"
          eyebrow="آهنگ‌های جدید"
          see-all-route="/recommendations/recent"
        />
        <HomeCarousel>
          <HomeTrackCard
            v-for="(track, i) in newTracks"
            :key="track.id"
            :item="track"
            :delay="i * 25"
            badge="جدید"
            @play="playTrack"
          />
        </HomeCarousel>
      </section>

      <!-- 2. New Albums (آلبوم‌های تازه) -->
      <section v-if="newAlbums.length" aria-labelledby="browse-new-albums">
        <div class="mb-4 flex items-end justify-between gap-2 sm:mb-5">
          <div>
            <p class="text-accent text-xs font-bold">انتشارهای اخیر</p>
            <h2 id="browse-new-albums" class="text-primary mt-1 text-xl font-black sm:text-2xl">
              آلبوم‌های جدید
            </h2>
          </div>
          <span class="text-tertiary text-xs tabular-nums">
            {{ toPersianDigits(newAlbums.length) }} آلبوم
          </span>
        </div>

        <HomeCarousel>
          <RouterLink
            v-for="album in newAlbums"
            :key="album.id"
            :to="`/album/${album.id}`"
            class="group focus-visible:outline-accent block w-40 shrink-0 rounded-2xl p-2 transition-colors hover:bg-surface-2/80 focus-visible:outline-2 focus-visible:outline-offset-2 sm:w-44"
          >
            <div class="bg-surface-2 border-border-subtle relative aspect-square overflow-hidden rounded-xl border shadow-sm">
              <img
                v-if="album.cover_url"
                :src="album.cover_url"
                :alt="album.title"
                loading="lazy"
                class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                @error="onImgError"
              />
              <div v-else class="flex h-full items-center justify-center">
                <Disc3 aria-hidden="true" class="text-tertiary h-8 w-8" />
              </div>
              <span
                class="bg-accent text-accent-text absolute inset-s-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold shadow"
              >
                تازه
              </span>
              <div
                class="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
              >
                <span class="bg-accent text-accent-text flex h-10 w-10 items-center justify-center rounded-full shadow-lg transition-transform group-hover:scale-105">
                  <Play aria-hidden="true" class="h-4 w-4 fill-current" />
                </span>
              </div>
            </div>
            <p class="text-primary mt-2.5 truncate text-sm font-bold" dir="auto">
              {{ album.title }}
            </p>
            <p class="text-secondary truncate text-xs" dir="auto">
              {{ album.artist_name || 'هنرمند ناشناس' }}
            </p>
          </RouterLink>
        </HomeCarousel>
      </section>

      <!-- 3. Browse All Genres (سبک‌های موسیقی) -->
      <section v-if="genres.length" aria-labelledby="browse-genres-heading">
        <div class="mb-4 flex items-end justify-between gap-2 sm:mb-5">
          <div>
            <p class="text-accent text-xs font-bold">همه دسته‌بندی‌ها</p>
            <h2 id="browse-genres-heading" class="text-primary mt-1 text-xl font-black sm:text-2xl">
              مرور بر اساس سبک
            </h2>
          </div>
          <span class="text-tertiary text-xs tabular-nums">
            {{ toPersianDigits(genres.length) }} سبک
          </span>
        </div>

        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          <RouterLink
            v-for="(genre, index) in genres"
            :key="genre.slug"
            :to="{ path: '/search', query: { genre: genre.slug } }"
            class="genre-tile group focus-visible:outline-accent relative flex min-h-[104px] flex-col justify-between overflow-hidden rounded-2xl p-4 text-white shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 sm:min-h-[116px]"
            :style="{ background: genreGradient(index) }"
          >
            <span class="relative z-10 max-w-[82%] text-base font-black leading-snug drop-shadow-xs sm:text-lg">
              {{ translateGenreName(genre.slug, genre.name) }}
            </span>

            <span
              v-if="genreCount(genre) > 0"
              class="relative z-10 text-xs font-semibold text-white/85 tabular-nums"
            >
              {{ toPersianDigits(genreCount(genre)) }}
              {{ genre.album_count > 0 ? 'آلبوم' : 'آهنگ' }}
            </span>

            <Disc3
              aria-hidden="true"
              class="pointer-events-none absolute -inset-e-3 -bottom-3 h-16 w-16 rotate-12 text-white/20 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-45"
            />
          </RouterLink>
        </div>
      </section>

      <!-- 4. Popular Albums (آلبوم‌های محبوب) -->
      <section v-if="popularAlbums.length" aria-labelledby="browse-popular-albums">
        <div class="mb-4 flex items-end justify-between gap-2 sm:mb-5">
          <div>
            <p class="text-accent text-xs font-bold">منتخب شنوندگان</p>
            <h2 id="browse-popular-albums" class="text-primary mt-1 text-xl font-black sm:text-2xl">
              آلبوم‌های محبوب
            </h2>
          </div>
        </div>

        <HomeCarousel>
          <RouterLink
            v-for="album in popularAlbums"
            :key="album.id"
            :to="`/album/${album.id}`"
            class="group focus-visible:outline-accent block w-40 shrink-0 rounded-2xl p-2 transition-colors hover:bg-surface-2/80 focus-visible:outline-2 focus-visible:outline-offset-2 sm:w-44"
          >
            <div class="bg-surface-2 border-border-subtle relative aspect-square overflow-hidden rounded-xl border shadow-sm">
              <img
                v-if="album.cover_url"
                :src="album.cover_url"
                :alt="album.title"
                loading="lazy"
                class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                @error="onImgError"
              />
              <div v-else class="flex h-full items-center justify-center">
                <Disc3 aria-hidden="true" class="text-tertiary h-8 w-8" />
              </div>
              <div
                class="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
              >
                <span class="bg-accent text-accent-text flex h-10 w-10 items-center justify-center rounded-full shadow-lg transition-transform group-hover:scale-105">
                  <Play aria-hidden="true" class="h-4 w-4 fill-current" />
                </span>
              </div>
            </div>
            <p class="text-primary mt-2.5 truncate text-sm font-bold" dir="auto">
              {{ album.title }}
            </p>
            <p class="text-secondary truncate text-xs" dir="auto">
              {{ album.artist_name || 'هنرمند ناشناس' }}
            </p>
          </RouterLink>
        </HomeCarousel>
      </section>

      <!-- 5. Popular Artists (هنرمندان محبوب) -->
      <section v-if="popularArtists.length" aria-labelledby="browse-popular-artists">
        <div class="mb-4 flex items-end justify-between gap-2 sm:mb-5">
          <div>
            <p class="text-accent text-xs font-bold">چهره‌های شاخص</p>
            <h2 id="browse-popular-artists" class="text-primary mt-1 text-xl font-black sm:text-2xl">
              هنرمندان محبوب
            </h2>
          </div>
        </div>

        <HomeCarousel>
          <RouterLink
            v-for="item in popularArtists"
            :key="item.id"
            :to="`/artist/${item.id}`"
            class="group focus-visible:outline-accent flex w-36 shrink-0 flex-col items-center rounded-2xl p-3 text-center transition-colors hover:bg-surface-2/80 focus-visible:outline-2 focus-visible:outline-offset-2 sm:w-40"
          >
            <div
              class="border-border-subtle bg-surface-2 relative h-28 w-28 overflow-hidden rounded-full border shadow-md sm:h-32 sm:w-32"
            >
              <img
                v-if="item.image_url"
                :src="item.image_url"
                :alt="item.name"
                loading="lazy"
                class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                @error="onImgError"
              />
              <div v-else class="flex h-full items-center justify-center">
                <User aria-hidden="true" class="text-tertiary h-8 w-8" />
              </div>
            </div>
            <div class="mt-3 flex max-w-full items-center justify-center gap-1">
              <p class="text-primary group-hover:text-accent truncate text-sm font-bold transition-colors">
                {{ item.name }}
              </p>
              <BadgeCheck
                v-if="item.is_verified"
                aria-label="تأیید شده"
                class="text-accent h-4 w-4 shrink-0"
              />
            </div>
            <p v-if="item.album_count > 0 || item.track_count > 0" class="text-tertiary mt-0.5 text-xs tabular-nums">
              {{ item.album_count > 0 ? `${toPersianDigits(item.album_count)} آلبوم` : `${toPersianDigits(item.track_count)} آهنگ` }}
            </p>
          </RouterLink>
        </HomeCarousel>
      </section>

      <!-- Empty fallback if catalog is completely empty -->
      <div
        v-if="!newTracks.length && !newAlbums.length && !genres.length && !popularAlbums.length && !popularArtists.length"
        class="glass-panel border-border-subtle rounded-2xl px-4 py-12 sm:rounded-3xl"
      >
        <AppEmptyState
          icon="pi pi-compass"
          title="هنوز محتوایی برای مرور ثبت نشده است"
          description="به محض افزوده شدن آثار جدید، تازه‌ترین موسیقی‌ها و سبک‌ها اینجا نمایش داده می‌شوند."
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BadgeCheck, Compass, Disc3, Flame, Play, Sparkles, User } from 'lucide-vue-next'
import { onMounted, ref } from 'vue'

import type { BrowseAlbum, BrowseArtist, BrowseGenre } from '@/services/api/browse'
import type { RecommendationTrack } from '@/services/api/recommendation/types'

import { AppEmptyState } from '@/components/common'
import { HomeCarousel, HomeTrackCard } from '@/components/music'
import HomeSectionHeader from '@/components/music/home/HomeSectionHeader.vue'
import { usePlayer } from '@/composables/player'
import { buildPlaybackTrack } from '@/factories/playbackTrack'
import { useBrowseApi } from '@/services/api/browse'
import { useRecommendationsApi } from '@/services/api/recommendation'
import { translateGenreName } from '@/utils/genre'
import { onImgError } from '@/utils/helpers'
import { toPersianDigits } from '@/utils/persian'

const GENRE_GRADIENTS = [
  'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
  'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
  'linear-gradient(135deg, #db2777 0%, #be185d 100%)',
  'linear-gradient(135deg, #d97706 0%, #ea580c 100%)',
  'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
  'linear-gradient(135deg, #dc2626 0%, #e11d48 100%)',
  'linear-gradient(135deg, #0891b2 0%, #0f766e 100%)',
  'linear-gradient(135deg, #9333ea 0%, #c026d3 100%)',
]

const browseApi = useBrowseApi()
const recsApi = useRecommendationsApi()
const player = usePlayer()

const loading = ref(true)
const newTracks = ref<RecommendationTrack[]>([])
const newAlbums = ref<BrowseAlbum[]>([])
const popularAlbums = ref<BrowseAlbum[]>([])
const popularArtists = ref<BrowseArtist[]>([])
const genres = ref<BrowseGenre[]>([])

function genreGradient(index: number): string {
  return GENRE_GRADIENTS[index % GENRE_GRADIENTS.length]!
}

function genreCount(genre: BrowseGenre): number {
  return genre.album_count > 0 ? genre.album_count : genre.track_count
}

function playTrack(item: {
  [key: string]: unknown
  artist_name?: null | string
  cover_url?: null | string
  duration_seconds?: null | number
  id: number | string
  title?: null | string
}) {
  player.playTrack(
    buildPlaybackTrack({
      artist_name: item.artist_name || 'هنرمند ناشناس',
      cover_url: item.cover_url,
      duration_seconds: item.duration_seconds,
      id: String(item.id),
      title: item.title || 'بدون عنوان',
    }),
  )
}

async function loadBrowse() {
  loading.value = true
  try {
    const [overview, recentTracks, newestAlbumsPage, popularAlbumsPage] = await Promise.all([
      browseApi.getOverview().catch(() => null),
      recsApi.getRecent({ limit: 12 }).catch(() => [] as RecommendationTrack[]),
      browseApi.getAlbums({ limit: 12, sort: 'newest' }).catch(() => null),
      browseApi.getAlbums({ limit: 12, sort: 'popular' }).catch(() => null),
    ])

    newTracks.value = Array.isArray(recentTracks) ? recentTracks : []
    if (overview) {
      genres.value = overview.genres
      popularArtists.value = overview.artists
    }

    newAlbums.value = newestAlbumsPage?.items?.length
      ? newestAlbumsPage.items
      : (overview?.albums ?? [])
    popularAlbums.value = popularAlbumsPage?.items?.length
      ? popularAlbumsPage.items
      : (overview?.albums ?? [])

    if (genres.value.length === 0) {
      genres.value = await browseApi.getGenres().catch(() => [])
    }
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadBrowse()
})
</script>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .genre-tile,
  .genre-tile * {
    transition: none !important;
  }
}
</style>
