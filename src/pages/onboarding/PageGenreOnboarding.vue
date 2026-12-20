<script setup lang="ts">
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  Disc3,
  LoaderCircle,
  MicVocal,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-vue-next'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { client } from '@/composables'
import { type Artist, useArtistsApi } from '@/services/api/catalog/artists'
import { type Genre, useGenresApi } from '@/services/api/catalog/genres'
import { translateGenreName } from '@/utils/genre'
import { toPersianDigits } from '@/utils/persian'

type OnboardingStep = 'artists' | 'genres'
type StepDirection = 'back' | 'forward'

const MIN_GENRE_SELECTION = 3
const SEARCH_THRESHOLD = 12
const MAX_STAGGER_INDEX = 16

const GENRE_SKELETON_WIDTHS = [
  'w-20',
  'w-28',
  'w-16',
  'w-24',
  'w-32',
  'w-20',
  'w-24',
  'w-16',
  'w-28',
  'w-22',
  'w-26',
] as const

const ARTIST_SKELETON_COUNT = 6

const MONOGRAM_PALETTES = [
  'monogram-violet',
  'monogram-rose',
  'monogram-indigo',
  'monogram-teal',
  'monogram-amber',
  'monogram-plum',
] as const

const router = useRouter()
const toast = useToast()
const genresApi = useGenresApi()
const artistsApi = useArtistsApi()

const step = ref<OnboardingStep>('genres')
const stepDirection = ref<StepDirection>('forward')

// Genres state
const genres = ref<Genre[]>([])
const selectedGenreIds = ref<string[]>([])
const genreSearchQuery = ref('')
const loadingGenres = ref(true)
const genreLoadError = ref('')

// Artists state
const artists = ref<Artist[]>([])
const selectedArtistIds = ref<string[]>([])
const artistSearchQuery = ref('')
const loadingArtists = ref(false)
const artistsLoaded = ref(false)
const artistLoadError = ref('')
const brokenArtistImages = ref<Record<string, boolean>>({})

// Shared action state
const saving = ref(false)
const skipping = ref(false)
const saveError = ref('')

const busy = computed(() => saving.value || skipping.value)
const isGenreStep = computed(() => step.value === 'genres')
const stepTransitionName = computed(() =>
  stepDirection.value === 'forward' ? 'step-forward' : 'step-back',
)

// Genre derived state
const selectedGenreCount = computed(() => selectedGenreIds.value.length)
const selectedGenreIdSet = computed(() => new Set(selectedGenreIds.value))
const isGenreReady = computed(() => selectedGenreCount.value >= MIN_GENRE_SELECTION)
const showGenreSearch = computed(() => genres.value.length > SEARCH_THRESHOLD)
const hasActiveGenreSearch = computed(() => genreSearchQuery.value.trim().length > 0)

// Artist derived state
const selectedArtistCount = computed(() => selectedArtistIds.value.length)
const selectedArtistIdSet = computed(() => new Set(selectedArtistIds.value))
const showArtistSearch = computed(() => artists.value.length > SEARCH_THRESHOLD)
const hasActiveArtistSearch = computed(() => artistSearchQuery.value.trim().length > 0)

// Can submit once user picked at least 1 artist OR at least 1 genre
const canFinish = computed(() => selectedArtistCount.value > 0 || selectedGenreCount.value > 0)

const energyLevel = computed(() => {
  if (isGenreStep.value) {
    if (selectedGenreCount.value >= MIN_GENRE_SELECTION) return 'ready'
    if (selectedGenreCount.value > 0) return 'warming'
    return 'idle'
  }
  if (selectedArtistCount.value > 0) return 'ready'
  if (selectedGenreCount.value > 0) return 'warming'
  return 'idle'
})

const progressValue = computed(() => {
  if (isGenreStep.value) {
    return Math.min(selectedGenreCount.value, MIN_GENRE_SELECTION)
  }
  return canFinish.value ? 1 : 0
})

const progressMax = computed(() => (isGenreStep.value ? MIN_GENRE_SELECTION : 1))

const progressLabel = computed(() => {
  if (isGenreStep.value) {
    const remaining = MIN_GENRE_SELECTION - selectedGenreCount.value
    if (remaining === MIN_GENRE_SELECTION) return '۳ سبک انتخاب کن'
    if (remaining > 0) return `${toPersianDigits(remaining)} تا دیگه`
    return 'آماده رفتن به مرحله بعد!'
  }

  if (selectedArtistCount.value > 0) return 'انتخاب فوق‌العاده‌ای!'
  if (selectedGenreCount.value > 0) return 'اختیاری — می‌تونی همین‌جا شروع کنی'
  return 'حداقل ۱ هنرمند انتخاب کن'
})

const progressCountLabel = computed(() => {
  if (isGenreStep.value) {
    if (isGenreReady.value) {
      return `${toPersianDigits(selectedGenreCount.value)} انتخاب شد`
    }
    return `${toPersianDigits(selectedGenreCount.value)} از ${toPersianDigits(MIN_GENRE_SELECTION)}`
  }

  if (selectedArtistCount.value > 0) {
    return `${toPersianDigits(selectedArtistCount.value)} هنرمند انتخاب شد`
  }
  if (selectedGenreCount.value > 0) {
    return '۰ هنرمند'
  }
  return '۰ از ۱'
})

const filteredGenres = computed(() => {
  const needle = normalizeForSearch(genreSearchQuery.value)
  if (!needle) return genres.value

  return genres.value.filter(
    (genre) =>
      normalizeForSearch(getGenreLabel(genre)).includes(needle) ||
      normalizeForSearch(genre.name).includes(needle) ||
      normalizeForSearch(genre.slug).includes(needle),
  )
})

const filteredArtists = computed(() => {
  const needle = normalizeForSearch(artistSearchQuery.value)
  if (!needle) return artists.value

  return artists.value.filter((artist) => {
    const matchesName = normalizeForSearch(artist.name).includes(needle)
    const matchesSlug = artist.slug ? normalizeForSearch(artist.slug).includes(needle) : false
    return matchesName || matchesSlug
  })
})

function clearArtistSearch() {
  artistSearchQuery.value = ''
}

function clearGenreSearch() {
  genreSearchQuery.value = ''
}

async function fetchArtists() {
  loadingArtists.value = true
  artistLoadError.value = ''

  try {
    const data = await artistsApi.getArtists()
    artists.value = Array.isArray(data) ? data : []
    artistsLoaded.value = true
  } catch {
    artistLoadError.value = 'بارگیری هنرمندان با مشکل مواجه شد. دوباره امتحان کن.'
  } finally {
    loadingArtists.value = false
  }
}

async function fetchGenres() {
  loadingGenres.value = true
  genreLoadError.value = ''

  try {
    const data = await genresApi.getGenres()
    genres.value = Array.isArray(data) ? data : []
  } catch {
    genreLoadError.value = 'بارگیری سبک‌ها با مشکل مواجه شد. دوباره امتحان کن.'
  } finally {
    loadingGenres.value = false
  }
}

