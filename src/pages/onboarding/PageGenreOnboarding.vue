<script setup lang="ts">
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  Compass,
  Disc3,
  Globe,
  LoaderCircle,
  MicVocal,
  Music2,
  Pencil,
  RefreshCw,
  Search,
  Sparkles,
  Wand2,
  X,
} from 'lucide-vue-next'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { type Artist, useArtistsApi } from '@/services/api/catalog/artists'
import { type Genre, useGenresApi } from '@/services/api/catalog/genres'
import {
  DEFAULT_DISCOVERY_PREFERENCES,
  type DiscoveryStyle,
  type LanguagePreference,
  ONBOARDING_STEP_KEYS,
  type OnboardingStepKey,
  useOnboardingApi,
} from '@/services/api/onboarding'
import { translateGenreName } from '@/utils/genre'
import { toPersianDigits } from '@/utils/persian'

type StepDirection = 'back' | 'forward'

const STEP_META: Array<{ key: OnboardingStepKey; label: string }> = [
  { key: 'welcome', label: 'خوش‌آمد' },
  { key: 'artists', label: 'هنرمندان' },
  { key: 'genres', label: 'سبک‌ها' },
  { key: 'preferences', label: 'تنظیمات کشف' },
  { key: 'review', label: 'بازبینی' },
]

const DISCOVERY_STYLE_OPTIONS: Array<{
  description: string
  key: DiscoveryStyle
  label: string
}> = [
  {
    description: 'نزدیک به سلیقه و شنیده‌های همیشگی تو',
    key: 'familiar',
    label: 'آشنا',
  },
  {
    description: 'ترکیب متعادلی از محبوب‌ها و کشف‌های تازه',
    key: 'balanced',
    label: 'متعادل',
  },
  {
    description: 'جسورانه‌تر؛ صداهای نو و هنرمندان کمترشنیده‌شده',
    key: 'experimental',
    label: 'تجربی',
  },
]

const LANGUAGE_OPTIONS: Array<{ key: LanguagePreference; label: string }> = [
  { key: 'fa', label: 'فارسی' },
  { key: 'en', label: 'انگلیسی' },
]

const GENRE_SEARCH_THRESHOLD = 8
const MAX_STAGGER_INDEX = 14
const GENRE_SKELETON_WIDTHS = ['w-20', 'w-28', 'w-16', 'w-24', 'w-32', 'w-20', 'w-24', 'w-16', 'w-28']
const ARTIST_SKELETON_COUNT = 6

const MONOGRAM_CLASSES = [
  'monogram-accent',
  'monogram-rose',
  'monogram-indigo',
  'monogram-teal',
  'monogram-amber',
  'monogram-violet',
] as const

const route = useRoute()
const router = useRouter()
const toast = useToast()
const artistsApi = useArtistsApi()
const genresApi = useGenresApi()
const onboardingApi = useOnboardingApi()

const step = ref<OnboardingStepKey>('welcome')
const stepDirection = ref<StepDirection>('forward')
const hydrated = ref(false)
const isEditingCompleted = ref(false)

// Artists state
const artists = ref<Artist[]>([])
const selectedArtistIds = ref<string[]>([])
const artistSearchQuery = ref('')
const loadingArtists = ref(false)
const artistLoadError = ref('')
const brokenArtistImages = ref<Record<string, boolean>>({})

// Genres state
const genres = ref<Genre[]>([])
const selectedGenreIds = ref<string[]>([])
const genreSearchQuery = ref('')
const loadingGenres = ref(false)
const genreLoadError = ref('')

// Discovery preferences state
const preferences = reactive<{
  discovery_style: DiscoveryStyle
  explicit_content: boolean
  languages: LanguagePreference[]
  new_releases: boolean
}>({
  discovery_style: DEFAULT_DISCOVERY_PREFERENCES.discovery_style,
  explicit_content: DEFAULT_DISCOVERY_PREFERENCES.explicit_content,
  languages: [...DEFAULT_DISCOVERY_PREFERENCES.languages],
  new_releases: DEFAULT_DISCOVERY_PREFERENCES.new_releases,
})

// Action states
const saving = ref(false)
const skipping = ref(false)
const saveError = ref('')

const busy = computed(() => saving.value || skipping.value)
const currentStepIndex = computed(() => ONBOARDING_STEP_KEYS.indexOf(step.value))
const stepTransitionName = computed(() =>
  stepDirection.value === 'forward' ? 'step-forward' : 'step-back',
)

const selectedArtistIdSet = computed(() => new Set(selectedArtistIds.value))
const selectedGenreIdSet = computed(() => new Set(selectedGenreIds.value))

const hasActiveArtistSearch = computed(() => artistSearchQuery.value.trim().length > 0)
const hasActiveGenreSearch = computed(() => genreSearchQuery.value.trim().length > 0)
const showGenreSearch = computed(() => genres.value.length > GENRE_SEARCH_THRESHOLD)

