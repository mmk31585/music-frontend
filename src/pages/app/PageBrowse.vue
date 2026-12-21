<template>
  <div
    dir="rtl"
    class="browse-page mx-auto w-full max-w-7xl overflow-x-clip px-3.5 pt-4 pb-36 sm:px-6 sm:pt-6 lg:px-8"
  >
    <!-- Hero Header -->
    <section
      class="glass-panel border-border-subtle relative mb-8 overflow-hidden rounded-2xl p-5 sm:mb-10 sm:rounded-3xl sm:p-8"
    >
      <div
        aria-hidden="true"
        class="bg-accent/12 pointer-events-none absolute -top-20 -start-16 h-56 w-56 rounded-full blur-3xl"
      />
      <div class="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-3.5 sm:items-center sm:gap-4">
          <div
            class="bg-accent-subtle text-accent border-accent/20 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border sm:h-14 sm:w-14"
          >
            <Compass aria-hidden="true" class="h-6 w-6 sm:h-7 sm:w-7" />
          </div>
          <div class="min-w-0">
            <h1 class="text-primary text-2xl font-black tracking-tight sm:text-3xl">
              مرور و کشف موسیقی
            </h1>
            <p class="text-secondary mt-1 text-sm">
              آلبوم‌ها و هنرمندان را بر اساس ژانر، دوره و سال انتشار کاوش کنید.
            </p>
          </div>
        </div>

        <button
          v-if="hasActiveFilters"
          type="button"
          class="border-border-default bg-surface-2 text-secondary hover:border-border-strong hover:text-primary focus-visible:outline-accent inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 self-start rounded-full border px-4 py-2 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 sm:self-auto"
          @click="clearAllFilters"
        >
          <RotateCcw aria-hidden="true" class="h-3.5 w-3.5" />
          <span>پاک کردن همه فیلترها</span>
        </button>
      </div>
    </section>

    <div class="space-y-10 sm:space-y-14">
      <!-- 1. Explore by Genre -->
      <section aria-labelledby="browse-genres-heading">
        <div class="mb-4 flex flex-wrap items-end justify-between gap-2 sm:mb-5">
          <div>
            <p class="text-accent text-xs font-bold">سبک‌های موسیقی</p>
            <h2 id="browse-genres-heading" class="text-primary mt-1 text-xl font-black sm:text-2xl">
              مرور بر اساس ژانر
            </h2>
          </div>
          <button
            v-if="selectedGenre"
            type="button"
            class="text-accent hover:text-accent-hover text-xs font-semibold transition hover:underline"
            @click="selectGenre(selectedGenre)"
          >
            نمایش همه ژانرها
          </button>
        </div>

        <!-- Genre skeletons -->
        <div
          v-if="genresLoading"
          class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
          aria-busy="true"
        >
          <div
            v-for="i in 6"
            :key="i"
            class="bg-surface-2 border-border-subtle h-20 animate-pulse rounded-2xl border"
          />
        </div>

        <!-- Genre grid -->
        <div
          v-else-if="genres.length"
          class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
        >
          <button
            v-for="(genre, index) in genres"
            :key="genre.slug"
            type="button"
            :aria-pressed="selectedGenre === genre.slug"
            class="group focus-visible:outline-accent relative flex min-h-[82px] flex-col justify-between overflow-hidden rounded-2xl border p-3.5 text-start transition focus-visible:outline-2 focus-visible:outline-offset-2"
            :class="
              selectedGenre === genre.slug
                ? 'border-accent bg-accent-subtle text-primary shadow-md'
                : 'border-border-subtle bg-surface-1 hover:border-border-strong hover:bg-surface-2 text-primary'
            "
            @click="selectGenre(genre.slug)"
          >
            <span
              aria-hidden="true"
              class="absolute -end-4 -top-4 h-16 w-16 rounded-full opacity-20 blur-xl transition-opacity group-hover:opacity-35"
              :style="{ background: genreAccentColor(genre, index) }"
            />
            <span class="relative z-10 flex items-center justify-between gap-2">
              <span
                class="h-2.5 w-2.5 shrink-0 rounded-full"
                :style="{ background: genreAccentColor(genre, index) }"
              />
              <Check
                v-if="selectedGenre === genre.slug"
                aria-hidden="true"
                class="text-accent h-4 w-4 shrink-0"
              />
            </span>
            <span class="relative z-10 mt-2">
              <span class="block truncate text-sm font-bold">
                {{ translateGenreName(genre.slug, genre.name) }}
              </span>
              <span
                v-if="genreCount(genre) > 0"
                class="text-tertiary mt-0.5 block text-[11px] tabular-nums"
              >
                {{ toPersianDigits(genreCount(genre)) }}
                {{ genre.album_count > 0 ? 'آلبوم' : 'آهنگ' }}
              </span>
            </span>
          </button>
        </div>

        <!-- Genre empty -->
        <div v-else class="glass-panel border-border-subtle rounded-2xl px-4 py-6">
          <AppEmptyState
            icon="pi pi-tags"
            title="ژانری برای نمایش وجود ندارد"
            description="هنوز دسته‌بندی ژانری در کاتالوگ ثبت نشده است."
          />
        </div>
      </section>

      <!-- 2. Explore by Decade & Year -->
      <section aria-labelledby="browse-years-heading">
        <div class="mb-4 flex flex-wrap items-end justify-between gap-2 sm:mb-5">
          <div>
            <p class="text-accent text-xs font-bold">سفر در زمان</p>
            <h2 id="browse-years-heading" class="text-primary mt-1 text-xl font-black sm:text-2xl">
              مرور بر اساس دوره و سال
            </h2>
          </div>
          <button
            v-if="selectedDecade !== null || selectedYear !== null"
            type="button"
            class="text-accent hover:text-accent-hover text-xs font-semibold transition hover:underline"
            @click="clearTimeFilters"
          >
            همه سال‌ها
          </button>
        </div>

        <div class="glass-panel border-border-subtle rounded-2xl p-4 sm:rounded-3xl sm:p-6">
          <!-- Loading -->
          <div v-if="yearsLoading" class="flex flex-wrap gap-2" aria-busy="true">
            <div
              v-for="i in 8"
              :key="i"
              class="bg-surface-2 h-10 w-24 animate-pulse rounded-full"
            />
          </div>

          <template v-else-if="decades.length || visibleYears.length">
            <!-- Decades -->
            <div v-if="decades.length">
              <p class="text-tertiary mb-2.5 text-xs font-bold">دهه‌ها</p>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="d in decades"
                  :key="d.decade"
                  type="button"
                  :aria-pressed="selectedDecade === d.decade"
                  class="focus-visible:outline-accent inline-flex min-h-[40px] items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
                  :class="
                    selectedDecade === d.decade
                      ? 'border-accent bg-accent text-accent-text shadow-sm'
                      : 'border-border-subtle bg-surface-2 text-secondary hover:border-border-strong hover:text-primary'
                  "
                  @click="selectDecade(d.decade)"
                >
                  <span class="tabular-nums">
                    {{ d.label || `دهه ${toPersianDigits(d.decade)}` }}
                  </span>
                  <span
                    v-if="decadeCount(d) > 0"
                    class="rounded-full px-1.5 py-0.5 text-[11px] tabular-nums"
                    :class="
                      selectedDecade === d.decade
                        ? 'bg-accent-text/15 text-accent-text'
                        : 'bg-surface-3 text-tertiary'
                    "
                  >
                    {{ toPersianDigits(decadeCount(d)) }}
                  </span>
                </button>
              </div>
            </div>

            <!-- Years -->
            <div
              v-if="visibleYears.length"
              :class="decades.length ? 'border-border-subtle mt-5 border-t pt-4' : ''"
            >
              <p class="text-tertiary mb-2.5 text-xs font-bold">سال انتشار</p>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="y in visibleYears"
                  :key="y.year"
                  type="button"
                  :aria-pressed="selectedYear === y.year"
                  class="focus-visible:outline-accent inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-semibold tabular-nums transition focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-sm"
                  :class="
                    selectedYear === y.year
                      ? 'border-accent bg-accent-subtle text-accent'
                      : 'border-border-subtle bg-surface-2/70 text-secondary hover:border-border-strong hover:text-primary'
                  "
                  @click="selectYear(y.year)"
                >
                  <span>{{ toPersianDigits(y.year) }}</span>
                  <span v-if="yearCount(y) > 0" class="text-tertiary text-[11px]">
                    ({{ toPersianDigits(yearCount(y)) }})
                  </span>
                </button>
              </div>
            </div>
          </template>

          <AppEmptyState
            v-else
            icon="pi pi-calendar"
            title="اطلاعات دوره و سال موجود نیست"
            description="پس از ثبت تاریخ انتشار آثار، فیلترهای زمانی در این بخش نمایش داده می‌شوند."
          />
        </div>
      </section>

      <!-- 3. Albums Explorer -->
      <section aria-labelledby="browse-albums-heading" aria-live="polite">
        <div class="mb-4 flex flex-col gap-3 sm:mb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p class="text-accent text-xs font-bold">کاتالوگ</p>
            <h2 id="browse-albums-heading" class="text-primary mt-1 text-xl font-black sm:text-2xl">
              مرور آلبوم‌ها
            </h2>
          </div>

          <!-- Sort controls -->
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-tertiary text-xs font-medium">مرتب‌سازی:</span>
            <div
              role="group"
              aria-label="مرتب‌سازی آلبوم‌ها"
              class="bg-surface-1 border-border-subtle inline-flex flex-wrap gap-1 rounded-2xl border p-1"
            >
              <button
                v-for="option in sortOptions"
                :key="option.value"
                type="button"
                :aria-pressed="selectedSort === option.value"
                class="focus-visible:outline-accent rounded-xl px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
                :class="
                  selectedSort === option.value
                    ? 'bg-accent text-accent-text shadow-sm'
                    : 'text-secondary hover:bg-surface-2 hover:text-primary'
                "
                @click="selectSort(option.value)"
              >
                {{ option.label }}
              </button>
            </div>
          </div>
        </div>

        <!-- Active Filter Chips -->
        <div v-if="hasActiveFilters" class="mb-5 flex flex-wrap items-center gap-2">
          <span class="text-tertiary text-xs font-medium">فیلترهای فعال:</span>
          <button
            v-if="selectedGenre"
            type="button"
            class="border-accent/30 bg-accent-subtle text-accent inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition hover:opacity-85"
            @click="selectGenre(selectedGenre)"
          >
            <span>ژانر: {{ activeGenreLabel }}</span>
            <X aria-hidden="true" class="h-3.5 w-3.5" />
          </button>
          <button
            v-if="selectedDecade !== null"
            type="button"
            class="border-accent/30 bg-accent-subtle text-accent inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition hover:opacity-85"
            @click="selectDecade(selectedDecade)"
          >
            <span>دهه {{ toPersianDigits(selectedDecade) }}</span>
            <X aria-hidden="true" class="h-3.5 w-3.5" />
          </button>
          <button
            v-if="selectedYear !== null"
            type="button"
            class="border-accent/30 bg-accent-subtle text-accent inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition hover:opacity-85"
            @click="selectYear(selectedYear)"
          >
            <span>سال {{ toPersianDigits(selectedYear) }}</span>
            <X aria-hidden="true" class="h-3.5 w-3.5" />
          </button>
        </div>

        <!-- Albums loading skeletons -->
        <div
          v-if="albumsLoading"
          class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
          aria-busy="true"
        >
          <div v-for="i in 10" :key="i" class="space-y-2.5">
            <div class="bg-surface-2 border-border-subtle aspect-square animate-pulse rounded-2xl border" />
            <div class="bg-surface-2 h-4 w-3/4 animate-pulse rounded" />
            <div class="bg-surface-2 h-3 w-1/2 animate-pulse rounded" />
          </div>
        </div>

        <!-- Albums grid -->
        <template v-else-if="albums.length">
          <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            <RouterLink
              v-for="item in albums"
              :key="String(item.id)"
              :to="`/album/${item.id}`"
              class="group block space-y-2.5"
            >
              <div
                class="bg-surface-2 ring-border-subtle group-hover:ring-accent/50 relative aspect-square overflow-hidden rounded-2xl shadow-md ring-1 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-lg"
              >
                <img
                  v-if="item.cover_url"
                  :src="item.cover_url"
                  :alt="item.title"
                  loading="lazy"
                  class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  @error="onImgError"
                />
                <div v-else class="flex h-full items-center justify-center">
                  <Disc3 aria-hidden="true" class="text-tertiary h-9 w-9" />
                </div>
                <div
                  class="bg-bg-overlay/35 absolute inset-0 flex items-center justify-center opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100"
                >
                  <div
                    class="bg-accent text-accent-text flex h-11 w-11 items-center justify-center rounded-full shadow-xl transition-transform group-hover:scale-110"
                  >
                    <Play aria-hidden="true" class="h-5 w-5 fill-current" />
                  </div>
                </div>
              </div>
              <div class="space-y-0.5 px-0.5">
                <p class="text-primary group-hover:text-accent truncate text-sm font-bold transition-colors">
                  <bdi>{{ item.title }}</bdi>
                </p>
                <p v-if="item.artist_name" class="text-secondary truncate text-xs">
                  {{ item.artist_name }}
                </p>
                <p class="text-tertiary text-xs tabular-nums">
                  {{ formatAlbumMeta(item) }}
                </p>
              </div>
            </RouterLink>
          </div>

          <!-- Load More -->
          <div v-if="hasMoreAlbums" class="mt-8 flex justify-center">
            <button
              type="button"
              :disabled="albumsLoadingMore"
              class="border-border-default bg-surface-2 text-primary hover:border-accent/50 hover:bg-surface-3 focus-visible:outline-accent inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-7 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2"
              @click="loadMoreAlbums"
            >
              <Loader2 v-if="albumsLoadingMore" aria-hidden="true" class="h-4 w-4 animate-spin" />
              <span>{{ albumsLoadingMore ? 'در حال بارگذاری...' : 'بارگذاری بیشتر' }}</span>
            </button>
          </div>
        </template>

        <!-- Albums empty -->
        <div v-else class="glass-panel border-border-subtle rounded-2xl px-4 py-8 sm:rounded-3xl">
          <AppEmptyState
            icon="pi pi-inbox"
            title="آلبومی با این فیلترها پیدا نشد"
            description="ترکیب فیلترها را تغییر دهید یا همه فیلترها را پاک کنید."
          >
            <template v-if="hasActiveFilters" #action>
              <button
                type="button"
                class="bg-accent hover:bg-accent-hover text-accent-text inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2 text-sm font-bold transition"
                @click="clearAllFilters"
              >
                <RotateCcw aria-hidden="true" class="h-4 w-4" />
                <span>پاک کردن فیلترها</span>
              </button>
            </template>
          </AppEmptyState>
        </div>
      </section>

      <!-- 4. Popular Artists -->
      <section aria-labelledby="browse-artists-heading">
        <div class="mb-4 flex flex-wrap items-end justify-between gap-2 sm:mb-5">
          <div>
            <p class="text-accent text-xs font-bold">پیشنهاد ویژه</p>
            <h2 id="browse-artists-heading" class="text-primary mt-1 text-xl font-black sm:text-2xl">
              هنرمندان محبوب
            </h2>
          </div>
          <span
            v-if="selectedGenre"
            class="bg-surface-2 border-border-subtle text-secondary rounded-full border px-3 py-1 text-xs font-medium"
          >
            ژانر: {{ activeGenreLabel }}
          </span>
        </div>

        <!-- Artists skeletons -->
        <div
          v-if="artistsLoading"
          class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
          aria-busy="true"
        >
          <div v-for="i in 6" :key="i" class="flex flex-col items-center space-y-2.5">
            <div class="bg-surface-2 border-border-subtle h-28 w-28 animate-pulse rounded-full border sm:h-32 sm:w-32" />
            <div class="bg-surface-2 h-4 w-20 animate-pulse rounded" />
            <div class="bg-surface-2 h-3 w-14 animate-pulse rounded" />
          </div>
        </div>

        <!-- Artists grid -->
        <div
          v-else-if="artists.length"
          class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
        >
          <RouterLink
            v-for="item in artists"
            :key="String(item.id)"
            :to="`/artist/${item.id}`"
            class="glass-panel border-border-subtle hover:border-accent/40 group flex flex-col items-center rounded-2xl p-4 text-center transition hover:-translate-y-0.5"
          >
            <div
              class="bg-surface-2 ring-border-subtle group-hover:ring-accent/50 relative h-24 w-24 overflow-hidden rounded-full ring-1 transition sm:h-28 sm:w-28"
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
            <p class="text-tertiary mt-0.5 text-xs tabular-nums">
              {{ formatArtistMeta(item) }}
            </p>
          </RouterLink>
        </div>

        <!-- Artists empty -->
        <div v-else class="glass-panel border-border-subtle rounded-2xl px-4 py-8 sm:rounded-3xl">
          <AppEmptyState
            icon="pi pi-users"
            title="هنرمندی پیدا نشد"
            description="برای فیلتر انتخاب‌شده هنرمندی در دسترس نیست."
          />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  BadgeCheck,
  Check,
  Compass,
  Disc3,
  Loader2,
  Play,
  RotateCcw,
  User,
  X,
} from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type {
  BrowseAlbum,
  BrowseAlbumSort,
  BrowseArtist,
  BrowseDecadeItem,
  BrowseGenre,
  BrowseYearItem,
} from '@/services/api/browse'