async function finishOnboarding() {
  if (!canFinish.value || busy.value) return

  saving.value = true
  saveError.value = ''

  try {
    await client.post('/onboarding/genres', {
      artist_ids: selectedArtistIds.value,
      genre_ids: selectedGenreIds.value,
    })

    // Non-blocking follow sync so selected artists appear in the user's library/social graph
    if (selectedArtistIds.value.length > 0) {
      void Promise.allSettled(
        selectedArtistIds.value.map((id) => client.post(`/artists/${id}/follow`)),
      )
    }

    toast.add({
      detail:
        selectedArtistIds.value.length > 0
          ? 'سلیقه موسیقایی و هنرمندهای محبوبت ثبت شد.'
          : 'سلیقه موسیقایی تو ثبت شد.',
      life: 3000,
      severity: 'success',
      summary: 'ذخیره شد',
    })
    await router.replace({ name: 'app.home' })
  } catch {
    saveError.value = 'ذخیره‌سازی با مشکل مواجه شد. دوباره تلاش کن.'
  } finally {
    saving.value = false
  }
}

function getArtistId(artist: Artist): string {
  return String(artist.id)
}

function getArtistMonogram(name: string): string {
  const cleaned = name.trim()
  if (!cleaned) return '♪'

  const words = cleaned.split(/\s+/).filter(Boolean)
  const firstWord = words[0] ?? ''

  // Use a single poised letter for Persian/Arabic scripts; up to two initials for Latin names
  if (/[\u0600-\u06FF]/.test(firstWord)) {
    return Array.from(firstWord)[0] ?? '♪'
  }

  if (words.length >= 2) {
    const firstChar = Array.from(firstWord)[0] ?? ''
    const secondChar = Array.from(words[1] ?? '')[0] ?? ''
    return `${firstChar}${secondChar}`.toUpperCase()
  }

  return (Array.from(firstWord)[0] ?? '♪').toUpperCase()
}

function getArtistMonogramClass(artist: Artist): string {
  const seed = `${getArtistId(artist)}-${artist.name}`
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return MONOGRAM_PALETTES[hash % MONOGRAM_PALETTES.length] ?? MONOGRAM_PALETTES[0]
}

function getArtistStaggerStyle(index: number): Record<string, string> {
  const stepIndex = hasActiveArtistSearch.value ? 0 : Math.min(index, MAX_STAGGER_INDEX)
  return { '--stagger-index': String(stepIndex) }
}

function getGenreId(genre: Genre): string {
  return String(genre.id)
}

function getGenreLabel(genre: Genre): string {
  return translateGenreName(genre.slug, genre.name)
}

function getGenreStaggerStyle(index: number): Record<string, string> {
  const stepIndex = hasActiveGenreSearch.value ? 0 : Math.min(index, MAX_STAGGER_INDEX)
  return { '--stagger-index': String(stepIndex) }
}

function goToStep(target: OnboardingStep) {
  if (busy.value || step.value === target) return

  stepDirection.value = target === 'artists' ? 'forward' : 'back'
  step.value = target
  saveError.value = ''

  if (target === 'artists' && !artistsLoaded.value && !loadingArtists.value) {
    void fetchArtists()
  }
}

function hasUsableArtistImage(artist: Artist): boolean {
  const url = artist.image_url?.trim()
  return Boolean(url && !brokenArtistImages.value[getArtistId(artist)])
}

function isArtistSelected(id: string): boolean {
  return selectedArtistIdSet.value.has(id)
}

function isGenreSelected(id: string): boolean {
  return selectedGenreIdSet.value.has(id)
}

function markArtistImageBroken(id: string) {
  brokenArtistImages.value[id] = true
}

function normalizeForSearch(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
}

async function skip() {
  if (busy.value) return

  skipping.value = true
  saveError.value = ''

  try {
    await router.replace({ name: 'app.home' })
  } finally {
    skipping.value = false
  }
}

function toggleArtist(id: string) {
  if (busy.value) return

  const index = selectedArtistIds.value.indexOf(id)
  if (index >= 0) {
    selectedArtistIds.value.splice(index, 1)
  } else {
    selectedArtistIds.value.push(id)
  }

  if (saveError.value) saveError.value = ''
}

function toggleGenre(id: string) {
  if (busy.value) return

  const index = selectedGenreIds.value.indexOf(id)
  if (index >= 0) {
    selectedGenreIds.value.splice(index, 1)
  } else {
    selectedGenreIds.value.push(id)
  }

  if (saveError.value) saveError.value = ''
}

onMounted(fetchGenres)
</script>