const filteredArtists = computed(() => {
  const needle = normalizeForSearch(artistSearchQuery.value)
  if (!needle) return artists.value
  return artists.value.filter((artist) => {
    const matchesName = normalizeForSearch(artist.name).includes(needle)
    const matchesSlug = artist.slug ? normalizeForSearch(artist.slug).includes(needle) : false
    return matchesName || matchesSlug
  })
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

const selectedArtists = computed(() => {
  const byId = new Map(artists.value.map((a) => [String(a.id), a]))
  return selectedArtistIds.value
    .map((id) => byId.get(id))
    .filter((item): item is Artist => Boolean(item))
})

const selectedGenres = computed(() => {
  const byId = new Map(genres.value.map((g) => [String(g.id), g]))
  return selectedGenreIds.value
    .map((id) => byId.get(id))
    .filter((item): item is Genre => Boolean(item))
})

const discoveryStyleLabel = computed(
  () => DISCOVERY_STYLE_OPTIONS.find((opt) => opt.key === preferences.discovery_style)?.label ?? 'متعادل',
)

const energyLevel = computed(() => {
  if (step.value === 'review') return 'ready'
  if (selectedArtistIds.value.length > 0 || selectedGenreIds.value.length > 0) return 'warming'
  return 'idle'
})

function clearArtistSearch() {
  artistSearchQuery.value = ''
}

function clearGenreSearch() {
  genreSearchQuery.value = ''
}

async function completeOnboarding() {
  if (busy.value) return
  saving.value = true
  saveError.value = ''

  try {
    await onboardingApi.complete({
      artist_ids: selectedArtistIds.value,
      genre_ids: selectedGenreIds.value,
      preferences: {
        discovery_style: preferences.discovery_style,
        explicit_content: preferences.explicit_content,
        languages: [...preferences.languages],
        new_releases: preferences.new_releases,
      },
    })

    toast.add({
      detail: 'پروفایل سلیقه موسیقی تو آماده است.',
      life: 3000,
      severity: 'success',
      summary: 'خوش آمدی به MUSE',
    })

    await router.replace('/')
  } catch {
    saveError.value = 'ذخیره‌سازی پروفایل سلیقه با مشکل مواجه شد. دوباره تلاش کن.'
  } finally {
    saving.value = false
  }
}

async function fetchArtists() {
  loadingArtists.value = true
  artistLoadError.value = ''
  try {
    const data = await artistsApi.getArtists()
    artists.value = Array.isArray(data) ? data : []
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

function getArtistId(artist: Artist): string {
  return String(artist.id)
}

function getArtistMonogram(name: string): string {
  const cleaned = name.trim()
  if (!cleaned) return '♪'
  const words = cleaned.split(/\s+/).filter(Boolean)
  const firstWord = words[0] ?? ''
  if (/[\u0600-\u06FF]/.test(firstWord)) {
    return Array.from(firstWord)[0] ?? '♪'
  }
  if (words.length >= 2) {
    return `${Array.from(firstWord)[0] ?? ''}${Array.from(words[1] ?? '')[0] ?? ''}`.toUpperCase()
  }
  return (Array.from(firstWord)[0] ?? '♪').toUpperCase()
}

function getArtistMonogramClass(artist: Artist): string {
  const seed = `${getArtistId(artist)}-${artist.name}`
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return MONOGRAM_CLASSES[hash % MONOGRAM_CLASSES.length] ?? MONOGRAM_CLASSES[0]
}

function getGenreId(genre: Genre): string {
  return String(genre.id)
}

function getGenreLabel(genre: Genre): string {
  return translateGenreName(genre.slug, genre.name)
}

function getLanguageLabel(lang: LanguagePreference): string {
  return LANGUAGE_OPTIONS.find((opt) => opt.key === lang)?.label ?? lang
}

function getStaggerStyle(index: number, activeSearch: boolean): Record<string, string> {
  return { '--stagger-index': String(activeSearch ? 0 : Math.min(index, MAX_STAGGER_INDEX)) }
}

function goToStep(target: OnboardingStepKey, persist = true) {
  if (busy.value) return
  const fromIdx = ONBOARDING_STEP_KEYS.indexOf(step.value)
  const toIdx = ONBOARDING_STEP_KEYS.indexOf(target)
  if (fromIdx === toIdx) return

  stepDirection.value = toIdx > fromIdx ? 'forward' : 'back'
  step.value = target
  saveError.value = ''

  if (persist && hydrated.value) {
    void persistProgress(target)
  }
}

function hasUsableArtistImage(artist: Artist): boolean {
  const url = artist.image_url?.trim()
  return Boolean(url && !brokenArtistImages.value[getArtistId(artist)])
}

async function hydrateOnboarding() {
  const queryStepRaw = Array.isArray(route.query.step) ? route.query.step[0] : route.query.step
  const queryStep = ONBOARDING_STEP_KEYS.includes(queryStepRaw as OnboardingStepKey)
    ? (queryStepRaw as OnboardingStepKey)
    : null

  try {
    const statusData = await onboardingApi.getStatus()
    if (statusData && (statusData.status === 'in_progress' || statusData.status === 'completed')) {
      isEditingCompleted.value = statusData.status === 'completed'
      if (Array.isArray(statusData.artist_ids)) {
        selectedArtistIds.value = [...new Set(statusData.artist_ids.map(String))]
      }
      if (Array.isArray(statusData.genre_ids)) {
        selectedGenreIds.value = [...new Set(statusData.genre_ids.map(String))]
      }
      if (statusData.preferences) {
        preferences.discovery_style = statusData.preferences.discovery_style
        preferences.explicit_content = statusData.preferences.explicit_content
        preferences.new_releases = statusData.preferences.new_releases
        preferences.languages =
          statusData.preferences.languages.length > 0
            ? [...statusData.preferences.languages]
            : [...DEFAULT_DISCOVERY_PREFERENCES.languages]
      }

      if (queryStep) {
        step.value = queryStep
      } else if (statusData.status === 'in_progress' && statusData.current_step) {
        step.value = statusData.current_step
      } else if (statusData.status === 'completed') {
        step.value = 'review'
      }
    } else if (queryStep) {
      step.value = queryStep
    }
  } catch {
    // Fail open: keep default welcome step if status check is unavailable.
    if (queryStep) {
      step.value = queryStep
    }
  } finally {
    hydrated.value = true
  }
}

function isArtistSelected(id: string): boolean {
  return selectedArtistIdSet.value.has(id)
}

function isGenreSelected(id: string): boolean {
  return selectedGenreIdSet.value.has(id)
}

function isLanguageSelected(lang: LanguagePreference): boolean {
  return preferences.languages.includes(lang)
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

async function persistProgress(targetStep: OnboardingStepKey) {
  try {
    await onboardingApi.saveProgress({
      artist_ids: selectedArtistIds.value,
      current_step: targetStep,
      genre_ids: selectedGenreIds.value,
      preferences: {
        discovery_style: preferences.discovery_style,
        explicit_content: preferences.explicit_content,
        languages: [...preferences.languages],
        new_releases: preferences.new_releases,
      },
    })
  } catch {
    // Non-blocking progress save
  }
}

function setDiscoveryStyle(style: DiscoveryStyle) {
  if (busy.value) return
  preferences.discovery_style = style
}

async function skipOnboarding() {
  if (busy.value) return
  skipping.value = true
  saveError.value = ''

  try {
    await onboardingApi.skip()
  } catch {
    // Fail open on skip so user is never trapped on onboarding.
  } finally {
    skipping.value = false
    await router.replace('/')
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
  saveError.value = ''
}

function toggleGenre(id: string) {
  if (busy.value) return
  const index = selectedGenreIds.value.indexOf(id)
  if (index >= 0) {
    selectedGenreIds.value.splice(index, 1)
  } else {
    selectedGenreIds.value.push(id)
  }
  saveError.value = ''
}

function toggleLanguage(lang: LanguagePreference) {
  if (busy.value) return
  const index = preferences.languages.indexOf(lang)
  if (index >= 0) {
    if (preferences.languages.length === 1) return
    preferences.languages.splice(index, 1)
  } else {
    preferences.languages.push(lang)
  }
}

onMounted(() => {
  void Promise.all([hydrateOnboarding(), fetchArtists(), fetchGenres()])
})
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

    <div class="relative z-10 w-full max-w-2xl">
      <!-- Brand Header -->
      <header class="mb-5 flex flex-col items-center text-center sm:mb-6">
        <div class="relative mb-2.5 grid h-11 w-11 place-items-center">
          <span class="onboarding-ring" aria-hidden="true" />
          <div class="onboarding-brand-mark" aria-hidden="true">
            <span class="eq-bar eq-bar-1" />
            <span class="eq-bar eq-bar-2" />
            <span class="eq-bar eq-bar-3" />
            <span class="eq-bar eq-bar-4" />
          </div>
        </div>
        <p class="onboarding-wordmark text-xs font-extrabold tracking-[0.26em]">MUSE</p>
      </header>

      <!-- Main Card -->
      <section class="onboarding-card relative overflow-hidden rounded-3xl p-5 sm:p-8">
        <span class="onboarding-top-sheen" aria-hidden="true" />

        <!-- 5-Step Progress Indicator -->
        <nav aria-label="مراحل شناخت سلیقه" class="mb-6 sm:mb-7">
          <!-- Mobile compact rail -->
          <div class="mb-2 flex items-center justify-between text-xs sm:hidden">
            <span class="onboarding-step-caption font-semibold">
              {{ STEP_META[currentStepIndex]?.label }}
            </span>
            <span class="onboarding-muted tabular-nums">
              مرحله {{ toPersianDigits(currentStepIndex + 1) }} از {{ toPersianDigits(STEP_META.length) }}
            </span>
          </div>

          <div
            class="flex items-center gap-1.5 sm:gap-2"
            role="progressbar"
            aria-label="پیشرفت راه‌اندازی"
            :aria-valuenow="currentStepIndex + 1"
            :aria-valuemin="1"
            :aria-valuemax="STEP_META.length"
            :aria-valuetext="`${STEP_META[currentStepIndex]?.label} — مرحله ${toPersianDigits(currentStepIndex + 1)} از ${toPersianDigits(STEP_META.length)}`"
          >
            <button
              v-for="(item, idx) in STEP_META"
              :key="item.key"
              type="button"
              :disabled="busy"
              :aria-current="step === item.key ? 'step' : undefined"
              class="step-pill flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-all sm:px-2 sm:py-1.5"
              :class="{
                'is-active': step === item.key,
                'is-complete': idx < currentStepIndex,
              }"
              @click="goToStep(item.key)"
            >
              <span
                class="step-rail-bar h-1 w-full rounded-full transition-colors duration-300"
                :class="idx <= currentStepIndex ? 'is-filled' : 'is-empty'"
              />
              <span class="hidden items-center gap-1 truncate sm:inline-flex">
                <Check
                  v-if="idx < currentStepIndex"
                  aria-hidden="true"
                  class="h-3 w-3 shrink-0"
                  :stroke-width="3"
                />
                <span class="truncate">{{ item.label }}</span>
              </span>
            </button>
          </div>
        </nav>

        <!-- Step Views -->
        <Transition :name="stepTransitionName" mode="out-in">
          <!-- ==================== STEP 1: WELCOME ==================== -->
          <div v-if="step === 'welcome'" key="step-welcome" class="py-3 text-center sm:py-5">
            <div class="welcome-art mx-auto mb-6 grid h-28 w-28 place-items-center sm:h-32 sm:w-32" aria-hidden="true">
              <span class="welcome-orbit welcome-orbit-1" />
              <span class="welcome-orbit welcome-orbit-2" />
              <div class="welcome-core grid h-16 w-16 place-items-center rounded-2xl sm:h-20 sm:w-20">
                <Music2 class="h-8 w-8 sm:h-9 sm:w-9" />
              </div>
            </div>

            <h1 class="onboarding-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
              خوش آمدی به MUSE
            </h1>
            <p class="onboarding-muted mx-auto mt-3 max-w-md text-sm leading-7">
              با چند انتخاب کوتاه، پلی‌لیست‌ها و پیشنهادهای اختصاصی تو رو می‌سازیم. همه‌چیز اختیاری است
              و هر زمان بخواهی می‌تونی از تنظیمات تغییرش بدی.
            </p>

            <div class="mt-7 grid grid-cols-1 gap-2.5 text-start sm:grid-cols-3 sm:gap-3">
              <div class="welcome-feature rounded-2xl p-3.5">
                <MicVocal aria-hidden="true" class="welcome-feature-icon mb-2 h-4 w-4" />
                <p class="onboarding-heading text-xs font-bold">هنرمندان محبوب</p>
                <p class="onboarding-muted mt-0.5 text-[11px] leading-5">الگوی شنیداری تو</p>
              </div>
              <div class="welcome-feature rounded-2xl p-3.5">
                <Disc3 aria-hidden="true" class="welcome-feature-icon mb-2 h-4 w-4" />
                <p class="onboarding-heading text-xs font-bold">سبک‌های موسیقی</p>
                <p class="onboarding-muted mt-0.5 text-[11px] leading-5">حال‌وهوای پیشنهادی</p>
              </div>
              <div class="welcome-feature rounded-2xl p-3.5">
                <Compass aria-hidden="true" class="welcome-feature-icon mb-2 h-4 w-4" />
                <p class="onboarding-heading text-xs font-bold">میزان کشف</p>
                <p class="onboarding-muted mt-0.5 text-[11px] leading-5">آشنا یا ماجراجویانه</p>
              </div>
            </div>

            <div class="mt-8 flex flex-col items-center gap-3">
              <button
                type="button"
                :disabled="busy"
                class="onboarding-cta inline-flex min-h-12 w-full max-w-xs cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                @click="goToStep('artists')"
              >
                <Sparkles aria-hidden="true" class="h-4 w-4" />
                <span>شروع شناخت سلیقه</span>
                <ArrowLeft aria-hidden="true" class="cta-arrow-forward h-4 w-4" />
              </button>

              <button
                type="button"
                :disabled="busy"
                class="onboarding-skip min-h-10 cursor-pointer rounded-lg px-4 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-45"
                @click="skipOnboarding"
              >
                {{ skipping ? 'در حال ورود...' : 'رد کردن فعلی' }}
              </button>
            </div>
          </div>

          <!-- ==================== STEP 2: ARTISTS ==================== -->
          <div v-else-if="step === 'artists'" key="step-artists">
            <div class="mb-5 text-center sm:mb-6">
              <h1 class="onboarding-heading text-xl font-bold tracking-tight sm:text-2xl">
                هنرمندانی که دوست داری
              </h1>
              <p class="onboarding-note mx-auto mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium">
                <Sparkles aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
                <span>انتخاب برای شناخت سلیقه (جدا از دنبال‌کردن در پروفایل)</span>
              </p>
            </div>

            <!-- Search bar -->
            <div v-if="!loadingArtists && !artistLoadError && artists.length > 0" class="mb-4">
              <label for="onboarding-artist-search" class="sr-only">جستجوی هنرمند</label>
              <div class="relative flex items-center">
                <Search
                  aria-hidden="true"
                  class="onboarding-muted pointer-events-none absolute inset-s-3.5 h-4 w-4"
                />
                <input
                  id="onboarding-artist-search"
                  v-model="artistSearchQuery"
                  type="search"
                  autocomplete="off"
                  placeholder="جستجوی نام هنرمند..."
                  class="onboarding-search min-h-11 w-full rounded-xl py-2.5 ps-10 pe-10 text-sm outline-none"
                />
                <button
                  v-if="hasActiveArtistSearch"
                  type="button"
                  aria-label="پاک کردن جستجوی هنرمند"
                  class="onboarding-clear-btn absolute inset-e-2.5 grid h-7 w-7 cursor-pointer place-items-center rounded-lg"
                  @click="clearArtistSearch"
                >
                  <X aria-hidden="true" class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <!-- Selection counter -->
            <div class="mb-3 flex items-center justify-between text-xs">
              <span class="onboarding-muted">اختیاری — ۰ یا چند هنرمند</span>
              <span class="onboarding-accent-text font-semibold tabular-nums">
                {{ toPersianDigits(selectedArtistIds.length) }} هنرمند انتخاب شد
              </span>
            </div>

            <!-- Artist content -->
            <Transition name="stage-fade" mode="out-in">
              <div
                v-if="loadingArtists"
                key="artists-loading"
                class="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3"
                aria-busy="true"
                aria-label="در حال بارگیری هنرمندان"
              >
                <div
                  v-for="idx in ARTIST_SKELETON_COUNT"
                  :key="idx"
                  class="artist-skeleton-card flex flex-col items-center gap-3 rounded-2xl p-4"
                >
                  <div class="onboarding-skeleton h-16 w-16 rounded-full sm:h-20 sm:w-20" />
                  <div class="onboarding-skeleton h-3.5 w-20 rounded-full" />
                </div>
              </div>

              <div
                v-else-if="artistLoadError"
                key="artists-error"
                role="alert"
                class="mb-6 flex flex-col items-center gap-3 py-8 text-center"
              >
                <div class="onboarding-state-icon">
                  <MicVocal aria-hidden="true" class="h-6 w-6" />
                </div>
                <p class="onboarding-muted max-w-xs text-xs leading-6">{{ artistLoadError }}</p>
                <button
                  type="button"
                  class="onboarding-retry-btn inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-semibold"
                  @click="fetchArtists"
                >
                  <RefreshCw aria-hidden="true" class="h-3.5 w-3.5" />
                  <span>تلاش دوباره</span>
                </button>
              </div>

              <div
                v-else-if="artists.length === 0"
                key="artists-empty"
                class="mb-6 flex flex-col items-center gap-3 py-8 text-center"
              >
                <div class="onboarding-state-icon">
                  <MicVocal aria-hidden="true" class="h-6 w-6" />
                </div>
                <p class="onboarding-muted text-xs leading-6">
                  در حال حاضر هنرمندی برای نمایش وجود ندارد؛ می‌تونی به مرحله بعد بری.
                </p>
              </div>

              <div
                v-else-if="filteredArtists.length === 0"
                key="artists-no-match"
                class="mb-6 flex flex-col items-center gap-3 py-8 text-center"
              >
                <p class="onboarding-muted text-sm">
                  هنرمندی با «{{ artistSearchQuery.trim() }}» پیدا نشد.
                </p>
                <button
                  type="button"
                  class="onboarding-retry-btn min-h-9 cursor-pointer rounded-xl px-3.5 text-xs font-medium"
                  @click="clearArtistSearch"
                >
                  نمایش همه هنرمندان
                </button>
              </div>

              <div
                v-else
                key="artists-grid"
                class="onboarding-scroll-area mb-6 max-h-80 overflow-y-auto px-1 py-1"
                role="group"
                aria-label="انتخاب هنرمندان برای شناخت سلیقه"
              >
                <ul class="m-0 grid list-none grid-cols-2 gap-2.5 p-0 sm:grid-cols-3 sm:gap-3">
                  <li
                    v-for="(artist, index) in filteredArtists"
                    :key="getArtistId(artist)"
                    class="chip-slot"
                    :class="{ 'no-stagger': hasActiveArtistSearch }"
                    :style="getStaggerStyle(index, hasActiveArtistSearch)"
                  >
                    <button
                      type="button"
                      class="artist-card flex h-full w-full cursor-pointer flex-col items-center gap-2.5 rounded-2xl px-2.5 py-3.5 text-center select-none sm:px-3"
                      :class="{ 'is-selected': isArtistSelected(getArtistId(artist)) }"
                      :aria-pressed="isArtistSelected(getArtistId(artist))"
                      :disabled="busy"
                      @click="toggleArtist(getArtistId(artist))"
                    >
                      <div class="relative h-16 w-16 shrink-0 sm:h-20 sm:w-20">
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
                            class="artist-monogram grid h-full w-full place-items-center text-xl font-bold"
                            :class="getArtistMonogramClass(artist)"
                          >
                            {{ getArtistMonogram(artist.name) }}
                          </div>
                        </div>
                        <Transition name="badge-pop">
                          <span
                            v-if="isArtistSelected(getArtistId(artist))"
                            aria-hidden="true"
                            class="artist-check-badge absolute inset-e-0 bottom-0 grid h-6 w-6 place-items-center rounded-full"
                          >
                            <Check class="h-3.5 w-3.5" :stroke-width="3.2" />
                          </span>
                        </Transition>
                      </div>

                      <div class="flex min-h-8 w-full items-center justify-center gap-1 px-0.5">
                        <span class="artist-name line-clamp-2 text-xs leading-5 font-semibold sm:text-[13px]">
                          {{ artist.name }}
                        </span>
                        <BadgeCheck
                          v-if="artist.is_verified"
                          aria-hidden="true"
                          class="onboarding-accent-text h-3.5 w-3.5 shrink-0"
                        />
                      </div>
                    </button>
                  </li>
                </ul>
              </div>
            </Transition>

            <!-- Step 2 Actions -->
            <div class="onboarding-actions flex flex-col items-center gap-2.5 border-t pt-5">
              <button
                type="button"
                :disabled="busy"
                class="onboarding-cta inline-flex min-h-12 w-full max-w-xs cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                @click="goToStep('genres')"
              >
                <span>ادامه به سبک‌ها</span>
                <ArrowLeft aria-hidden="true" class="cta-arrow-forward h-4 w-4" />
              </button>

              <div class="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                <button
                  type="button"
                  :disabled="busy"
                  class="onboarding-skip inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs"
                  @click="goToStep('welcome')"
                >
                  <ArrowRight aria-hidden="true" class="cta-arrow-back h-3.5 w-3.5" />
                  <span>بازگشت</span>
                </button>
                <span aria-hidden="true" class="onboarding-muted text-[10px] opacity-50">•</span>
                <button
                  type="button"
                  :disabled="busy"
                  class="onboarding-skip min-h-9 cursor-pointer rounded-lg px-2.5 text-xs"
                  @click="goToStep('genres')"
                >
                  رد شدن از این مرحله
                </button>
              </div>
            </div>
          </div>

          <!-- ==================== STEP 3: GENRES ==================== -->
          <div v-else-if="step === 'genres'" key="step-genres">
            <div class="mb-5 text-center sm:mb-6">
              <h1 class="onboarding-heading text-xl font-bold tracking-tight sm:text-2xl">
                سبک‌های محبوبت
              </h1>
              <p class="onboarding-muted mt-2 text-xs leading-6 sm:text-sm">
                سبک‌هایی که بیشتر گوش می‌دی انتخاب کن — می‌تونی بدون انتخاب هم ادامه بدی.
              </p>
            </div>

            <div v-if="!loadingGenres && !genreLoadError && showGenreSearch" class="mb-4">
              <label for="onboarding-genre-search" class="sr-only">جستجوی سبک موسیقی</label>
              <div class="relative flex items-center">
                <Search
                  aria-hidden="true"
                  class="onboarding-muted pointer-events-none absolute inset-s-3.5 h-4 w-4"
                />
                <input
                  id="onboarding-genre-search"
                  v-model="genreSearchQuery"
                  type="search"
                  autocomplete="off"
                  placeholder="جستجوی سبک..."
                  class="onboarding-search min-h-11 w-full rounded-xl py-2.5 ps-10 pe-10 text-sm outline-none"
                />
                <button
                  v-if="hasActiveGenreSearch"
                  type="button"
                  aria-label="پاک کردن جستجوی سبک"
                  class="onboarding-clear-btn absolute inset-e-2.5 grid h-7 w-7 cursor-pointer place-items-center rounded-lg"
                  @click="clearGenreSearch"
                >
                  <X aria-hidden="true" class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div class="mb-3 flex items-center justify-between text-xs">
              <span class="onboarding-muted">اختیاری — ۰ یا چند سبک</span>
              <span class="onboarding-accent-text font-semibold tabular-nums">
                {{ toPersianDigits(selectedGenreIds.length) }} سبک انتخاب شد
              </span>
            </div>

            <Transition name="stage-fade" mode="out-in">
              <div
                v-if="loadingGenres"
                key="genres-loading"
                class="mb-6 flex flex-wrap items-center justify-center gap-2.5"
                aria-busy="true"
                aria-label="در حال بارگیری سبک‌ها"
              >
                <div
                  v-for="(widthClass, idx) in GENRE_SKELETON_WIDTHS"
                  :key="idx"
                  class="onboarding-skeleton h-10 rounded-full"
                  :class="widthClass"
                />
              </div>

              <div
                v-else-if="genreLoadError"
                key="genres-error"
                role="alert"
                class="mb-6 flex flex-col items-center gap-3 py-8 text-center"
              >
                <div class="onboarding-state-icon">
                  <Disc3 aria-hidden="true" class="h-6 w-6" />
                </div>
                <p class="onboarding-muted max-w-xs text-xs leading-6">{{ genreLoadError }}</p>
                <button
                  type="button"
                  class="onboarding-retry-btn inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-semibold"
                  @click="fetchGenres"
                >
                  <RefreshCw aria-hidden="true" class="h-3.5 w-3.5" />
                  <span>تلاش دوباره</span>
                </button>
              </div>

              <div
                v-else-if="genres.length === 0"
                key="genres-empty"
                class="mb-6 flex flex-col items-center gap-3 py-8 text-center"
              >
                <div class="onboarding-state-icon">
                  <Disc3 aria-hidden="true" class="h-6 w-6" />
                </div>
                <p class="onboarding-muted text-xs leading-6">
                  در حال حاضر سبکی برای نمایش وجود ندارد؛ می‌تونی به مرحله بعد بری.
                </p>
              </div>

              <div
                v-else-if="filteredGenres.length === 0"
                key="genres-no-match"
                class="mb-6 flex flex-col items-center gap-3 py-8 text-center"
              >
                <p class="onboarding-muted text-sm">
                  سبکی با «{{ genreSearchQuery.trim() }}» پیدا نشد.
                </p>
                <button
                  type="button"
                  class="onboarding-retry-btn min-h-9 cursor-pointer rounded-xl px-3.5 text-xs font-medium"
                  @click="clearGenreSearch"
                >
                  نمایش همه سبک‌ها
                </button>
              </div>

              <div
                v-else
                key="genres-grid"
                class="onboarding-scroll-area mb-6 max-h-72 overflow-y-auto px-1 py-1"
                role="group"
                aria-label="انتخاب سبک‌های موسیقی"
              >
                <ul class="m-0 flex list-none flex-wrap items-center justify-center gap-2 p-0 sm:gap-2.5">
                  <li
                    v-for="(genre, index) in filteredGenres"
                    :key="getGenreId(genre)"
                    class="chip-slot"
                    :class="{ 'no-stagger': hasActiveGenreSearch }"
                    :style="getStaggerStyle(index, hasActiveGenreSearch)"
                  >
                    <button
                      type="button"
                      class="genre-chip inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium select-none sm:text-sm"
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

            <!-- Step 3 Actions -->
            <div class="onboarding-actions flex flex-col items-center gap-2.5 border-t pt-5">
              <button
                type="button"
                :disabled="busy"
                class="onboarding-cta inline-flex min-h-12 w-full max-w-xs cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                @click="goToStep('preferences')"
              >
                <span>ادامه به تنظیمات کشف</span>
                <ArrowLeft aria-hidden="true" class="cta-arrow-forward h-4 w-4" />
              </button>

              <div class="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                <button
                  type="button"
                  :disabled="busy"
                  class="onboarding-skip inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs"
                  @click="goToStep('artists')"
                >
                  <ArrowRight aria-hidden="true" class="cta-arrow-back h-3.5 w-3.5" />
                  <span>بازگشت</span>
                </button>
                <span aria-hidden="true" class="onboarding-muted text-[10px] opacity-50">•</span>
                <button
                  type="button"
                  :disabled="busy"
                  class="onboarding-skip min-h-9 cursor-pointer rounded-lg px-2.5 text-xs"
                  @click="goToStep('preferences')"
                >
                  رد شدن از این مرحله
                </button>
              </div>
            </div>
          </div>

          <!-- ==================== STEP 4: DISCOVERY PREFERENCES ==================== -->
          <div v-else-if="step === 'preferences'" key="step-preferences">
            <div class="mb-6 text-center">
              <h1 class="onboarding-heading text-xl font-bold tracking-tight sm:text-2xl">
                تنظیمات کشف موسیقی
              </h1>
              <p class="onboarding-muted mt-2 text-xs leading-6 sm:text-sm">
                مشخص کن پیشنهادها چقدر آشنا یا جدید باشند.
              </p>
            </div>

            <div class="mb-6 space-y-5">
              <!-- Discovery Style -->
              <fieldset class="space-y-2.5">
                <legend class="onboarding-section-label flex items-center gap-1.5 text-xs font-bold">
                  <Compass aria-hidden="true" class="onboarding-accent-text h-4 w-4" />
                  <span>سبک کشف پیشنهادها</span>
                </legend>
                <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <button
                    v-for="opt in DISCOVERY_STYLE_OPTIONS"
                    :key="opt.key"
                    type="button"
                    :disabled="busy"
                    :aria-pressed="preferences.discovery_style === opt.key"
                    class="pref-option-card flex cursor-pointer flex-col items-start rounded-2xl p-3.5 text-start transition-all"
                    :class="{ 'is-selected': preferences.discovery_style === opt.key }"
                    @click="setDiscoveryStyle(opt.key)"
                  >
                    <div class="flex w-full items-center justify-between gap-2">
                      <span class="onboarding-heading text-sm font-bold">{{ opt.label }}</span>
                      <span class="pref-radio" :class="{ 'is-checked': preferences.discovery_style === opt.key }">
                        <Check
                          v-if="preferences.discovery_style === opt.key"
                          aria-hidden="true"
                          class="h-2.5 w-2.5"
                          :stroke-width="3.2"
                        />
                      </span>
                    </div>
                    <p class="onboarding-muted mt-1.5 text-[11px] leading-5">{{ opt.description }}</p>
                  </button>
                </div>
              </fieldset>

              <!-- Languages -->
              <fieldset class="space-y-2.5">
                <legend class="onboarding-section-label flex items-center gap-1.5 text-xs font-bold">
                  <Globe aria-hidden="true" class="onboarding-accent-text h-4 w-4" />
                  <span>زبان موسیقی‌ها</span>
                </legend>
                <div class="flex flex-wrap gap-2.5">
                  <button
                    v-for="lang in LANGUAGE_OPTIONS"
                    :key="lang.key"
                    type="button"
                    :disabled="busy"
                    :aria-pressed="isLanguageSelected(lang.key)"
                    class="genre-chip inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-sm font-medium"
                    :class="{ 'is-selected': isLanguageSelected(lang.key) }"
                    @click="toggleLanguage(lang.key)"
                  >
                    <span class="chip-indicator" aria-hidden="true">
                      <Check
                        v-if="isLanguageSelected(lang.key)"
                        class="h-2.5 w-2.5"
                        :stroke-width="3.2"
                      />
                      <span v-else class="chip-dot" />
                    </span>
                    <span>{{ lang.label }}</span>
                  </button>
                </div>
              </fieldset>

              <!-- Toggles -->
              <div class="pref-toggle-group divide-y rounded-2xl px-4">
                <div class="flex items-center justify-between gap-4 py-3.5">
                  <div class="min-w-0">
                    <p class="onboarding-heading text-sm font-semibold">آثار جدید</p>
                    <p class="onboarding-muted mt-0.5 text-xs">
                      نمایش بیشتر آهنگ‌ها و آلبوم‌های تازه‌منتشرشده
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    :aria-checked="preferences.new_releases"
                    aria-label="آثار جدید"
                    class="toggle-switch shrink-0"
                    :class="{ 'is-on': preferences.new_releases }"
                    @click="preferences.new_releases = !preferences.new_releases"
                  >
                    <span class="toggle-thumb" />
                  </button>
                </div>

                <div class="flex items-center justify-between gap-4 py-3.5">
                  <div class="min-w-0">
                    <p class="onboarding-heading text-sm font-semibold">محتوای صریح</p>
                    <p class="onboarding-muted mt-0.5 text-xs">
                      اجازه پیشنهاد و نمایش آثار دارای برچسب محتوای صریح
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    :aria-checked="preferences.explicit_content"
                    aria-label="محتوای صریح"
                    class="toggle-switch shrink-0"
                    :class="{ 'is-on': preferences.explicit_content }"
                    @click="preferences.explicit_content = !preferences.explicit_content"
                  >
                    <span class="toggle-thumb" />
                  </button>
                </div>
              </div>
            </div>

            <!-- Step 4 Actions -->
            <div class="onboarding-actions flex flex-col items-center gap-2.5 border-t pt-5">
              <button
                type="button"
                :disabled="busy"
                class="onboarding-cta inline-flex min-h-12 w-full max-w-xs cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                @click="goToStep('review')"
              >
                <span>ادامه به بازبینی</span>
                <ArrowLeft aria-hidden="true" class="cta-arrow-forward h-4 w-4" />
              </button>

              <button
                type="button"
                :disabled="busy"
                class="onboarding-skip inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs"
                @click="goToStep('genres')"
              >
                <ArrowRight aria-hidden="true" class="cta-arrow-back h-3.5 w-3.5" />
                <span>بازگشت به سبک‌ها</span>
              </button>
            </div>
          </div>

          <!-- ==================== STEP 5: REVIEW ==================== -->
          <div v-else key="step-review">
            <div class="mb-6 text-center">
              <div class="review-emblem mx-auto mb-3.5 grid h-12 w-12 place-items-center rounded-2xl" aria-hidden="true">
                <Wand2 class="h-6 w-6" />
              </div>
              <h1 class="onboarding-heading text-xl font-bold tracking-tight sm:text-2xl">
                پروفایل اولیه سلیقه تو آماده است
              </h1>
              <p class="onboarding-muted mt-2 text-xs leading-6 sm:text-sm">
                هر بخش رو خواستی می‌تونی همین‌جا ویرایش کنی.
              </p>
            </div>

            <div class="mb-6 space-y-3">
              <!-- Artists summary -->
              <div class="review-card rounded-2xl p-4">
                <div class="mb-2.5 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-2">
                    <MicVocal aria-hidden="true" class="onboarding-accent-text h-4 w-4" />
                    <h2 class="onboarding-heading text-sm font-bold">هنرمندان منتخب</h2>
                    <span class="review-count rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums">
                      {{ toPersianDigits(selectedArtistIds.length) }}
                    </span>
                  </div>
                  <button
                    type="button"
                    :disabled="busy"
                    class="review-edit-btn inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-semibold"
                    @click="goToStep('artists')"
                  >
                    <Pencil aria-hidden="true" class="h-3 w-3" />
                    <span>ویرایش</span>
                  </button>
                </div>

                <div v-if="selectedArtists.length > 0" class="flex flex-wrap gap-2">
                  <span
                    v-for="artist in selectedArtists.slice(0, 10)"
                    :key="getArtistId(artist)"
                    class="summary-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
                  >
                    <img
                      v-if="hasUsableArtistImage(artist)"
                      :src="artist.image_url!"
                      :alt="artist.name"
                      class="h-4 w-4 rounded-full object-cover"
                      @error="markArtistImageBroken(getArtistId(artist))"
                    />
                    <span>{{ artist.name }}</span>
                  </span>
                  <span
                    v-if="selectedArtists.length > 10"
                    class="summary-chip-muted rounded-full px-3 py-1 text-xs tabular-nums"
                  >
                    +{{ toPersianDigits(selectedArtists.length - 10) }}
                  </span>
                </div>
                <p v-else-if="selectedArtistIds.length > 0" class="onboarding-muted text-xs">
                  {{ toPersianDigits(selectedArtistIds.length) }} هنرمند برای شناخت سلیقه ثبت شده است.
                </p>
                <p v-else class="onboarding-muted text-xs">
                  هنرمندی انتخاب نشده؛ با مرور زمان از روی گوش‌دادن‌هایت می‌شناسیم.
                </p>
              </div>

              <!-- Genres summary -->
              <div class="review-card rounded-2xl p-4">
                <div class="mb-2.5 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-2">
                    <Disc3 aria-hidden="true" class="onboarding-accent-text h-4 w-4" />
                    <h2 class="onboarding-heading text-sm font-bold">سبک‌های موسیقی</h2>
                    <span class="review-count rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums">
                      {{ toPersianDigits(selectedGenreIds.length) }}
                    </span>
                  </div>
                  <button
                    type="button"
                    :disabled="busy"
                    class="review-edit-btn inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-semibold"
                    @click="goToStep('genres')"
                  >
                    <Pencil aria-hidden="true" class="h-3 w-3" />
                    <span>ویرایش</span>
                  </button>
                </div>

                <div v-if="selectedGenres.length > 0" class="flex flex-wrap gap-2">
                  <span
                    v-for="genre in selectedGenres"
                    :key="getGenreId(genre)"
                    class="summary-chip rounded-full px-3 py-1 text-xs font-medium"
                  >
                    {{ getGenreLabel(genre) }}
                  </span>
                </div>
                <p v-else-if="selectedGenreIds.length > 0" class="onboarding-muted text-xs">
                  {{ toPersianDigits(selectedGenreIds.length) }} سبک ثبت شده است.
                </p>
                <p v-else class="onboarding-muted text-xs">
                  سبکی انتخاب نشده؛ پیشنهادهای عمومی و محبوب نمایش داده می‌شوند.
                </p>
              </div>

              <!-- Preferences summary -->
              <div class="review-card rounded-2xl p-4">
                <div class="mb-2.5 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-2">
                    <Compass aria-hidden="true" class="onboarding-accent-text h-4 w-4" />
                    <h2 class="onboarding-heading text-sm font-bold">تنظیمات کشف</h2>
                  </div>
                  <button
                    type="button"
                    :disabled="busy"
                    class="review-edit-btn inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-semibold"
                    @click="goToStep('preferences')"
                  >
                    <Pencil aria-hidden="true" class="h-3 w-3" />
                    <span>ویرایش</span>
                  </button>
                </div>

                <div class="flex flex-wrap gap-2">
                  <span class="summary-chip-accent rounded-full px-3 py-1 text-xs font-semibold">
                    سبک کشف: {{ discoveryStyleLabel }}
                  </span>
                  <span
                    v-for="lang in preferences.languages"
                    :key="lang"
                    class="summary-chip rounded-full px-3 py-1 text-xs font-medium"
                  >
                    زبان: {{ getLanguageLabel(lang) }}
                  </span>
                  <span class="summary-chip rounded-full px-3 py-1 text-xs font-medium">
                    آثار جدید: {{ preferences.new_releases ? 'فعال' : 'غیرفعال' }}
                  </span>
                  <span class="summary-chip rounded-full px-3 py-1 text-xs font-medium">
                    محتوای صریح: {{ preferences.explicit_content ? 'مجاز' : 'محدود' }}
                  </span>
                </div>
              </div>
            </div>

            <Transition name="stage-fade">
              <p
                v-if="saveError"
                role="alert"
                class="onboarding-error mb-4 text-center text-xs leading-5"
              >
                {{ saveError }}
              </p>
            </Transition>

            <!-- Step 5 Actions -->
            <div class="onboarding-actions flex flex-col items-center gap-2.5 border-t pt-5">
              <button
                type="button"
                :disabled="busy"
                class="onboarding-cta is-ready inline-flex min-h-12 w-full max-w-xs cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                @click="completeOnboarding"
              >
                <LoaderCircle v-if="saving" aria-hidden="true" class="cta-spinner h-4 w-4" />
                <Sparkles v-else aria-hidden="true" class="h-4 w-4" />
                <span>{{ saving ? 'در حال ساخت...' : 'ساخت دنیای موسیقی من' }}</span>
              </button>

              <button
                type="button"
                :disabled="busy"
                class="onboarding-skip inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs"
                @click="goToStep('preferences')"
              >
                <ArrowRight aria-hidden="true" class="cta-arrow-back h-3.5 w-3.5" />
                <span>بازگشت به تنظیمات کشف</span>
              </button>
            </div>
          </div>
        </Transition>
      </section>
    </div>
  </main>
</template>

<style scoped>
.onboarding-page {
  background: var(--bg-base);
  color: var(--text-primary);
}

.onboarding-ambient,
.onboarding-ambient-secondary {
  position: absolute;
  inset: -20%;
  pointer-events: none;
  transition:
    opacity 700ms ease,
    transform 900ms cubic-bezier(0.22, 1, 0.36, 1);
}

.onboarding-ambient {
  background: radial-gradient(
    circle at 50% 24%,
    color-mix(in srgb, var(--accent) 14%, transparent),
    transparent 54%
  );
  animation: onboarding-breathe 9s ease-in-out infinite;
}

.onboarding-ambient-secondary {
  opacity: 0;
  background: radial-gradient(
    ellipse 55% 42% at 50% 68%,
    color-mix(in srgb, var(--accent-hover) 11%, transparent),
    transparent 64%
  );
}

.onboarding-page.is-warming .onboarding-ambient-secondary {
  opacity: 0.5;
}

.onboarding-page.is-ready .onboarding-ambient-secondary {
  opacity: 1;
  transform: scale(1.05);
}

/* Brand mark */
.onboarding-ring {
  position: absolute;
  inset: -6px;
  border-radius: 18px;
  border: 1px solid color-mix(in srgb, var(--accent) 22%, transparent);
  opacity: 0.7;
}

.onboarding-brand-mark {
  display: flex;
  width: 44px;
  height: 44px;
  align-items: center;
  justify-content: center;
  gap: 3px;
  border-radius: 14px;
  background: var(--accent-subtle);
  border: 1px solid color-mix(in srgb, var(--accent) 26%, transparent);
  color: var(--accent);
}

.onboarding-wordmark {
  color: var(--text-secondary);
}

.eq-bar {
  display: block;
  width: 3px;
  height: 18px;
  border-radius: 9999px;
  background: currentColor;
  transform-origin: center;
  animation: eq-wave 1.5s ease-in-out infinite;
}

.eq-bar-1 {
  animation-delay: -0.6s;
}
.eq-bar-2 {
  animation-delay: -0.25s;
}
.eq-bar-3 {
  animation-delay: 0s;
}
.eq-bar-4 {
  animation-delay: -0.4s;
}

/* Card */
.onboarding-card {
  background: color-mix(in srgb, var(--surface-elevated) 92%, transparent);
  backdrop-filter: blur(20px);
  border: 1px solid var(--border-default);
  box-shadow: var(--shadow-elevated);
}

.onboarding-top-sheen {
  position: absolute;
  inset-block-start: 0;
  inset-inline: 12%;
  height: 1px;
  pointer-events: none;
  background: linear-gradient(
    90deg,
    transparent,
    color-mix(in srgb, var(--accent) 45%, transparent),
    transparent
  );
}

.onboarding-heading {
  color: var(--text-primary);
}

.onboarding-muted {
  color: var(--text-tertiary);
}

.onboarding-section-label {
  color: var(--text-secondary);
}

.onboarding-step-caption {
  color: var(--text-secondary);
}

.onboarding-accent-text {
  color: var(--accent);
}

.onboarding-note {
  background: var(--accent-subtle);
  color: var(--accent);
  border: 1px solid color-mix(in srgb, var(--accent) 24%, transparent);
}

/* 5-step indicator */
.step-pill {
  background: transparent;
  border: none;
  color: var(--text-tertiary);
}

.step-pill.is-active {
  color: var(--text-primary);
  font-weight: 700;
}

.step-pill.is-complete {
  color: var(--accent);
}

.step-pill:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.step-rail-bar.is-empty {
  background: var(--surface-3);
}

.step-rail-bar.is-filled {
  background: var(--accent);
  box-shadow: 0 0 8px color-mix(in srgb, var(--accent) 34%, transparent);
}

/* Welcome artwork */
.welcome-art {
  position: relative;
}

.welcome-orbit {
  position: absolute;
  border-radius: 9999px;
  border: 1px solid color-mix(in srgb, var(--accent) 22%, transparent);
}

.welcome-orbit-1 {
  inset: 10px;
  animation: orbit-pulse 4s ease-in-out infinite;
}

.welcome-orbit-2 {
  inset: -4px;
  border-style: dashed;
  opacity: 0.6;
  animation: orbit-spin 22s linear infinite;
}

.welcome-core {
  background: linear-gradient(
    135deg,
    var(--accent-subtle),
    color-mix(in srgb, var(--accent) 24%, transparent)
  );
  border: 1px solid color-mix(in srgb, var(--accent) 36%, transparent);
  color: var(--accent);
  box-shadow: 0 12px 32px -12px var(--accent-glow);
}

.welcome-feature {
  background: var(--surface-2);
  border: 1px solid var(--border-subtle);
}

.welcome-feature-icon {
  color: var(--accent);
}

/* Search & controls */
.onboarding-search {
  background: var(--surface-2);
  color: var(--text-primary);
  border: 1px solid var(--border-default);
}

.onboarding-search::placeholder {
  color: var(--text-muted);
}

.onboarding-search:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-subtle);
}

.onboarding-search::-webkit-search-cancel-button {
  display: none;
}

.onboarding-clear-btn {
  color: var(--text-tertiary);
}

.onboarding-clear-btn:hover {
  background: var(--surface-hover);
  color: var(--text-primary);
}

.onboarding-skeleton {
  background: linear-gradient(
    105deg,
    var(--surface-2) 30%,
    var(--surface-3) 50%,
    var(--surface-2) 70%
  );
  background-size: 220% 100%;
  border: 1px solid var(--border-subtle);
  animation: skeleton-shimmer 1.6s ease-in-out infinite;
}

.artist-skeleton-card {
  background: var(--surface-1);
  border: 1px solid var(--border-subtle);
}

.onboarding-state-icon {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border-radius: 9999px;
  background: var(--surface-2);
  border: 1px solid var(--border-default);
  color: var(--text-tertiary);
}

.onboarding-retry-btn {
  background: var(--surface-2);
  border: 1px solid var(--border-default);
  color: var(--text-primary);
}

.onboarding-retry-btn:hover {
  border-color: var(--accent);
  background: var(--accent-subtle);
}

.onboarding-scroll-area {
  scrollbar-color: var(--border-strong) transparent;
  scrollbar-width: thin;
}

.chip-slot {
  animation: chip-in 360ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: calc(var(--stagger-index, 0) * 28ms);
}

.chip-slot.no-stagger {
  animation-duration: 180ms;
  animation-delay: 0ms;
}

/* Genre & language chips */
.genre-chip {
  background: var(--surface-2);
  border: 1px solid var(--border-default);
  color: var(--text-secondary);
  transition:
    transform 180ms cubic-bezier(0.34, 1.56, 0.64, 1),
    background-color 180ms ease,
    border-color 180ms ease,
    color 180ms ease,
    box-shadow 220ms ease;
}

.genre-chip:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.genre-chip:not(:disabled):hover {
  transform: translateY(-1px);
  border-color: color-mix(in srgb, var(--accent) 45%, var(--border-default));
  background: var(--accent-muted);
  color: var(--text-primary);
}

.genre-chip.is-selected {
  border-color: var(--accent);
  background: var(--accent-subtle);
  color: var(--text-primary);
  box-shadow: 0 6px 18px -10px var(--accent-glow);
}

.chip-indicator {
  display: inline-grid;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 9999px;
  color: var(--accent-text);
}

.genre-chip.is-selected .chip-indicator {
  background: var(--accent);
}

.chip-dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background: var(--text-muted);
}

/* Artist cards */
.artist-card {
  background: var(--surface-2);
  border: 1px solid var(--border-default);
  color: var(--text-primary);
  transition:
    transform 180ms cubic-bezier(0.34, 1.56, 0.64, 1),
    background-color 180ms ease,
    border-color 180ms ease,
    box-shadow 220ms ease;
}

.artist-card:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.artist-card:not(:disabled):hover {
  transform: translateY(-2px);
  border-color: color-mix(in srgb, var(--accent) 45%, var(--border-default));
  background: var(--accent-muted);
}

.artist-card.is-selected {
  border-color: var(--accent);
  background: var(--accent-subtle);
  box-shadow: 0 10px 24px -14px var(--accent-glow);
}

.artist-avatar-frame {
  background: var(--surface-3);
  box-shadow: 0 0 0 1px var(--border-default);
}

.artist-card.is-selected .artist-avatar-frame {
  box-shadow:
    0 0 0 2px var(--surface-elevated),
    0 0 0 4px var(--accent);
}

.artist-monogram {
  color: var(--text-primary);
}

.monogram-accent {
  background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 26%, var(--surface-2)), var(--surface-3));
}
.monogram-rose {
  background: linear-gradient(135deg, color-mix(in srgb, #f43f5e 22%, var(--surface-2)), var(--surface-3));
}
.monogram-indigo {
  background: linear-gradient(135deg, color-mix(in srgb, #6366f1 22%, var(--surface-2)), var(--surface-3));
}
.monogram-teal {
  background: linear-gradient(135deg, color-mix(in srgb, #14b8a6 22%, var(--surface-2)), var(--surface-3));
}
.monogram-amber {
  background: linear-gradient(135deg, color-mix(in srgb, #f59e0b 22%, var(--surface-2)), var(--surface-3));
}
.monogram-violet {
  background: linear-gradient(135deg, color-mix(in srgb, #8b5cf6 22%, var(--surface-2)), var(--surface-3));
}

.artist-check-badge {
  background: var(--accent);
  color: var(--accent-text);
  box-shadow: 0 0 0 2px var(--surface-elevated);
}

.artist-name {
  overflow-wrap: anywhere;
}

/* Preferences step */
.pref-option-card {
  background: var(--surface-2);
  border: 1px solid var(--border-default);
}

.pref-option-card:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--accent) 45%, var(--border-default));
}

.pref-option-card.is-selected {
  background: var(--accent-subtle);
  border-color: var(--accent);
}

.pref-option-card:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.pref-radio {
  display: inline-grid;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 9999px;
  border: 1.5px solid var(--border-strong);
  color: var(--accent-text);
}

.pref-radio.is-checked {
  background: var(--accent);
  border-color: var(--accent);
}

.pref-toggle-group {
  background: var(--surface-2);
  border: 1px solid var(--border-subtle);
}

.pref-toggle-group > * {
  border-color: var(--border-subtle);
}

.toggle-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 44px;
  height: 24px;
  padding: 2px;
  border-radius: 9999px;
  cursor: pointer;
  background: var(--surface-4);
  border: 1px solid var(--border-default);
  transition: background-color 180ms ease;
}

.toggle-switch.is-on {
  background: var(--accent);
  border-color: transparent;
}

.toggle-switch:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.toggle-thumb {
  width: 18px;
  height: 18px;
  border-radius: 9999px;
  background: #ffffff;
  box-shadow: 0 1px 4px rgb(0 0 0 / 28%);
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

[dir='rtl'] .toggle-switch.is-on .toggle-thumb {
  transform: translateX(-20px);
}

[dir='ltr'] .toggle-switch.is-on .toggle-thumb {
  transform: translateX(20px);
}

/* Review step */
.review-emblem {
  background: var(--accent-subtle);
  border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
  color: var(--accent);
}

.review-card {
  background: var(--surface-2);
  border: 1px solid var(--border-subtle);
}

.review-count {
  background: var(--accent-subtle);
  color: var(--accent);
}

.review-edit-btn {
  background: var(--surface-elevated);
  border: 1px solid var(--border-default);
  color: var(--text-secondary);
}

.review-edit-btn:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
}

.review-edit-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.summary-chip {
  background: var(--surface-elevated);
  border: 1px solid var(--border-default);
  color: var(--text-primary);
}

.summary-chip-accent {
  background: var(--accent-subtle);
  border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
  color: var(--accent);
}

.summary-chip-muted {
  background: var(--surface-3);
  color: var(--text-tertiary);
}

/* Actions */
.onboarding-error {
  color: var(--danger);
}

.onboarding-actions {
  border-color: var(--border-subtle);
}

.onboarding-cta {
  background: var(--accent);
  color: var(--accent-text);
  transition:
    transform 180ms ease,
    background-color 180ms ease,
    box-shadow 220ms ease;
}

.onboarding-cta.is-ready {
  box-shadow: 0 10px 24px -10px var(--accent-glow);
}

.onboarding-cta:not(:disabled):hover {
  background: var(--accent-hover);
  transform: translateY(-1px);
}

.onboarding-cta:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.onboarding-skip {
  color: var(--text-tertiary);
  transition:
    color 160ms ease,
    background-color 160ms ease;
}

.onboarding-skip:not(:disabled):hover {
  color: var(--text-primary);
  background: var(--surface-hover);
}

.onboarding-skip:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.cta-arrow-forward,
.cta-arrow-back {
  transition: transform 180ms ease;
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

/* Transitions */
.stage-fade-enter-active,
.stage-fade-leave-active {
  transition:
    opacity 200ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
}

.stage-fade-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.stage-fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.step-forward-enter-active,
.step-forward-leave-active,
.step-back-enter-active,
.step-back-leave-active {
  transition:
    opacity 230ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 230ms cubic-bezier(0.22, 1, 0.36, 1);
}

.step-forward-enter-from {
  opacity: 0;
  transform: translateX(-14px);
}

.step-forward-leave-to {
  opacity: 0;
  transform: translateX(12px);
}

.step-back-enter-from {
  opacity: 0;
  transform: translateX(14px);
}

.step-back-leave-to {
  opacity: 0;
  transform: translateX(-12px);
}

.badge-pop-enter-active {
  transition:
    opacity 160ms ease,
    transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.badge-pop-leave-active {
  transition:
    opacity 120ms ease,
    transform 120ms ease;
}

.badge-pop-enter-from,
.badge-pop-leave-to {
  opacity: 0;
  transform: scale(0.5);
}

@keyframes onboarding-breathe {
  0%,
  100% {
    opacity: 0.7;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.05);
  }
}

@keyframes eq-wave {
  0%,
  100% {
    transform: scaleY(0.34);
  }
  50% {
    transform: scaleY(1);
  }
}

@keyframes orbit-pulse {
  0%,
  100% {
    opacity: 0.55;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.06);
  }
}

@keyframes orbit-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes chip-in {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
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
  .eq-bar,
  .welcome-orbit-1,
  .welcome-orbit-2,
  .onboarding-skeleton,
  .chip-slot,
  .cta-spinner {
    animation: none;
  }

  .onboarding-ambient,
  .onboarding-ambient-secondary,
  .step-rail-bar,
  .genre-chip,
  .artist-card,
  .pref-option-card,
  .toggle-switch,
  .toggle-thumb,
  .onboarding-cta,
  .onboarding-skip,
  .cta-arrow-forward,
  .cta-arrow-back,
  .stage-fade-enter-active,
  .stage-fade-leave-active,
  .step-forward-enter-active,
  .step-forward-leave-active,
  .step-back-enter-active,
  .step-back-leave-active,
  .badge-pop-enter-active,
  .badge-pop-leave-active {
    transition: none;
  }

  .genre-chip:hover,
  .artist-card:hover,
  .onboarding-cta:hover,
  .cta-arrow-forward,
  .cta-arrow-back {
    transform: none;
  }
}
</style>