import { AppEmptyState } from '@/components/common'
import { useBrowseApi } from '@/services/api/browse'
import { translateGenreName } from '@/utils/genre'
import { onImgError } from '@/utils/helpers'
import { toPersianDigits } from '@/utils/persian'

const ALBUMS_PAGE_SIZE = 20
const ARTISTS_LIMIT = 12

const GENRE_COLORS = [
  'var(--accent)',
  '#8b5cf6',
  '#ec4899',
  '#f59e0b',
  '#06b6d4',
  '#ef4444',
  '#3b82f6',
  '#14b8a6',
]

const sortOptions: Array<{ label: string; value: BrowseAlbumSort }> = [
  { label: 'جدیدترین', value: 'newest' },
  { label: 'قدیمی‌ترین', value: 'oldest' },
  { label: 'محبوب‌ترین', value: 'popular' },
  { label: 'الفبایی', value: 'title' },
]

const route = useRoute()
const router = useRouter()
const browseApi = useBrowseApi()

const genres = ref<BrowseGenre[]>([])
const decades = ref<BrowseDecadeItem[]>([])
const years = ref<BrowseYearItem[]>([])
const albums = ref<BrowseAlbum[]>([])
const artists = ref<BrowseArtist[]>([])

const genresLoading = ref(false)
const yearsLoading = ref(false)
const albumsLoading = ref(false)
const albumsLoadingMore = ref(false)
const artistsLoading = ref(false)