<template>
  <main
    dir="rtl"
    class="onboarding-page relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-8 sm:py-10"
    :class="`is-${energyLevel}`"
  >
    <!-- Ambient atmospheric backdrop -->
    <div class="onboarding-ambient" aria-hidden="true" />
    <div class="onboarding-ambient-secondary" aria-hidden="true" />

    <div class="relative z-10 w-full max-w-xl">
      <!-- Brand + reactive soundwave emblem -->
      <header class="mb-6 text-center sm:mb-7">
        <div class="relative mx-auto mb-3.5 grid h-12 w-12 place-items-center">
          <span class="onboarding-ring" aria-hidden="true" />
          <div class="onboarding-brand-mark" aria-hidden="true">
            <span class="eq-bar eq-bar-1" />
            <span class="eq-bar eq-bar-2" />
            <span class="eq-bar eq-bar-3" />
            <span class="eq-bar eq-bar-4" />
            <span class="eq-bar eq-bar-5" />
          </div>
        </div>

        <p class="onboarding-wordmark text-sm font-bold tracking-[0.24em]">MUSE</p>
      </header>

      <!-- Main frosted card -->
      <section class="onboarding-card relative overflow-hidden rounded-3xl p-5 sm:p-8">
        <span class="onboarding-top-sheen" aria-hidden="true" />

        <!-- 2-step indicator -->
        <nav aria-label="مراحل شخصی‌سازی" class="mb-5 flex items-center justify-center gap-2.5 sm:gap-3">
          <button
            type="button"
            class="step-pill inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-200 disabled:cursor-not-allowed"
            :class="{
              'is-active': isGenreStep,
              'is-complete': !isGenreStep && selectedGenreCount > 0,
            }"
            :aria-current="isGenreStep ? 'step' : undefined"
            :disabled="busy"
            @click="goToStep('genres')"
          >
            <span class="step-pill-dot grid h-4 w-4 place-items-center rounded-full text-[10px] font-bold">
              <Check v-if="!isGenreStep && selectedGenreCount > 0" aria-hidden="true" class="h-2.5 w-2.5" :stroke-width="3.2" />
              <span v-else>{{ toPersianDigits(1) }}</span>
            </span>
            <span>سبک‌ها</span>
          </button>

          <span
            aria-hidden="true"
            class="step-connector h-px w-8 rounded-full transition-colors duration-300 sm:w-12"
            :class="{ 'is-filled': !isGenreStep }"
          />

          <button
            type="button"
            class="step-pill inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-200 disabled:cursor-not-allowed"
            :class="{
              'is-active': !isGenreStep,
              'is-complete': selectedArtistCount > 0 && isGenreStep,
            }"
            :aria-current="!isGenreStep ? 'step' : undefined"
            :disabled="busy"
            @click="goToStep('artists')"
          >
            <span class="step-pill-dot grid h-4 w-4 place-items-center rounded-full text-[10px] font-bold">
              <Check v-if="selectedArtistIds.length > 0" aria-hidden="true" class="h-2.5 w-2.5" :stroke-width="3.2" />
              <span v-else>{{ toPersianDigits(2) }}</span>
            </span>
            <span>هنرمندان</span>
          </button>
        </nav>

        <!-- Dynamic harmonic progress rail -->
        <div class="mb-6 space-y-2.5 sm:mb-7">
          <div
            class="flex items-center gap-2"
            role="progressbar"
            :aria-valuenow="progressValue"
            :aria-valuemin="0"
            :aria-valuemax="progressMax"
            :aria-valuetext="progressLabel"
          >
            <template v-if="isGenreStep">
              <div
                v-for="index in MIN_GENRE_SELECTION"
                :key="`genre-seg-${index}`"
                class="progress-segment h-1 flex-1 rounded-full"
                :class="index <= selectedGenreCount ? 'is-filled' : 'is-empty'"
              />
            </template>
            <template v-else>
              <div
                class="progress-segment h-1 flex-1 rounded-full"
                :class="canFinish ? 'is-filled' : 'is-empty'"
              />
            </template>
          </div>

          <div class="flex items-center justify-between gap-2 text-xs">
            <span
              class="onboarding-status-text font-medium"
              :class="{ 'is-ready': isGenreStep ? isGenreReady : selectedArtistCount > 0 }"
              aria-live="polite"
            >
              <Transition name="status-swap" mode="out-in">
                <span :key="`${step}-${progressLabel}`" class="inline-block">
                  {{ progressLabel }}
                </span>
              </Transition>
            </span>

            <span class="onboarding-muted shrink-0 tabular-nums">
              {{ progressCountLabel }}
            </span>
          </div>
        </div>

        <!-- Step views with RTL directional transitions -->
        <Transition :name="stepTransitionName" mode="out-in">
          <!-- ==================== STEP 1: GENRES ==================== -->
          <div v-if="isGenreStep" key="step-genres">
            <!-- Title -->
            <div class="mb-6 text-center sm:mb-7">
              <h1 class="text-xl font-bold tracking-tight sm:text-2xl">
                سبک‌های محبوبت
              </h1>
              <p class="onboarding-muted mt-2 text-xs leading-6 sm:text-sm">
                چند سبک انتخاب کن تا دنیای موسیقیت رو بچینیم
              </p>
            </div>

            <!-- Optional quick filter -->
            <div v-if="!loadingGenres && !genreLoadError && showGenreSearch" class="mb-5">
              <label for="genre-search" class="sr-only">جستجوی سبک موسیقی</label>
              <div class="relative flex items-center">
                <Search
                  aria-hidden="true"
                  class="onboarding-muted pointer-events-none absolute start-3.5 h-4 w-4"
                />
                <input
                  id="genre-search"
                  v-model="genreSearchQuery"
                  type="search"
                  autocomplete="off"
                  placeholder="جستجوی سبک..."
                  class="onboarding-search w-full rounded-xl py-2.5 ps-10 pe-10 text-sm transition-all duration-200 outline-none"
                />
                <button
                  v-if="hasActiveGenreSearch"
                  type="button"
                  aria-label="پاک کردن جستجو"
                  class="onboarding-clear-btn absolute end-2.5 grid h-6 w-6 cursor-pointer place-items-center rounded-lg transition-colors"
                  @click="clearGenreSearch"
                >
                  <X aria-hidden="true" class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <!-- Genre content states -->
            <Transition name="stage-fade" mode="out-in">
              <!-- Loading skeleton -->
              <div
                v-if="loadingGenres"
                key="genres-loading"
                class="mb-7 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3"
                aria-busy="true"
                aria-label="در حال بارگیری سبک‌ها"
              >
                <div
                  v-for="(widthClass, index) in GENRE_SKELETON_WIDTHS"
                  :key="index"
                  class="onboarding-skeleton h-10 rounded-full"
                  :class="widthClass"
                  :style="{ '--stagger-index': String(index) }"
                />
              </div>

              <!-- Load error state -->
              <div
                v-else-if="genreLoadError"
                key="genres-error"
                role="alert"
                class="mb-7 flex flex-col items-center gap-4 py-6 text-center"
              >
                <div class="onboarding-state-icon">
                  <Disc3 aria-hidden="true" class="h-6 w-6" />
                </div>
                <p class="onboarding-muted max-w-xs text-xs leading-6 sm:text-sm">
                  {{ genreLoadError }}
                </p>
                <button
                  type="button"
                  class="onboarding-retry-btn inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-all duration-200"
                  @click="fetchGenres"
                >
                  <RefreshCw aria-hidden="true" class="h-3.5 w-3.5" />
                  <span>تلاش دوباره</span>
                </button>
              </div>

              <!-- Empty catalog state -->
              <div
                v-else-if="genres.length === 0"
                key="genres-empty"
                class="mb-7 flex flex-col items-center gap-4 py-6 text-center"
              >
                <div class="onboarding-state-icon">
                  <Disc3 aria-hidden="true" class="h-6 w-6" />
                </div>
                <p class="onboarding-muted max-w-xs text-xs leading-6 sm:text-sm">
                  در حال حاضر سبکی برای نمایش وجود ندارد.
                </p>
                <button
                  type="button"
                  class="onboarding-retry-btn inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-all duration-200"
                  @click="fetchGenres"
                >
                  <RefreshCw aria-hidden="true" class="h-3.5 w-3.5" />
                  <span>تلاش دوباره</span>
                </button>
              </div>

              <!-- Empty search results -->
              <div
                v-else-if="filteredGenres.length === 0"
                key="genres-no-match"
                class="mb-7 flex flex-col items-center gap-3 py-6 text-center"
              >
                <p class="onboarding-muted text-sm">
                  سبکی با «{{ genreSearchQuery.trim() }}» پیدا نشد.
                </p>
                <button
                  type="button"
                  class="onboarding-retry-btn cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all duration-200"
                  @click="clearGenreSearch"
                >
                  نمایش همه سبک‌ها
                </button>
              </div>

              <!-- Interactive genre pills -->
              <div
                v-else
                key="genres-grid"
                class="mb-7"
                :class="{ 'onboarding-scroll-area max-h-72 overflow-y-auto px-1 py-1': showGenreSearch }"
                role="group"
                aria-label="انتخاب سبک‌های موسیقی"
              >
                <ul class="m-0 flex list-none flex-wrap items-center justify-center gap-2 p-0 sm:gap-2.5">
                  <li
                    v-for="(genre, index) in filteredGenres"
                    :key="getGenreId(genre)"
                    class="chip-slot"
                    :class="{ 'no-stagger': hasActiveGenreSearch }"
                    :style="getGenreStaggerStyle(index)"
                  >
                    <button
                      type="button"
                      class="genre-chip inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-medium select-none sm:px-4 sm:py-2.5 sm:text-sm"
                      :class="{ 'is-selected': isGenreSelected(getGenreId(genre)) }"
                      :aria-pressed="isGenreSelected(getGenreId(genre))"
                      :disabled="busy"
                      @click="toggleGenre(getGenreId(genre))"
                    >
                      <span class="chip-indicator" aria-hidden="true">
                        <Check
                          v-if="isGenreSelected(getGenreId(genre))"
                          class="h-2.5 w-2.5"
                          :stroke-width="3.2"
                        />
                        <span v-else class="chip-dot" />
                      </span>
                      <span>{{ getGenreLabel(genre) }}</span>
                    </button>
                  </li>
                </ul>
              </div>
            </Transition>
          </div>

          <!-- ==================== STEP 2: ARTISTS ==================== -->
          <div v-else key="step-artists">
            <!-- Title -->
            <div class="mb-6 text-center sm:mb-7">
              <h1 class="text-xl font-bold tracking-tight sm:text-2xl">
                هنرمندانی که دوست داری
              </h1>
              <p class="onboarding-muted mt-2 text-xs leading-6 sm:text-sm">
                هنرمندهای محبوبت رو انتخاب کن تا دنبالشون کنی و پیشنهاد دقیق‌تر بگیری
              </p>
            </div>

            <!-- Quick search filter (when > 12 artists) -->
            <div v-if="!loadingArtists && !artistLoadError && showArtistSearch" class="mb-5">
              <label for="artist-search" class="sr-only">جستجوی هنرمند</label>
              <div class="relative flex items-center">
                <Search
                  aria-hidden="true"
                  class="onboarding-muted pointer-events-none absolute start-3.5 h-4 w-4"
                />
                <input
                  id="artist-search"
                  v-model="artistSearchQuery"
                  type="search"
                  autocomplete="off"
                  placeholder="جستجوی هنرمند..."
                  class="onboarding-search w-full rounded-xl py-2.5 ps-10 pe-10 text-sm transition-all duration-200 outline-none"
                />
                <button
                  v-if="hasActiveArtistSearch"
                  type="button"
                  aria-label="پاک کردن جستجو"
                  class="onboarding-clear-btn absolute end-2.5 grid h-6 w-6 cursor-pointer place-items-center rounded-lg transition-colors"
                  @click="clearArtistSearch"
                >
                  <X aria-hidden="true" class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <!-- Artist content states -->
            <Transition name="stage-fade" mode="out-in">
              <!-- Loading skeleton -->
              <div
                v-if="loadingArtists"
                key="artists-loading"
                class="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5"
                aria-busy="true"
                aria-label="در حال بارگیری هنرمندان"
              >
                <div
                  v-for="index in ARTIST_SKELETON_COUNT"
                  :key="index"
                  class="artist-skeleton-card flex flex-col items-center gap-3 rounded-2xl p-3.5"
                >
                  <div
                    class="onboarding-skeleton h-[72px] w-[72px] rounded-full sm:h-20 sm:w-20"
                    :style="{ '--stagger-index': String(index) }"
                  />
                  <div
                    class="onboarding-skeleton h-3.5 w-20 rounded-full"
                    :style="{ '--stagger-index': String(index + 1) }"
                  />
                </div>
              </div>

              <!-- Load error state -->
              <div
                v-else-if="artistLoadError"
                key="artists-error"
                role="alert"
                class="mb-7 flex flex-col items-center gap-4 py-6 text-center"
              >
                <div class="onboarding-state-icon">
                  <MicVocal aria-hidden="true" class="h-6 w-6" />
                </div>
                <p class="onboarding-muted max-w-xs text-xs leading-6 sm:text-sm">
                  {{ artistLoadError }}
                </p>
                <button
                  type="button"
                  class="onboarding-retry-btn inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-all duration-200"
                  @click="fetchArtists"
                >
                  <RefreshCw aria-hidden="true" class="h-3.5 w-3.5" />
                  <span>تلاش دوباره</span>
                </button>
              </div>

              <!-- Empty catalog state -->
              <div
                v-else-if="artists.length === 0"
                key="artists-empty"
                class="mb-7 flex flex-col items-center gap-4 py-6 text-center"
              >
                <div class="onboarding-state-icon">
                  <MicVocal aria-hidden="true" class="h-6 w-6" />
                </div>
                <p class="onboarding-muted max-w-xs text-xs leading-6 sm:text-sm">
                  در حال حاضر هنرمندی برای نمایش وجود ندارد.
                </p>
                <button
                  type="button"
                  class="onboarding-retry-btn inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-all duration-200"
                  @click="fetchArtists"
                >
                  <RefreshCw aria-hidden="true" class="h-3.5 w-3.5" />
                  <span>تلاش دوباره</span>
                </button>
              </div>

              <!-- Empty search results -->
              <div
                v-else-if="filteredArtists.length === 0"
                key="artists-no-match"
                class="mb-7 flex flex-col items-center gap-3 py-6 text-center"
              >
                <p class="onboarding-muted text-sm">
                  هنرمندی با «{{ artistSearchQuery.trim() }}» پیدا نشد.
                </p>
                <button
                  type="button"
                  class="onboarding-retry-btn cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all duration-200"
                  @click="clearArtistSearch"
                >
                  نمایش همه هنرمندان
                </button>
              </div>

              <!-- Tactile artist card grid -->
              <div
                v-else
                key="artists-grid"
                class="mb-7"
                :class="{ 'onboarding-scroll-area max-h-80 overflow-y-auto px-1 py-1': artists.length > 6 }"
                role="group"
                aria-label="انتخاب هنرمندان محبوب"
              >
                <ul class="m-0 grid list-none grid-cols-2 gap-2.5 p-0 sm:grid-cols-3 sm:gap-3">
                  <li
                    v-for="(artist, index) in filteredArtists"
                    :key="getArtistId(artist)"
                    class="chip-slot"
                    :class="{ 'no-stagger': hasActiveArtistSearch }"
                    :style="getArtistStaggerStyle(index)"
                  >
                    <button
                      type="button"
                      class="artist-card group flex h-full w-full cursor-pointer flex-col items-center gap-2.5 rounded-2xl px-2.5 py-3.5 text-center select-none sm:px-3 sm:py-4"
                      :class="{ 'is-selected': isArtistSelected(getArtistId(artist)) }"
                      :aria-pressed="isArtistSelected(getArtistId(artist))"
                      :disabled="busy"
                      @click="toggleArtist(getArtistId(artist))"
                    >
                      <!-- Circular avatar with selection ring + follow check badge -->
                      <div class="relative h-[72px] w-[72px] shrink-0 sm:h-20 sm:w-20">
                        <div class="artist-avatar-frame h-full w-full overflow-hidden rounded-full">
                          <img
                            v-if="hasUsableArtistImage(artist)"
                            :src="artist.image_url!"
                            :alt="artist.name"
                            loading="lazy"
                            decoding="async"
                            class="artist-avatar-img h-full w-full object-cover"
                            @error="markArtistImageBroken(getArtistId(artist))"
                          />
                          <div
                            v-else
                            aria-hidden="true"
                            class="artist-monogram grid h-full w-full place-items-center text-xl font-bold sm:text-2xl"
                            :class="getArtistMonogramClass(artist)"
                          >
                            {{ getArtistMonogram(artist.name) }}
                          </div>
                        </div>

                        <Transition name="badge-pop">
                          <span
                            v-if="isArtistSelected(getArtistId(artist))"
                            aria-hidden="true"
                            class="artist-follow-badge absolute end-0 bottom-0 grid h-6 w-6 place-items-center rounded-full"
                          >
                            <Check class="h-3.5 w-3.5" :stroke-width="3.2" />
                          </span>
                        </Transition>
                      </div>

                      <!-- Artist name + verified badge -->
                      <div class="flex min-h-8 w-full items-center justify-center gap-1 px-0.5">
                        <span class="artist-name line-clamp-2 text-xs leading-5 font-semibold sm:text-[13px]">
                          {{ artist.name }}
                        </span>
                        <BadgeCheck
                          v-if="artist.is_verified"
                          aria-hidden="true"
                          class="artist-verified-badge h-3.5 w-3.5 shrink-0"
                        />
                        <span v-if="artist.is_verified" class="sr-only">تأییدشده</span>
                      </div>
                    </button>
                  </li>
                </ul>
              </div>
            </Transition>
          </div>
        </Transition>

        <!-- Save error -->
        <Transition name="status-swap">
          <p
            v-if="saveError"
            role="alert"
            class="onboarding-error mb-4 text-center text-xs leading-5"
          >
            {{ saveError }}
          </p>
        </Transition>

        <!-- Actions footer -->
        <div class="onboarding-actions flex flex-col items-center gap-3 border-t pt-5">
          <!-- Step 1 actions -->
          <template v-if="isGenreStep">
            <button
              type="button"
              class="onboarding-cta inline-flex w-full max-w-xs cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45"
              :class="{ 'is-ready': isGenreReady && !busy }"
              :disabled="!isGenreReady || busy"
              @click="goToStep('artists')"
            >
              <span>انتخاب هنرمندان</span>
              <ArrowLeft aria-hidden="true" class="cta-arrow-forward h-4 w-4" />
            </button>

            <div class="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              <button
                type="button"
                class="onboarding-skip min-h-9 cursor-pointer rounded-lg px-2.5 text-xs transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-45"
                :disabled="busy"
                @click="goToStep('artists')"
              >
                رد شدن به انتخاب هنرمندان
              </button>
              <span aria-hidden="true" class="onboarding-muted text-[10px] opacity-50">•</span>
              <button
                type="button"
                class="onboarding-skip min-h-9 cursor-pointer rounded-lg px-2.5 text-xs transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-45"
                :disabled="busy"
                @click="skip"
              >
                {{ skipping ? 'در حال ورود...' : 'بعداً انجام می‌دم' }}
              </button>
            </div>
          </template>

          <!-- Step 2 actions -->
          <template v-else>
            <button
              type="button"
              class="onboarding-cta inline-flex w-full max-w-xs cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45"
              :class="{ 'is-ready': canFinish && !saving }"
              :disabled="!canFinish || busy"
              @click="finishOnboarding"
            >
              <LoaderCircle v-if="saving" aria-hidden="true" class="cta-spinner h-4 w-4" />
              <Sparkles v-else aria-hidden="true" class="h-4 w-4" />
              <span>{{ saving ? 'در حال ذخیره...' : 'شروع تجربه' }}</span>
            </button>

            <div class="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              <button
                type="button"
                class="onboarding-skip inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-45"
                :disabled="busy"
                @click="goToStep('genres')"
              >
                <ArrowRight aria-hidden="true" class="cta-arrow-back h-3.5 w-3.5" />
                <span>بازگشت به سبک‌ها</span>
              </button>
              <span aria-hidden="true" class="onboarding-muted text-[10px] opacity-50">•</span>
              <button
                type="button"
                class="onboarding-skip min-h-9 cursor-pointer rounded-lg px-2.5 text-xs transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-45"
                :disabled="busy"
                @click="skip"
              >
                {{ skipping ? 'در حال ورود...' : 'بعداً انجام می‌دم' }}
              </button>
            </div>
          </template>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.onboarding-page {
  background: var(--c-background, var(--p-surface-950));
  color: var(--c-on-surface, var(--p-surface-0));
}

