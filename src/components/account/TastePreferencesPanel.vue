<script setup lang="ts">
import {
  Check,
  Compass,
  Disc3,
  Globe,
  LoaderCircle,
  MicVocal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-vue-next'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import { SkeletonLoader } from '@/components/common'
import { useAppToast } from '@/composables/useAppToast'
import { type Artist, useArtistsApi } from '@/services/api/catalog/artists'
import { type Genre, useGenresApi } from '@/services/api/catalog/genres'
import {
  DEFAULT_DISCOVERY_PREFERENCES,
  type DiscoveryStyle,
  type LanguagePreference,
  type TasteProfileArtist,
  type TasteProfileGenre,
  useOnboardingApi,
} from '@/services/api/onboarding'
import { translateGenreName } from '@/utils/genre'
import { toPersianDigits } from '@/utils/persian'

const DISCOVERY_STYLE_OPTIONS: Array<{
  description: string
  key: DiscoveryStyle
  label: string
}> = [
  { description: 'نزدیک به شنیده‌های قبلی تو', key: 'familiar', label: 'آشنا' },
  { description: 'ترکیب محبوب‌ها و کشف‌های تازه', key: 'balanced', label: 'متعادل' },
  { description: 'آثار کمترشنیده‌شده و جدید', key: 'experimental', label: 'تجربی' },
]

const LANGUAGE_OPTIONS: Array<{ key: LanguagePreference; label: string }> = [
  { key: 'fa', label: 'فارسی' },
  { key: 'en', label: 'انگلیسی' },
]

const router = useRouter()
const toast = useAppToast()
const onboardingApi = useOnboardingApi()
const artistsApi = useArtistsApi()
const genresApi = useGenresApi()

const loading = ref(true)
const saving = ref(false)
const resetting = ref(false)
const resetDialogVisible = ref(false)
const statusMessage = ref('')
const statusIsError = ref(false)

const allArtists = ref<Artist[]>([])
const allGenres = ref<Genre[]>([])
const profileArtists = ref<TasteProfileArtist[]>([])
const profileGenres = ref<TasteProfileGenre[]>([])

const selectedArtistIds = ref<string[]>([])
const selectedGenreIds = ref<string[]>([])

const artistPickerOpen = ref(false)
const artistSearchQuery = ref('')

const prefs = reactive<{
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

const artistMap = computed(() => {
  const map = new Map<string, { id: string; image_url?: null | string; name: string }>()
  for (const a of profileArtists.value) {
    if (a.id) map.set(String(a.id), { id: String(a.id), image_url: a.image_url, name: a.name })
  }
  for (const a of allArtists.value) {
    map.set(String(a.id), { id: String(a.id), image_url: a.image_url, name: a.name })
  }
  return map
})

const genreMap = computed(() => {
  const map = new Map<string, { id: string; name: string; slug: string }>()
  for (const g of profileGenres.value) {
    if (g.id) map.set(String(g.id), { id: String(g.id), name: g.name, slug: g.slug ?? '' })
  }
  for (const g of allGenres.value) {
    map.set(String(g.id), { id: String(g.id), name: g.name, slug: g.slug })
  }
  return map
})

const displayArtists = computed(() =>
  selectedArtistIds.value.map((id) => {
    const resolved = artistMap.value.get(id)
    return resolved ?? { id, image_url: null, name: id }
  }),
)

const displayGenres = computed(() =>
  selectedGenreIds.value.map((id) => {
    const resolved = genreMap.value.get(id)
    return resolved
      ? { id, label: translateGenreName(resolved.slug, resolved.name) }
      : { id, label: translateGenreName(id, id) }
  }),
)

const selectedArtistIdSet = computed(() => new Set(selectedArtistIds.value))

const filteredArtistChoices = computed(() => {
  const needle = artistSearchQuery.value
    .trim()
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')

  return allArtists.value
    .filter((a) => !selectedArtistIdSet.value.has(String(a.id)))
    .filter((a) => {
      if (!needle) return true
      const nameNorm = a.name
        .toLowerCase()
        .replace(/ي/g, 'ی')
        .replace(/ك/g, 'ک')
        .replace(/\u200c/g, ' ')
      const slugNorm = (a.slug ?? '').toLowerCase()
      return nameNorm.includes(needle) || slugNorm.includes(needle)
    })
    .slice(0, 12)
})

function addArtist(id: string) {
  if (!selectedArtistIdSet.value.has(id)) {
    selectedArtistIds.value.push(id)
  }
}

async function handleResetConfirmed() {
  if (resetting.value) return
  resetting.value = true
  statusMessage.value = ''
  statusIsError.value = false

  try {
    await onboardingApi.resetPreferences()
    prefs.discovery_style = DEFAULT_DISCOVERY_PREFERENCES.discovery_style
    prefs.explicit_content = DEFAULT_DISCOVERY_PREFERENCES.explicit_content
    prefs.new_releases = DEFAULT_DISCOVERY_PREFERENCES.new_releases
    prefs.languages = [...DEFAULT_DISCOVERY_PREFERENCES.languages]
    selectedArtistIds.value = []
    selectedGenreIds.value = []
    profileArtists.value = []
    profileGenres.value = []
    resetDialogVisible.value = false
    statusMessage.value = 'تنظیمات سلیقه بازنشانی شد؛ تاریخچه پخش شما دست‌نخورده است.'
    toast.success('تنظیمات سلیقه بازنشانی شد.', 'موفق')
  } catch {
    statusIsError.value = true
    statusMessage.value = 'بازنشانی تنظیمات انجام نشد. دوباره تلاش کنید.'
    toast.error('بازنشانی تنظیمات انجام نشد.', 'خطا')
  } finally {
    resetting.value = false
  }
}

function isLanguageSelected(lang: LanguagePreference): boolean {
  return prefs.languages.includes(lang)
}

async function loadData() {
  loading.value = true
  try {
    const [prefsRes, profileRes, artistsRes, genresRes] = await Promise.allSettled([
      onboardingApi.getPreferences(),
      onboardingApi.getTasteProfile(),
      artistsApi.getArtists(),
      genresApi.getGenres(),
    ])

    if (artistsRes.status === 'fulfilled' && Array.isArray(artistsRes.value)) {
      allArtists.value = artistsRes.value
    }
    if (genresRes.status === 'fulfilled' && Array.isArray(genresRes.value)) {
      allGenres.value = genresRes.value
    }

    if (profileRes.status === 'fulfilled' && profileRes.value) {
      const p = profileRes.value
      profileArtists.value = p.artists ?? []
      profileGenres.value = p.genres ?? []

      const artistIds =
        p.artist_ids && p.artist_ids.length > 0
          ? p.artist_ids
          : p.artists && p.artists.length > 0
            ? p.artists.map((a) => a.id)
            : p.top_artist_ids ?? []
      const genreIds =
        p.genre_ids && p.genre_ids.length > 0
          ? p.genre_ids
          : p.genres && p.genres.length > 0
            ? p.genres.map((g) => g.id)
            : p.onboarding_genre_ids ?? []

      selectedArtistIds.value = [...new Set(artistIds.filter(Boolean).map(String))]
      selectedGenreIds.value = [...new Set(genreIds.filter(Boolean).map(String))]

      if (p.preferences) {
        prefs.discovery_style = p.preferences.discovery_style
        prefs.explicit_content = p.preferences.explicit_content
        prefs.new_releases = p.preferences.new_releases
        prefs.languages =
          p.preferences.languages.length > 0
            ? [...p.preferences.languages]
            : [...DEFAULT_DISCOVERY_PREFERENCES.languages]
      }
    }

    if (prefsRes.status === 'fulfilled' && prefsRes.value) {
      const u = prefsRes.value
      prefs.discovery_style = u.discovery_style
      prefs.explicit_content = u.explicit_content
      prefs.new_releases = u.new_releases
      prefs.languages =
        u.languages && u.languages.length > 0
          ? [...u.languages]
          : [...DEFAULT_DISCOVERY_PREFERENCES.languages]

      if (u.artist_ids && u.artist_ids.length > 0) {
        selectedArtistIds.value = [...new Set(u.artist_ids.map(String))]
      }
      if (u.genre_ids && u.genre_ids.length > 0) {
        selectedGenreIds.value = [...new Set(u.genre_ids.map(String))]
      }
    }
  } finally {
    loading.value = false
  }
}

function openOnboarding(stepKey: 'artists' | 'genres') {
  void router.push({ path: '/onboarding', query: { step: stepKey } })
}

function removeArtist(id: string) {
  selectedArtistIds.value = selectedArtistIds.value.filter((a) => a !== id)
}

async function savePreferences() {
  if (saving.value) return
  saving.value = true
  statusMessage.value = ''
  statusIsError.value = false

  try {
    await onboardingApi.updatePreferences({
      artist_ids: selectedArtistIds.value,
      discovery_style: prefs.discovery_style,
      explicit_content: prefs.explicit_content,
      genre_ids: selectedGenreIds.value,
      languages: [...prefs.languages],
      new_releases: prefs.new_releases,
    })
    statusMessage.value = 'تنظیمات سلیقه موسیقی ذخیره شد.'
    toast.success('تنظیمات سلیقه موسیقی ذخیره شد.', 'موفق')
    setTimeout(() => {
      if (!statusIsError.value) statusMessage.value = ''
    }, 3500)
  } catch {
    statusIsError.value = true
    statusMessage.value = 'ذخیره تنظیمات سلیقه انجام نشد. دوباره تلاش کنید.'
    toast.error('ذخیره تنظیمات سلیقه انجام نشد.', 'خطا')
  } finally {
    saving.value = false
  }
}

function toggleLanguage(lang: LanguagePreference) {
  const index = prefs.languages.indexOf(lang)
  if (index >= 0) {
    if (prefs.languages.length === 1) return
    prefs.languages.splice(index, 1)
  } else {
    prefs.languages.push(lang)
  }
}

onMounted(() => {
  void loadData()
})
</script>

<template>
  <div class="taste-panel rounded-2xl p-4 sm:rounded-3xl sm:p-8" dir="rtl">
    <div class="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div class="flex items-start gap-3">
        <div class="taste-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
          <Sparkles aria-hidden="true" class="h-5 w-5" />
        </div>
        <div>
          <h3 class="taste-title text-base font-bold">مدیریت سلیقه موسیقی</h3>
          <p class="taste-muted mt-0.5 text-xs leading-5">
            هنرمندان، سبک‌ها و نحوه کشف موسیقی جدید را مطابق حال‌وهوای خودت تنظیم کن.
          </p>
        </div>
      </div>

      <button
        type="button"
        class="taste-ghost-btn inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold sm:min-h-9"
        @click="openOnboarding('artists')"
      >
        <Pencil aria-hidden="true" class="h-3.5 w-3.5" />
        <span>اجرای دوباره راهنما</span>
      </button>
    </div>

    <div v-if="loading" class="space-y-4 py-2">
      <SkeletonLoader variant="lines" :lines="5" />
    </div>

    <div v-else class="space-y-6">
      <!-- Favorite Artists -->
      <div class="taste-subcard space-y-3 rounded-2xl p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <MicVocal aria-hidden="true" class="taste-accent h-4 w-4" />
            <h4 class="taste-title text-sm font-bold">هنرمندان محبوب (شناخت سلیقه)</h4>
            <span class="taste-count rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums">
              {{ toPersianDigits(selectedArtistIds.length) }}
            </span>
          </div>

          <div class="flex items-center gap-2">
            <button
              v-if="allArtists.length > 0"
              type="button"
              class="taste-mini-btn inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-xs font-semibold"
              @click="artistPickerOpen = !artistPickerOpen"
            >
              <Plus aria-hidden="true" class="h-3.5 w-3.5" />
              <span>{{ artistPickerOpen ? 'بستن' : 'افزودن' }}</span>
            </button>
            <button
              type="button"
              class="taste-mini-btn inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-xs font-semibold"
              @click="openOnboarding('artists')"
            >
              <Pencil aria-hidden="true" class="h-3 w-3" />
              <span>ویرایش</span>
            </button>
          </div>
        </div>

        <p class="taste-muted text-[11px]">
          این انتخاب صرفاً برای شناخت سلیقه است و جدا از دنبال‌کردن هنرمندان در پروفایل شماست.
        </p>

        <div v-if="displayArtists.length > 0" class="flex flex-wrap gap-2">
          <span
            v-for="artist in displayArtists"
            :key="artist.id"
            class="taste-chip inline-flex items-center gap-1.5 rounded-full py-1 ps-3 pe-1.5 text-xs font-medium"
          >
            <span>{{ artist.name }}</span>
            <button
              type="button"
              :aria-label="`حذف ${artist.name} از سلیقه`"
              class="taste-chip-remove grid h-5 w-5 cursor-pointer place-items-center rounded-full"
              @click="removeArtist(artist.id)"
            >
              <X aria-hidden="true" class="h-3 w-3" />
            </button>
          </span>
        </div>
        <p v-else class="taste-muted text-xs">
          هنوز هنرمندی برای شناخت سلیقه انتخاب نشده است.
        </p>

        <!-- Inline artist quick add -->
        <div v-if="artistPickerOpen" class="taste-picker mt-2 space-y-2.5 border-t pt-3">
          <div class="relative flex items-center">
            <Search
              aria-hidden="true"
              class="taste-muted pointer-events-none absolute inset-s-3 h-3.5 w-3.5"
            />
            <input
              v-model="artistSearchQuery"
              type="search"
              placeholder="جستجوی هنرمند برای افزودن..."
              class="taste-input min-h-9 w-full rounded-xl py-1.5 ps-9 pe-3 text-xs outline-none"
            />
          </div>
          <div v-if="filteredArtistChoices.length > 0" class="flex flex-wrap gap-1.5">
            <button
              v-for="artist in filteredArtistChoices"
              :key="String(artist.id)"
              type="button"
              class="taste-add-chip inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-xs font-medium"
              @click="addArtist(String(artist.id))"
            >
              <Plus aria-hidden="true" class="h-3 w-3" />
              <span>{{ artist.name }}</span>
            </button>
          </div>
          <p v-else class="taste-muted text-xs">مورد جدیدی پیدا نشد.</p>
        </div>
      </div>

      <!-- Genres -->
      <div class="taste-subcard space-y-3 rounded-2xl p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <Disc3 aria-hidden="true" class="taste-accent h-4 w-4" />
            <h4 class="taste-title text-sm font-bold">سبک‌های موسیقی</h4>
            <span class="taste-count rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums">
              {{ toPersianDigits(selectedGenreIds.length) }}
            </span>
          </div>

          <button
            type="button"
            class="taste-mini-btn inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-xs font-semibold"
            @click="openOnboarding('genres')"
          >
            <Pencil aria-hidden="true" class="h-3 w-3" />
            <span>ویرایش سبک‌ها</span>
          </button>
        </div>

        <div v-if="displayGenres.length > 0" class="flex flex-wrap gap-2">
          <span
            v-for="genre in displayGenres"
            :key="genre.id"
            class="taste-chip inline-flex items-center rounded-full px-3 py-1 text-xs font-medium"
          >
            {{ genre.label }}
          </span>
        </div>
        <p v-else class="taste-muted text-xs">
          سبکی انتخاب نشده است. برای پیشنهادهای دقیق‌تر سبک‌های محبوبت را انتخاب کن.
        </p>
      </div>

      <!-- Discovery Style -->
      <fieldset class="space-y-2.5">
        <legend class="taste-label flex items-center gap-1.5 text-xs font-bold">
          <Compass aria-hidden="true" class="taste-accent h-4 w-4" />
          <span>سبک کشف موسیقی</span>
        </legend>
        <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <button
            v-for="opt in DISCOVERY_STYLE_OPTIONS"
            :key="opt.key"
            type="button"
            :aria-pressed="prefs.discovery_style === opt.key"
            class="taste-style-card flex cursor-pointer flex-col items-start rounded-2xl p-3.5 text-start transition-all"
            :class="{ 'is-selected': prefs.discovery_style === opt.key }"
            @click="prefs.discovery_style = opt.key"
          >
            <div class="flex w-full items-center justify-between gap-2">
              <span class="taste-title text-sm font-bold">{{ opt.label }}</span>
              <span class="taste-radio" :class="{ 'is-checked': prefs.discovery_style === opt.key }">
                <Check
                  v-if="prefs.discovery_style === opt.key"
                  aria-hidden="true"
                  class="h-2.5 w-2.5"
                  :stroke-width="3.2"
                />
              </span>
            </div>
            <p class="taste-muted mt-1 text-[11px] leading-5">{{ opt.description }}</p>
          </button>
        </div>
      </fieldset>

      <!-- Languages -->
      <fieldset class="space-y-2.5">
        <legend class="taste-label flex items-center gap-1.5 text-xs font-bold">
          <Globe aria-hidden="true" class="taste-accent h-4 w-4" />
          <span>زبان آثار پیشنهادی</span>
        </legend>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="lang in LANGUAGE_OPTIONS"
            :key="lang.key"
            type="button"
            :aria-pressed="isLanguageSelected(lang.key)"
            class="taste-lang-chip inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-xs font-semibold"
            :class="{ 'is-selected': isLanguageSelected(lang.key) }"
            @click="toggleLanguage(lang.key)"
          >
            <Check
              v-if="isLanguageSelected(lang.key)"
              aria-hidden="true"
              class="h-3.5 w-3.5"
              :stroke-width="3"
            />
            <span>{{ lang.label }}</span>
          </button>
        </div>
      </fieldset>

      <!-- Toggles -->
      <div class="taste-toggles divide-y rounded-2xl px-4">
        <div class="flex items-center justify-between gap-4 py-3.5">
          <div class="min-w-0">
            <p class="taste-title text-sm font-semibold">آثار جدید</p>
            <p class="taste-muted mt-0.5 text-xs">
              اولویت‌دادن به آهنگ‌ها و آلبوم‌های تازه‌منتشرشده در پیشنهادها
            </p>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="prefs.new_releases"
            aria-label="آثار جدید"
            class="toggle-switch shrink-0"
            :class="{ 'is-on': prefs.new_releases }"
            @click="prefs.new_releases = !prefs.new_releases"
          >
            <span class="toggle-thumb" />
          </button>
        </div>

        <div class="flex items-center justify-between gap-4 py-3.5">
          <div class="min-w-0">
            <p class="taste-title text-sm font-semibold">محتوای صریح</p>
            <p class="taste-muted mt-0.5 text-xs">
              اجازه پیشنهاد و نمایش آثار دارای برچسب محتوای صریح
            </p>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="prefs.explicit_content"
            aria-label="محتوای صریح"
            class="toggle-switch shrink-0"
            :class="{ 'is-on': prefs.explicit_content }"
            @click="prefs.explicit_content = !prefs.explicit_content"
          >
            <span class="toggle-thumb" />
          </button>
        </div>
      </div>

      <!-- Actions -->
      <div class="taste-footer flex flex-col gap-3 border-t pt-5">
        <div class="flex flex-wrap items-center gap-3">
          <button
            type="button"
            :disabled="saving || resetting"
            class="taste-accent-btn inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-sm font-bold disabled:opacity-50 sm:min-h-10 sm:w-auto"
            @click="savePreferences"
          >
            <LoaderCircle
              v-if="saving"
              aria-hidden="true"
              class="h-4 w-4 motion-safe:animate-spin"
            />
            <span>{{ saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات سلیقه' }}</span>
          </button>

          <button
            type="button"
            :disabled="saving || resetting"
            class="taste-reset-btn inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-xs font-semibold disabled:opacity-50 sm:min-h-10 sm:w-auto"
            @click="resetDialogVisible = true"
          >
            <RotateCcw aria-hidden="true" class="h-3.5 w-3.5" />
            <span>بازنشانی تنظیمات سلیقه</span>
          </button>
        </div>

        <p class="taste-muted text-[11px] leading-5">
          بازنشانی تنظیمات سلیقه، تاریخچه پخش و علاقه‌مندی‌های شما را حذف نمی‌کند.
        </p>

        <p
          v-if="statusMessage"
          class="text-xs font-medium"
          :class="statusIsError ? 'taste-error' : 'taste-success'"
          :role="statusIsError ? 'alert' : undefined"
          aria-live="polite"
        >
          {{ statusMessage }}
        </p>
      </div>
    </div>

    <!-- Reset Confirmation Dialog -->
    <Dialog
      v-model:visible="resetDialogVisible"
      :modal="true"
      :draggable="false"
      :closable="!resetting"
      :style="{ maxWidth: '26.25rem', width: 'calc(100vw - 2rem)' }"
      :pt="{
        root: 'taste-dialog flex w-[calc(100vw-2rem)] max-w-[26.25rem] max-h-[85dvh] flex-col rounded-3xl overflow-hidden',
        header: 'taste-dialog-header shrink-0 border-b px-5 py-4',
        content: 'taste-dialog-content min-h-0 flex-1 overflow-y-auto p-5',
      }"
    >
      <template #header>
        <div dir="rtl" class="flex items-center gap-2.5">
          <div class="taste-dialog-icon flex h-9 w-9 items-center justify-center rounded-xl">
            <RotateCcw aria-hidden="true" class="h-4 w-4" />
          </div>
          <span class="taste-title text-sm font-bold">بازنشانی تنظیمات سلیقه</span>
        </div>
      </template>

      <div dir="rtl" class="space-y-5">
        <p class="taste-label text-sm leading-6">
          آیا مطمئن هستید؟ سبک‌ها، هنرمندان منتخب و تنظیمات کشف به حالت پیش‌فرض برمی‌گردند.
          <strong class="taste-title">تاریخچه پخش و لایک‌های شما حذف نخواهد شد.</strong>
        </p>

        <div class="flex items-center justify-end gap-2.5">
          <button
            type="button"
            :disabled="resetting"
            class="taste-ghost-btn min-h-10 cursor-pointer rounded-full px-4 text-xs font-semibold disabled:opacity-50"
            @click="resetDialogVisible = false"
          >
            انصراف
          </button>
          <button
            type="button"
            :disabled="resetting"
            class="taste-danger-solid min-h-10 cursor-pointer rounded-full px-5 text-xs font-bold disabled:opacity-50"
            @click="handleResetConfirmed"
          >
            {{ resetting ? 'در حال بازنشانی...' : 'تأیید بازنشانی' }}
          </button>
        </div>
      </div>
    </Dialog>
  </div>
</template>

<style scoped>
.taste-panel {
  background: color-mix(in srgb, var(--surface-1) 86%, transparent);
  backdrop-filter: blur(18px);
  border: 1px solid var(--border-subtle);
  box-shadow: var(--shadow-card);
}

.taste-icon {
  background: var(--accent-subtle);
  color: var(--accent);
}

.taste-title {
  color: var(--text-primary);
}

.taste-label {
  color: var(--text-secondary);
}

.taste-muted {
  color: var(--text-tertiary);
}

.taste-accent {
  color: var(--accent);
}

.taste-count {
  background: var(--accent-subtle);
  color: var(--accent);
}

.taste-subcard {
  background: var(--surface-2);
  border: 1px solid var(--border-subtle);
}

.taste-ghost-btn,
.taste-mini-btn {
  background: var(--surface-2);
  border: 1px solid var(--border-default);
  color: var(--text-primary);
  transition:
    background-color 160ms ease,
    border-color 160ms ease;
}

.taste-ghost-btn:hover,
.taste-mini-btn:hover {
  background: var(--surface-hover);
  border-color: var(--border-strong);
}

.taste-chip {
  background: var(--surface-elevated);
  border: 1px solid var(--border-default);
  color: var(--text-primary);
}

.taste-chip-remove {
  color: var(--text-tertiary);
  transition:
    background-color 150ms ease,
    color 150ms ease;
}

.taste-chip-remove:hover {
  background: var(--danger-subtle);
  color: var(--danger);
}

.taste-picker {
  border-color: var(--border-subtle);
}

.taste-input {
  background: var(--surface-elevated);
  border: 1px solid var(--border-default);
  color: var(--text-primary);
}

.taste-input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--accent-subtle);
}

.taste-add-chip {
  background: var(--surface-elevated);
  border: 1px dashed var(--border-strong);
  color: var(--text-secondary);
  transition:
    border-color 150ms ease,
    color 150ms ease,
    background-color 150ms ease;
}

.taste-add-chip:hover {
  border-style: solid;
  border-color: var(--accent);
  background: var(--accent-subtle);
  color: var(--accent);
}

.taste-style-card {
  background: var(--surface-2);
  border: 1px solid var(--border-default);
}

.taste-style-card:hover {
  border-color: color-mix(in srgb, var(--accent) 45%, var(--border-default));
}

.taste-style-card.is-selected {
  background: var(--accent-subtle);
  border-color: var(--accent);
}

.taste-radio {
  display: inline-grid;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 9999px;
  border: 1.5px solid var(--border-strong);
  color: var(--accent-text);
}

.taste-radio.is-checked {
  background: var(--accent);
  border-color: var(--accent);
}

.taste-lang-chip {
  background: var(--surface-2);
  border: 1px solid var(--border-default);
  color: var(--text-secondary);
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease;
}

.taste-lang-chip.is-selected {
  background: var(--accent-subtle);
  border-color: var(--accent);
  color: var(--accent);
}

.taste-toggles {
  background: var(--surface-2);
  border: 1px solid var(--border-subtle);
}

.taste-toggles > * {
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

.taste-footer {
  border-color: var(--border-subtle);
}

.taste-accent-btn {
  background: var(--accent);
  color: var(--accent-text);
  transition:
    background-color 160ms ease,
    transform 120ms ease;
}

.taste-accent-btn:hover:not(:disabled) {
  background: var(--accent-hover);
}

.taste-reset-btn {
  background: transparent;
  border: 1px solid color-mix(in srgb, var(--danger) 34%, transparent);
  color: var(--danger);
  transition:
    background-color 160ms ease,
    border-color 160ms ease;
}

.taste-reset-btn:hover:not(:disabled) {
  background: var(--danger-subtle);
  border-color: var(--danger);
}

.taste-success {
  color: var(--success);
}

.taste-error {
  color: var(--danger);
}

.taste-dialog-icon {
  background: var(--danger-subtle);
  color: var(--danger);
}

.taste-danger-solid {
  background: var(--danger);
  color: #ffffff;
}

.taste-danger-solid:hover:not(:disabled) {
  background: var(--danger-hover);
}

:deep(.taste-dialog) {
  background: var(--surface-dialog);
  border: 1px solid var(--border-default);
  box-shadow: var(--shadow-dialog);
}

:deep(.taste-dialog-header) {
  background: transparent;
  border-color: var(--border-subtle);
}

:deep(.taste-dialog-content) {
  background: transparent;
}

.taste-ghost-btn:focus-visible,
.taste-mini-btn:focus-visible,
.taste-chip-remove:focus-visible,
.taste-add-chip:focus-visible,
.taste-style-card:focus-visible,
.taste-lang-chip:focus-visible,
.toggle-switch:focus-visible,
.taste-accent-btn:focus-visible,
.taste-reset-btn:focus-visible,
.taste-danger-solid:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .taste-ghost-btn,
  .taste-mini-btn,
  .taste-chip-remove,
  .taste-add-chip,
  .taste-lang-chip,
  .toggle-switch,
  .toggle-thumb,
  .taste-accent-btn,
  .taste-reset-btn {
    transition: none;
  }
}
</style>