const albumsOffset = ref(0)
const hasMoreAlbums = ref(false)

const selectedGenre = ref<string>(typeof route.query.genre === 'string' ? route.query.genre : '')
const selectedDecade = ref<null | number>(parseNumericQuery(route.query.decade))
const selectedYear = ref<null | number>(parseNumericQuery(route.query.year))
const selectedSort = ref<BrowseAlbumSort>(parseSortQuery(route.query.sort))

const hasActiveFilters = computed(
  () => Boolean(selectedGenre.value) || selectedDecade.value !== null || selectedYear.value !== null,
)

const activeGenreLabel = computed(() => {
  if (!selectedGenre.value) return ''
  const matched = genres.value.find((g) => g.slug === selectedGenre.value)
  return translateGenreName(selectedGenre.value, matched?.name ?? selectedGenre.value)
})

const visibleYears = computed<BrowseYearItem[]>(() => {
  if (selectedDecade.value !== null) {
    const decadeObj = decades.value.find((d) => d.decade === selectedDecade.value)
    if (decadeObj?.years?.length) {
      return [...decadeObj.years].sort((a, b) => b.year - a.year)
    }
    return years.value
      .filter((y) => Math.floor(y.year / 10) * 10 === selectedDecade.value)
      .sort((a, b) => b.year - a.year)
  }
  return [...years.value].sort((a, b) => b.year - a.year).slice(0, 24)
})