/* Ambient backdrop */
.onboarding-ambient,
.onboarding-ambient-secondary {
  position: absolute;
  inset: -20%;
  pointer-events: none;
  transition: opacity 700ms ease, transform 900ms cubic-bezier(0.22, 1, 0.36, 1);
}

.onboarding-ambient {
  background: radial-gradient(
    circle at 50% 30%,
    color-mix(in srgb, var(--c-primary, #8b5cf6) 15%, transparent),
    transparent 56%
  );
  animation: onboarding-breathe 9s ease-in-out infinite;
}

.onboarding-ambient-secondary {
  opacity: 0;
  background: radial-gradient(
    ellipse 55% 42% at 50% 62%,
    color-mix(in srgb, var(--c-primary, #8b5cf6) 13%, transparent),
    transparent 65%
  );
}

.onboarding-page.is-warming .onboarding-ambient-secondary {
  opacity: 0.45;
}

.onboarding-page.is-ready .onboarding-ambient-secondary {
  opacity: 1;
  transform: scale(1.06);
}

/* Brand equalizer emblem */
.onboarding-ring {
  position: absolute;
  inset: -8px;
  border-radius: 22px;
  border: 1px solid color-mix(in srgb, var(--c-primary, #8b5cf6) 16%, transparent);
  opacity: 0.45;
  transition: opacity 400ms ease, border-color 400ms ease, transform 600ms cubic-bezier(0.22, 1, 0.36, 1);
}

.onboarding-page.is-ready .onboarding-ring {
  border-color: color-mix(in srgb, var(--c-primary, #8b5cf6) 42%, transparent);
  opacity: 1;
  animation: onboarding-ring-pulse 2.6s ease-in-out infinite;
}

.onboarding-brand-mark {
  display: flex;
  width: 48px;
  height: 48px;
  align-items: center;
  justify-content: center;
  gap: 3px;
  border-radius: var(--r-lg, 16px);
  background: var(--c-primary-container, var(--p-primary-100));
  color: var(--c-primary, var(--p-primary-500));
  animation: onboarding-float 5s ease-in-out infinite;
}

.onboarding-wordmark {
  color: color-mix(in srgb, var(--c-on-surface, var(--p-surface-0)) 85%, transparent);
}

.eq-bar {
  display: block;
  width: 3px;
  height: 20px;
  border-radius: 9999px;
  background: currentColor;
  transform-origin: center;
  animation: eq-wave 1.5s ease-in-out infinite;
}

.eq-bar-1 {
  transform: scaleY(0.42);
  animation-delay: -0.6s;
}

.eq-bar-2 {
  transform: scaleY(0.78);
  animation-delay: -0.25s;
}

.eq-bar-3 {
  transform: scaleY(1);
  animation-delay: 0s;
}

.eq-bar-4 {
  transform: scaleY(0.68);
  animation-delay: -0.4s;
}

.eq-bar-5 {
  transform: scaleY(0.48);
  animation-delay: -0.85s;
}

.onboarding-page.is-warming .eq-bar {
  animation-duration: 1.15s;
}

.onboarding-page.is-ready .eq-bar {
  animation-duration: 0.9s;
}

/* Frosted card */
.onboarding-card {
  background: color-mix(in srgb, var(--c-surface, var(--p-surface-900)) 92%, transparent);
  backdrop-filter: blur(16px);
  border: 1px solid var(--c-border, var(--p-surface-800));
  box-shadow: var(--shadow-card, 0 24px 64px rgb(0 0 0 / 28%));
}

.onboarding-top-sheen {
  position: absolute;
  inset-block-start: 0;
  inset-inline: 15%;
  height: 1px;
  pointer-events: none;
  background: linear-gradient(
    90deg,
    transparent,
    color-mix(in srgb, var(--c-primary, #8b5cf6) 45%, transparent),
    transparent
  );
  opacity: 0.5;
  transition: opacity 400ms ease, inset-inline 500ms cubic-bezier(0.22, 1, 0.36, 1);
}

.onboarding-page.is-ready .onboarding-top-sheen {
  inset-inline: 6%;
  opacity: 1;
}

/* 2-step indicator */
.step-pill {
  border: 1px solid var(--c-border, var(--p-surface-700));
  background: color-mix(in srgb, var(--c-surface-container, var(--p-surface-800)) 55%, transparent);
  color: var(--c-text-muted, var(--p-surface-400));
}

.step-pill:not(:disabled):hover {
  border-color: color-mix(in srgb, var(--c-primary, #8b5cf6) 38%, var(--c-border, var(--p-surface-700)));
  color: var(--c-on-surface, var(--p-surface-0));
}

.step-pill:focus-visible {
  outline: none;
  box-shadow:
    0 0 0 2px var(--c-surface, var(--p-surface-900)),
    0 0 0 4px var(--c-primary, var(--p-primary-500));
}

.step-pill.is-active {
  border-color: color-mix(in srgb, var(--c-primary, #8b5cf6) 55%, transparent);
  background: color-mix(in srgb, var(--c-primary, #8b5cf6) 14%, var(--c-surface-container, var(--p-surface-800)));
  color: var(--c-on-surface, var(--p-surface-0));
}

.step-pill.is-complete {
  border-color: color-mix(in srgb, var(--c-primary, #8b5cf6) 35%, transparent);
  color: color-mix(in srgb, var(--c-on-surface, var(--p-surface-0)) 85%, transparent);
}

.step-pill-dot {
  background: color-mix(in srgb, var(--c-on-surface, var(--p-surface-0)) 10%, transparent);
  color: var(--c-text-muted, var(--p-surface-400));
  transition: background-color 220ms ease, color 220ms ease;
}

.step-pill.is-active .step-pill-dot,
.step-pill.is-complete .step-pill-dot {
  background: var(--c-primary, var(--p-primary-500));
  color: var(--c-on-primary, #fff);
}

.step-connector {
  background: var(--c-border, var(--p-surface-700));
}

.step-connector.is-filled {
  background: color-mix(in srgb, var(--c-primary, #8b5cf6) 70%, transparent);
}

/* Progress rail */
.progress-segment {
  transition: background-color 320ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 360ms ease;
}

.progress-segment.is-empty {
  background: var(--c-border, var(--p-surface-700));
}

.progress-segment.is-filled {
  background: var(--c-primary, var(--p-primary-500));
  box-shadow: 0 0 12px color-mix(in srgb, var(--c-primary, #8b5cf6) 45%, transparent);
}

.onboarding-status-text {
  color: color-mix(in srgb, var(--c-on-surface, var(--p-surface-0)) 80%, transparent);
  transition: color 240ms ease;
}

.onboarding-status-text.is-ready {
  color: var(--c-primary, var(--p-primary-500));
}

.onboarding-muted {
  color: var(--c-text-muted, var(--p-surface-400));
}

/* Search input */
.onboarding-search {
  background: var(--c-surface-container, var(--p-surface-800));
  color: var(--c-on-surface, var(--p-surface-0));
  border: 1px solid var(--c-border, var(--p-surface-700));
}

.onboarding-search::placeholder {
  color: var(--c-text-muted, var(--p-surface-400));
}

.onboarding-search:focus {
  border-color: var(--c-primary, var(--p-primary-500));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--c-primary, #8b5cf6) 22%, transparent);
}

.onboarding-search::-webkit-search-cancel-button {
  display: none;
}

.onboarding-clear-btn {
  color: var(--c-text-muted, var(--p-surface-400));
}

.onboarding-clear-btn:hover {
  background: color-mix(in srgb, var(--c-on-surface, var(--p-surface-0)) 8%, transparent);
  color: var(--c-on-surface, var(--p-surface-0));
}

.onboarding-clear-btn:focus-visible {
  outline: 2px solid var(--c-primary, var(--p-primary-500));
  outline-offset: 1px;
}

/* Loading skeletons */
.onboarding-skeleton {
  background: linear-gradient(
    105deg,
    color-mix(in srgb, var(--c-surface-container, var(--p-surface-800)) 82%, transparent) 30%,
    color-mix(in srgb, var(--c-on-surface, var(--p-surface-0)) 9%, var(--c-surface-container, var(--p-surface-800))) 50%,
    color-mix(in srgb, var(--c-surface-container, var(--p-surface-800)) 82%, transparent) 70%
  );
  background-size: 220% 100%;
  border: 1px solid var(--c-border, var(--p-surface-800));
  animation: skeleton-shimmer 1.6s ease-in-out infinite;
  animation-delay: calc(var(--stagger-index, 0) * 70ms);
}

.artist-skeleton-card {
  background: color-mix(in srgb, var(--c-surface-container, var(--p-surface-800)) 36%, transparent);
  border: 1px solid var(--c-border, var(--p-surface-800));
}

/* Error / Empty icon */
.onboarding-state-icon {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border-radius: 9999px;
  background: var(--c-surface-container, var(--p-surface-800));
  border: 1px solid var(--c-border, var(--p-surface-700));
  color: var(--c-text-muted, var(--p-surface-400));
}

.onboarding-retry-btn {
  background: var(--c-surface-container, var(--p-surface-800));
  border: 1px solid var(--c-border, var(--p-surface-700));
  color: var(--c-on-surface, var(--p-surface-0));
}

.onboarding-retry-btn:hover {
  border-color: color-mix(in srgb, var(--c-primary, #8b5cf6) 50%, transparent);
  background: color-mix(in srgb, var(--c-primary, #8b5cf6) 10%, var(--c-surface-container, var(--p-surface-800)));
}

.onboarding-retry-btn:focus-visible {
  outline: none;
  box-shadow:
    0 0 0 2px var(--c-surface, var(--p-surface-900)),
    0 0 0 4px var(--c-primary, var(--p-primary-500));
}

/* Scroll container for large catalogs */
.onboarding-scroll-area {
  scrollbar-color: color-mix(in srgb, var(--c-text-muted, var(--p-surface-400)) 35%, transparent) transparent;
  scrollbar-width: thin;
}

/* Staggered entrance slot */
.chip-slot {
  animation: chip-in 400ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: calc(var(--stagger-index, 0) * 32ms);
}

.chip-slot.no-stagger {
  animation-duration: 200ms;
  animation-delay: 0ms;
}

/* Genre pills */
.genre-chip {
  position: relative;
  background: color-mix(in srgb, var(--c-surface-container, var(--p-surface-800)) 72%, transparent);
  border: 1px solid var(--c-border, var(--p-surface-700));
  color: color-mix(in srgb, var(--c-on-surface, var(--p-surface-0)) 82%, transparent);
  transition:
    transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1),
    background-color 220ms ease,
    border-color 220ms ease,
    color 220ms ease,
    box-shadow 260ms ease;
}

.genre-chip:focus-visible {
  outline: none;
  box-shadow:
    0 0 0 2px var(--c-surface, var(--p-surface-900)),
    0 0 0 4px var(--c-primary, var(--p-primary-500));
}

.genre-chip:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.genre-chip:not(:disabled):hover {
  transform: translateY(-1.5px);
  border-color: color-mix(in srgb, var(--c-primary, #8b5cf6) 42%, var(--c-border, var(--p-surface-700)));
  background: color-mix(in srgb, var(--c-primary, #8b5cf6) 7%, var(--c-surface-container, var(--p-surface-800)));
  color: var(--c-on-surface, var(--p-surface-0));
}

.genre-chip:not(:disabled):active {
  transform: scale(0.94);
  transition-duration: 90ms;
}

.genre-chip.is-selected {
  border-color: color-mix(in srgb, var(--c-primary, #8b5cf6) 72%, transparent);
  background: color-mix(in srgb, var(--c-primary, #8b5cf6) 16%, var(--c-surface-container, var(--p-surface-800)));
  color: var(--c-on-surface, var(--p-surface-0));
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--c-primary, #8b5cf6) 24%, transparent),
    0 8px 24px -8px color-mix(in srgb, var(--c-primary, #8b5cf6) 42%, transparent);
  animation: chip-pop 340ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.genre-chip.is-selected:not(:disabled):hover {
  border-color: color-mix(in srgb, var(--c-primary, #8b5cf6) 90%, transparent);
  background: color-mix(in srgb, var(--c-primary, #8b5cf6) 22%, var(--c-surface-container, var(--p-surface-800)));
}

.chip-indicator {
  display: inline-grid;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 9999px;
  color: var(--c-on-primary, #fff);
  transition: background-color 220ms ease, transform 280ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.genre-chip.is-selected .chip-indicator {
  background: var(--c-primary, var(--p-primary-500));
  transform: scale(1);
}

.chip-dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background: color-mix(in srgb, var(--c-text-muted, var(--p-surface-400)) 55%, transparent);
  transition: background-color 220ms ease, transform 220ms ease;
}

.genre-chip:not(:disabled):hover .chip-dot {
  background: color-mix(in srgb, var(--c-primary, #8b5cf6) 65%, transparent);
  transform: scale(1.2);
}

/* Artist cards */
.artist-card {
  position: relative;
  background: color-mix(in srgb, var(--c-surface-container, var(--p-surface-800)) 56%, transparent);
  border: 1px solid var(--c-border, var(--p-surface-700));
  color: color-mix(in srgb, var(--c-on-surface, var(--p-surface-0)) 88%, transparent);
  transition:
    transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1),
    background-color 220ms ease,
    border-color 220ms ease,
    box-shadow 260ms ease;
}

.artist-card:focus-visible {
  outline: none;
  box-shadow:
    0 0 0 2px var(--c-surface, var(--p-surface-900)),
    0 0 0 4px var(--c-primary, var(--p-primary-500));
}

.artist-card:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.artist-card:not(:disabled):hover {
  transform: translateY(-2px);
  border-color: color-mix(in srgb, var(--c-primary, #8b5cf6) 44%, var(--c-border, var(--p-surface-700)));
  background: color-mix(in srgb, var(--c-primary, #8b5cf6) 7%, var(--c-surface-container, var(--p-surface-800)));
}

.artist-card:not(:disabled):active {
  transform: scale(0.96);
  transition-duration: 90ms;
}

.artist-card.is-selected {
  border-color: color-mix(in srgb, var(--c-primary, #8b5cf6) 74%, transparent);
  background: color-mix(in srgb, var(--c-primary, #8b5cf6) 13%, var(--c-surface-container, var(--p-surface-800)));
  color: var(--c-on-surface, var(--p-surface-0));
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--c-primary, #8b5cf6) 24%, transparent),
    0 12px 28px -12px color-mix(in srgb, var(--c-primary, #8b5cf6) 44%, transparent);
  animation: chip-pop 320ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.artist-avatar-frame {
  background: var(--c-surface-container, var(--p-surface-800));
  box-shadow: 0 0 0 1px var(--c-border, var(--p-surface-700));
  transition: box-shadow 240ms ease;
}

.artist-card:not(:disabled):hover .artist-avatar-frame {
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--c-primary, #8b5cf6) 40%, transparent);
}

.artist-card.is-selected .artist-avatar-frame {
  box-shadow:
    0 0 0 2px var(--c-surface, var(--p-surface-900)),
    0 0 0 4px var(--c-primary, var(--p-primary-500));
}

.artist-avatar-img {
  transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
}

.artist-card:not(:disabled):hover .artist-avatar-img {
  transform: scale(1.05);
}

.artist-monogram {
  color: color-mix(in srgb, var(--c-on-surface, var(--p-surface-0)) 92%, transparent);
  letter-spacing: 0.02em;
}

.monogram-violet {
  background: radial-gradient(
    circle at 30% 25%,
    color-mix(in srgb, var(--c-primary, #8b5cf6) 42%, transparent),
    color-mix(in srgb, var(--c-surface-container, var(--p-surface-800)) 92%, #2e1065)
  );
}

.monogram-rose {
  background: radial-gradient(
    circle at 30% 25%,
    color-mix(in srgb, #e11d48 34%, transparent),
    color-mix(in srgb, var(--c-surface-container, var(--p-surface-800)) 92%, #4c0519)
  );
}

.monogram-indigo {
  background: radial-gradient(
    circle at 30% 25%,
    color-mix(in srgb, #6366f1 38%, transparent),
    color-mix(in srgb, var(--c-surface-container, var(--p-surface-800)) 92%, #1e1b4b)
  );
}

.monogram-teal {
  background: radial-gradient(
    circle at 30% 25%,
    color-mix(in srgb, #14b8a6 32%, transparent),
    color-mix(in srgb, var(--c-surface-container, var(--p-surface-800)) 92%, #042f2e)
  );
}

.monogram-amber {
  background: radial-gradient(
    circle at 30% 25%,
    color-mix(in srgb, #d97706 34%, transparent),
    color-mix(in srgb, var(--c-surface-container, var(--p-surface-800)) 92%, #451a03)
  );
}

.monogram-plum {
  background: radial-gradient(
    circle at 30% 25%,
    color-mix(in srgb, #a855f7 36%, transparent),
    color-mix(in srgb, var(--c-surface-container, var(--p-surface-800)) 92%, #3b0764)
  );
}

.artist-follow-badge {
  background: var(--c-primary, var(--p-primary-500));
  color: var(--c-on-primary, #fff);
  box-shadow:
    0 0 0 2px var(--c-surface, var(--p-surface-900)),
    0 4px 12px color-mix(in srgb, var(--c-primary, #8b5cf6) 45%, transparent);
}

.artist-verified-badge {
  color: var(--c-primary, var(--p-primary-500));
}

.artist-name {
  overflow-wrap: anywhere;
}

/* Error message */
.onboarding-error {
  color: var(--danger, #f87171);
}

/* Actions footer */
.onboarding-actions {
  border-color: var(--c-border, var(--p-surface-800));
}

.onboarding-cta {
  background: var(--c-primary, var(--p-primary-500));
  color: var(--c-on-primary, #fff);
  transition:
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
    filter 200ms ease,
    opacity 220ms ease,
    box-shadow 300ms ease;
}

.onboarding-cta:focus-visible {
  outline: none;
  box-shadow:
    0 0 0 2px var(--c-surface, var(--p-surface-900)),
    0 0 0 4px var(--c-primary, var(--p-primary-500));
}

.onboarding-cta.is-ready {
  box-shadow: 0 10px 28px -10px color-mix(in srgb, var(--c-primary, #8b5cf6) 55%, transparent);
}

.onboarding-cta:not(:disabled):hover {
  filter: brightness(1.08);
  transform: translateY(-1px);
}

.onboarding-cta:not(:disabled):active {
  transform: scale(0.985);
}

.cta-arrow-forward,
.cta-arrow-back {
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.onboarding-cta:not(:disabled):hover .cta-arrow-forward {
  transform: translateX(-3px);
}

.onboarding-skip:not(:disabled):hover .cta-arrow-back {
  transform: translateX(3px);
}

.cta-spinner {
  animation: cta-spin 800ms linear infinite;
}

.onboarding-skip {
  color: var(--c-text-muted, var(--p-surface-400));
}

.onboarding-skip:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--c-primary, var(--p-primary-500));
}

.onboarding-skip:not(:disabled):hover {
  color: var(--c-on-surface, var(--p-surface-0));
  background: color-mix(in srgb, var(--c-on-surface, var(--p-surface-0)) 5%, transparent);
}

/* Transitions */
.stage-fade-enter-active,
.stage-fade-leave-active {
  transition:
    opacity 220ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.stage-fade-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.stage-fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

/* RTL step transitions: forward moves left, back moves right */
.step-forward-enter-active,
.step-forward-leave-active,
.step-back-enter-active,
.step-back-leave-active {
  transition:
    opacity 250ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 250ms cubic-bezier(0.22, 1, 0.36, 1);
}

.step-forward-enter-from {
  opacity: 0;
  transform: translateX(-16px);
}

.step-forward-leave-to {
  opacity: 0;
  transform: translateX(14px);
}

.step-back-enter-from {
  opacity: 0;
  transform: translateX(16px);
}

.step-back-leave-to {
  opacity: 0;
  transform: translateX(-14px);
}

.status-swap-enter-active,
.status-swap-leave-active {
  transition: opacity 160ms ease, transform 160ms ease;
}

.status-swap-enter-from {
  opacity: 0;
  transform: translateY(4px);
}

.status-swap-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.badge-pop-enter-active {
  transition: opacity 180ms ease, transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.badge-pop-leave-active {
  transition: opacity 140ms ease, transform 140ms ease;
}

.badge-pop-enter-from,
.badge-pop-leave-to {
  opacity: 0;
  transform: scale(0.5);
}

/* Keyframes */
@keyframes onboarding-breathe {
  0%,
  100% {
    opacity: 0.72;
    transform: scale(1);
  }

  50% {
    opacity: 1;
    transform: scale(1.06);
  }
}

@keyframes onboarding-float {
  0%,
  100% {
    transform: translateY(0);
  }

  50% {
    transform: translateY(-3px);
  }
}

@keyframes onboarding-ring-pulse {
  0%,
  100% {
    opacity: 0.45;
    transform: scale(1);
  }

  50% {
    opacity: 0.9;
    transform: scale(1.08);
  }
}

@keyframes eq-wave {
  0%,
  100% {
    transform: scaleY(0.32);
  }

  50% {
    transform: scaleY(1);
  }
}

@keyframes chip-in {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.95);
  }

  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes chip-pop {
  0% {
    transform: scale(0.95);
  }

  55% {
    transform: scale(1.045);
  }

  100% {
    transform: scale(1);
  }
}

@keyframes skeleton-shimmer {
  0% {
    background-position: 180% 0;
  }

  100% {
    background-position: -40% 0;
  }
}

@keyframes cta-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .onboarding-ambient,
  .onboarding-ambient-secondary,
  .onboarding-ring,
  .onboarding-brand-mark,
  .eq-bar,
  .onboarding-skeleton,
  .chip-slot,
  .genre-chip.is-selected,
  .artist-card.is-selected,
  .cta-spinner {
    animation: none;
  }

  .onboarding-ambient,
  .onboarding-ambient-secondary,
  .onboarding-ring,
  .onboarding-top-sheen,
  .step-pill,
  .step-pill-dot,
  .step-connector,
  .progress-segment,
  .onboarding-status-text,
  .onboarding-search,
  .onboarding-clear-btn,
  .onboarding-retry-btn,
  .genre-chip,
  .chip-indicator,
  .chip-dot,
  .artist-card,
  .artist-avatar-frame,
  .artist-avatar-img,
  .onboarding-cta,
  .cta-arrow-forward,
  .cta-arrow-back,
  .onboarding-skip,
  .stage-fade-enter-active,
  .stage-fade-leave-active,
  .step-forward-enter-active,
  .step-forward-leave-active,
  .step-back-enter-active,
  .step-back-leave-active,
  .status-swap-enter-active,
  .status-swap-leave-active,
  .badge-pop-enter-active,
  .badge-pop-leave-active {
    transition: none;
  }

  .genre-chip:not(:disabled):hover,
  .genre-chip:not(:disabled):active,
  .genre-chip:not(:disabled):hover .chip-dot,
  .artist-card:not(:disabled):hover,
  .artist-card:not(:disabled):active,
  .artist-card:not(:disabled):hover .artist-avatar-img,
  .onboarding-cta:not(:disabled):hover,
  .onboarding-cta:not(:disabled):active,
  .onboarding-cta:not(:disabled):hover .cta-arrow-forward,
  .onboarding-skip:not(:disabled):hover .cta-arrow-back,
  .onboarding-page.is-ready .onboarding-ambient-secondary {
    transform: none;
  }
}
</style>