let albumsSeq = 0
let artistsSeq = 0

function parseNumericQuery(value: unknown): null | number {
  if (typeof value !== 'string' || !value.trim()) return null
  const num = Number(value)
  return Number.isInteger(num) && num > 0 ? num : null
}

function parseSortQuery(value: unknown): BrowseAlbumSort {
  if (value === 'newest' || value === 'oldest' || value === 'popular' || value === 'title') {
    return value
  }
  return 'newest'
}

function syncQueryParams() {
  const query: Record<string, string> = {}
  if (selectedGenre.value) query.genre = selectedGenre.value
  if (selectedDecade.value !== null) query.decade = String(selectedDecade.value)
  if (selectedYear.value !== null) query.year = String(selectedYear.value)
  if (selectedSort.value !== 'newest') query.sort = selectedSort.value
  void router.replace({ query })
}

function genreAccentColor(genre: BrowseGenre, index: number): string {
  return genre.color || GENRE_COLORS[index % GENRE_COLORS.length] || 'var(--accent)'
}

function genreCount(genre: BrowseGenre): number {
  return genre.album_count || genre.track_count || 0
}

function decadeCount(decade: BrowseDecadeItem): number {
  return decade.count || decade.album_count || decade.track_count || 0
}

function yearCount(year: BrowseYearItem): number {
  return year.count || year.album_count || year.track_count || 0
}

function formatAlbumMeta(item: BrowseAlbum): string {
  const parts: string[] = []
  const year = item.year ?? (item.release_date ? Number(item.release_date.slice(0, 4)) : null)
  if (year && Number.isFinite(year)) parts.push(toPersianDigits(year))
  if (item.track_count > 0) parts.push(`${toPersianDigits(item.track_count)} آهنگ`)
  return parts.join(' • ') || 'آلبوم'
}

function formatArtistMeta(item: BrowseArtist): string {
  if (item.monthly_listeners > 0) {
    return `${toPersianDigits(item.monthly_listeners)} شنونده ماهانه`
  }
  if (item.album_count > 0) {
    return `${toPersianDigits(item.album_count)} آلبوم`
  }
  if (item.track_count > 0) {
    return `${toPersianDigits(item.track_count)} آهنگ`
  }
  return 'هنرمند'
}

async function fetchGenres() {
  genresLoading.value = true
  try {
    const res = await browseApi.getGenres().catch(() => [] as BrowseGenre[])
    genres.value = Array.isArray(res) ? res : []
  } finally {
    genresLoading.value = false
  }
}

async function fetchYears() {
  yearsLoading.value = true
  try {
    const res = await browseApi.getYears().catch(() => ({ decades: [], years: [] }))
    decades.value = res.decades ?? []
    years.value = res.years ?? []
  } finally {
    yearsLoading.value = false
  }
}

async function fetchAlbums(append = false) {
  const seq = ++albumsSeq
  const nextOffset = append ? albumsOffset.value : 0

  if (append) {
    albumsLoadingMore.value = true
  } else {
    albumsLoading.value = true
  }

  try {
    const res = await browseApi
      .getAlbums({
        decade: selectedDecade.value ?? undefined,
        genre: selectedGenre.value || undefined,
        limit: ALBUMS_PAGE_SIZE,
        offset: nextOffset,
        sort: selectedSort.value,
        year: selectedYear.value ?? undefined,
      })
      .catch(() => ({
        has_more: false,
        items: [] as BrowseAlbum[],
        limit: ALBUMS_PAGE_SIZE,
        offset: nextOffset,
        total: 0,
      }))

    if (seq !== albumsSeq) return

    if (append) {
      albums.value = [...albums.value, ...res.items]
    } else {
      albums.value = res.items
    }
    albumsOffset.value = nextOffset + res.items.length
    hasMoreAlbums.value = res.has_more
  } finally {
    if (seq === albumsSeq) {
      albumsLoading.value = false
      albumsLoadingMore.value = false
    }
  }
}

async function fetchArtists() {
  const seq = ++artistsSeq
  artistsLoading.value = true
  try {
    const res = await browseApi
      .getArtists({
        genre: selectedGenre.value || undefined,
        limit: ARTISTS_LIMIT,
        sort: 'popular',
      })
      .catch(() => ({
        has_more: false,
        items: [] as BrowseArtist[],
        limit: ARTISTS_LIMIT,
        offset: 0,
        total: 0,
      }))

    if (seq !== artistsSeq) return
    artists.value = res.items
  } finally {
    if (seq === artistsSeq) {
      artistsLoading.value = false
    }
  }
}

function selectGenre(slug: string) {
  selectedGenre.value = selectedGenre.value === slug ? '' : slug
  syncQueryParams()
  void Promise.all([fetchAlbums(false), fetchArtists()])
}

function selectDecade(decade: number) {
  if (selectedDecade.value === decade) {
    selectedDecade.value = null
  } else {
    selectedDecade.value = decade
    if (selectedYear.value !== null && Math.floor(selectedYear.value / 10) * 10 !== decade) {
      selectedYear.value = null
    }
  }
  syncQueryParams()
  void fetchAlbums(false)
}

function selectYear(year: number) {
  selectedYear.value = selectedYear.value === year ? null : year
  syncQueryParams()
  void fetchAlbums(false)
}

function selectSort(sort: BrowseAlbumSort) {
  if (selectedSort.value === sort) return
  selectedSort.value = sort
  syncQueryParams()
  void fetchAlbums(false)
}

function clearTimeFilters() {
  selectedDecade.value = null
  selectedYear.value = null
  syncQueryParams()
  void fetchAlbums(false)
}

function clearAllFilters() {
  selectedGenre.value = ''
  selectedDecade.value = null
  selectedYear.value = null
  selectedSort.value = 'newest'
  syncQueryParams()
  void Promise.all([fetchAlbums(false), fetchArtists()])
}

function loadMoreAlbums() {
  if (albumsLoadingMore.value || !hasMoreAlbums.value) return
  void fetchAlbums(true)
}

onMounted(() => {
  void Promise.all([fetchGenres(), fetchYears(), fetchAlbums(false), fetchArtists()])
})
</script>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .browse-page :deep(*) {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
