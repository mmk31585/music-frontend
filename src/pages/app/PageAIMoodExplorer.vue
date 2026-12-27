<template>
  <AppPageContainer>
    <div dir="rtl" class="relative mx-auto min-h-screen w-full pb-28">
      <!-- Ambient Mood Glow -->
      <div class="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          class="absolute -inset-e-1/4 -top-1/3 h-125 w-125 rounded-full opacity-20 blur-3xl transition-colors duration-700"
          :class="moodSpotClass"
        />
        <div
          class="absolute -inset-s-1/4 -bottom-1/3 h-100 w-100 rounded-full opacity-15 blur-3xl transition-colors duration-700"
          :class="moodSpotClass2"
        />
      </div>

      <div class="relative z-10 py-5 sm:py-7">
        <!-- Header -->
        <header class="mb-6 space-y-2 text-start">
          <span
            class="bg-accent-subtle text-accent inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
          >
            <Sparkles class="h-3.5 w-3.5" aria-hidden="true" />
            <span>MUSE Context Intelligence</span>
          </span>
          <h1 class="text-primary text-2xl font-black tracking-tight sm:text-3xl md:text-4xl">
            الان به چه موسیقی‌ای نیاز داری؟
          </h1>
          <p class="text-secondary max-w-2xl text-xs leading-relaxed sm:text-sm">
            بنویس الان چه حسی داری یا چه کاری می‌کنی — یا یکی از حال‌وهواهای پایین را انتخاب کن تا میکس مخصوص همین لحظه (جدا از سلیقه همیشگی) آماده شود.
          </p>
        </header>

        <!-- Natural-Language Context Input -->
        <form
          class="bg-surface-1/80 border-border-subtle mb-6 rounded-2xl border p-3 shadow-lg backdrop-blur-md sm:p-4"
          @submit.prevent="submitPrompt()"
        >
          <div class="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <input
              v-model="promptInput"
              type="text"
              placeholder="مثلاً: خسته‌ام، غمگین نباشه و تکراری نباشه، یه چیزی برای رانندگی شبانه..."
              class="bg-surface-2/80 text-primary placeholder:text-tertiary focus:ring-accent/40 min-h-11 flex-1 rounded-xl border border-white/5 px-4 text-xs outline-none focus:ring-2 sm:text-sm"
            />
            <button
              type="submit"
              :disabled="!promptInput.trim() || loading"
              class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              <Sparkles class="h-4 w-4" aria-hidden="true" />
              <span>ساخت میکس</span>
            </button>
          </div>
          <div class="mt-3 flex flex-wrap items-center gap-1.5">
            <button
              v-for="quick in quickPrompts"
              :key="quick"
              type="button"
              class="bg-surface-2/80 text-secondary hover:bg-accent-subtle hover:text-accent cursor-pointer rounded-full px-3 py-1 text-[11px] font-medium transition-colors"
              @click="applyQuickPrompt(quick)"
            >
              {{ quick }}
            </button>
          </div>
          <div v-if="activePromptLabel && contextTags.length" class="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/5 pt-2.5">
            <span class="text-tertiary text-[11px]">برداشت لحظه‌ای:</span>
            <span
              v-for="tag in contextTags"
              :key="tag"
              class="bg-accent-subtle text-accent rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
            >
              {{ tag }}
            </span>
          </div>
        </form>

        <!-- Mood Grid -->
        <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-5">
          <button
            v-for="mood in moodMetaList"
            :key="mood.value"
            type="button"
            class="group bg-surface-1/70 hover:bg-surface-2 relative cursor-pointer overflow-hidden rounded-2xl p-4 text-center transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98]"
            :class="[
              selectedMood === mood.value
                ? moodSelectedClass(mood.value)
                : 'border border-transparent hover:-translate-y-0.5',
            ]"
            @click="toggleMood(mood.value)"
          >
            <div
              class="pointer-events-none absolute inset-0 bg-linear-to-br opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              :class="mood.gradient"
            />
            <div class="relative flex flex-col items-center">
              <div
                class="mb-2.5 flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105"
                :class="
                  selectedMood === mood.value
                    ? mood.activeIconBg
                    : 'bg-surface-2 text-tertiary group-hover:text-primary'
                "
              >
                <component :is="mood.icon" class="h-5 w-5" aria-hidden="true" />
              </div>
              <span
                class="text-sm font-bold transition-colors"
                :class="selectedMood === mood.value ? 'text-primary' : 'text-secondary group-hover:text-primary'"
              >
                {{ mood.label }}
              </span>
              <p class="text-tertiary mt-1 text-[11px] leading-relaxed">
                {{ mood.description }}
              </p>
            </div>
          </button>
        </div>

        <!-- Results Section -->
        <section class="mt-8">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <h2 class="text-primary text-base font-bold sm:text-lg">
                <template v-if="activePromptLabel">
                  میکس برای «<span class="text-accent">{{ activePromptLabel }}</span>»
                </template>
                <template v-else-if="selectedMood && activeMoodMeta">
                  آهنگ‌های
                  <span :class="activeMoodMeta.textClass">{{ activeMoodMeta.label }}</span>
                </template>
                <template v-else>یک حال‌وهوا را انتخاب کنید یا نیازتان را بنویسید</template>
              </h2>
              <span
                v-if="tracks.length && (selectedMood || activePromptLabel)"
                class="bg-surface-2 text-tertiary rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums"
              >
                {{ toPersianDigits(tracks.length) }} آهنگ
              </span>
            </div>

            <div v-if="tracks.length && (selectedMood || activePromptLabel) && !loading" class="flex items-center gap-2">
              <button
                type="button"
                class="bg-accent text-accent-text hover:bg-accent-hover inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-bold transition active:scale-[0.98]"
                @click="playTrack(0)"
              >
                <Play class="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>پخش همه</span>
              </button>
              <button
                v-if="tracks.length > 1"
                type="button"
                class="bg-surface-2 text-primary hover:bg-surface-active inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition active:scale-[0.98]"
                @click="shuffleAndPlay"
              >
                <Shuffle class="h-3.5 w-3.5" aria-hidden="true" />
                <span>پخش تصادفی</span>
              </button>
            </div>
          </div>

          <!-- Loading state -->
          <div v-if="loading" class="space-y-2">
            <div
              v-for="i in 6"
              :key="i"
              class="bg-surface-1/70 flex animate-pulse items-center gap-3 rounded-xl px-4 py-3 motion-reduce:animate-none"
            >
              <div class="bg-surface-active h-11 w-11 shrink-0 rounded-lg" />
              <div class="flex-1 space-y-2">
                <div class="bg-surface-active h-3.5 w-1/3 rounded" />
                <div class="bg-surface-hover h-2.5 w-1/4 rounded" />
              </div>
              <div class="bg-surface-hover h-3 w-10 rounded" />
            </div>
          </div>

          <!-- Track list -->
          <div
            v-else-if="tracks.length"
            class="bg-surface-1/60 divide-border-subtle divide-y overflow-hidden rounded-2xl"
          >
            <div
              v-for="(track, index) in tracks"
              :key="track.id"
              role="button"
              tabindex="0"
              class="group hover:bg-surface-hover/70 flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
              :class="{ 'bg-accent-subtle/40': isCurrentTrack(track.id) }"
              @click="playTrack(index)"
              @contextmenu.prevent="openContextMenu($event, track)"
              @keydown.enter="playTrack(index)"
              @keydown.space.prevent="playTrack(index)"
            >
              <!-- Number / Playing icon -->
              <span class="flex w-6 shrink-0 items-center justify-center">
                <Pause
                  v-if="isCurrentTrack(track.id) && player.isPlaying.value"
                  aria-hidden="true"
                  class="text-accent h-4 w-4"
                />
                <template v-else>
                  <span
                    class="text-tertiary text-xs font-semibold tabular-nums group-hover:hidden"
                    :class="{ 'text-accent': isCurrentTrack(track.id) }"
                  >
                    {{ toPersianDigits(index + 1) }}
                  </span>
                  <Play aria-hidden="true" class="text-primary hidden h-4 w-4 group-hover:block" />
                </template>
              </span>

              <!-- Cover -->
              <div class="bg-surface-2 relative h-11 w-11 shrink-0 overflow-hidden rounded-lg">
                <img
                  v-if="track.cover_url"
                  :src="track.cover_url"
                  :alt="track.title"
                  loading="lazy"
                  class="h-full w-full object-cover"
                  @error="onImgError"
                />
                <div v-else class="flex h-full w-full items-center justify-center">
                  <Music aria-hidden="true" class="text-tertiary h-4 w-4" />
                </div>
              </div>

              <!-- Info -->
              <div class="min-w-0 flex-1 text-start">
                <p
                  class="truncate text-sm font-semibold"
                  :class="isCurrentTrack(track.id) ? 'text-accent' : 'text-primary'"
                >
                  {{ track.title }}
                </p>
                <p class="text-tertiary mt-0.5 truncate text-xs">
                  {{ track.artist_name || 'هنرمند ناشناس' }}
                  <template v-if="track.album_title"> · {{ track.album_title }}</template>
                </p>
              </div>

              <!-- Genre chip -->
              <span
                v-if="track.genre"
                class="bg-surface-2 text-secondary hidden rounded-full px-2.5 py-0.5 text-[11px] font-medium sm:inline-block"
              >
                {{ track.genre }}
              </span>

              <!-- Duration -->
              <span class="text-tertiary shrink-0 text-xs tabular-nums">
                {{ track.duration_seconds > 0 ? formatTimePersian(track.duration_seconds) : '—' }}
              </span>
            </div>
          </div>

          <!-- Empty / Pick a mood state -->
          <div
            v-else-if="!selectedMood && !activePromptLabel"
            class="bg-surface-1/60 flex flex-col items-center gap-3 rounded-2xl px-6 py-16 text-center"
          >
            <div class="bg-accent-subtle text-accent flex h-14 w-14 items-center justify-center rounded-2xl">
              <Heart aria-hidden="true" class="h-6 w-6" />
            </div>
            <h3 class="text-primary text-base font-bold sm:text-lg">الان چه حسی دارید؟</h3>
            <p class="text-secondary max-w-sm text-xs leading-relaxed sm:text-sm">
              یکی از حال‌وهواهای بالا را انتخاب کنید تا آهنگ‌های متناسب با آن نمایش داده شود.
            </p>
          </div>

          <!-- No results state -->
          <div
            v-else
            class="bg-surface-1/60 flex flex-col items-center gap-3 rounded-2xl px-6 py-16 text-center"
          >
            <div class="bg-surface-2 text-tertiary flex h-14 w-14 items-center justify-center rounded-2xl">
              <Inbox aria-hidden="true" class="h-6 w-6" />
            </div>
            <h3 class="text-primary text-base font-bold sm:text-lg">آهنگی پیدا نشد</h3>
            <p class="text-secondary max-w-sm text-xs leading-relaxed sm:text-sm">
              در حال حاضر آهنگی برای این حال‌وهوا ثبت نشده است. حال‌وهوای دیگری را امتحان کنید.
            </p>
          </div>
        </section>
      </div>

      <ContextMenu
        v-model:visible="menuVisible"
        :sections="sections"
        :header="header"
        :accent-color="accentColor"
        :position="{ x: menuX, y: menuY }"
      />
    </div>
  </AppPageContainer>
</template>

<script setup lang="ts">
import {
  Brain,
  CloudRain,
  Coffee,
  Flame,
  Headphones,
  Heart,
  Inbox,
  Moon,
  Music,
  Pause,
  Play,
  Shuffle,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-vue-next'
import { useToast } from 'primevue/usetoast'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { TrackContextItem } from '@/composables/useTrackContextMenu'
import type { PlaybackTrackInput } from '@/factories/playbackTrack'

import AppPageContainer from '@/components/common/AppPageContainer.vue'
import ContextMenu from '@/components/common/ContextMenu.vue'
import { usePlayer } from '@/composables/player'
import { useTrackContextMenu } from '@/composables/useTrackContextMenu'
import { mapToPlaybackTracks } from '@/factories/playbackTrack'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { useHomeApi } from '@/services/api/home'
import { useRecommendationsApi } from '@/services/api/recommendation'
import { normalizeMediaUrl, onImgError } from '@/utils/helpers'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

interface MoodMeta {
  activeIconBg: string
  description: string
  gradient: string
  icon: typeof Moon
  keywords: string[]
  label: string
  selectedClass: string
  spot1: string
  spot2: string
  textClass: string
  value: string
}

interface MoodTrackItem {
  album_title?: string
  artist_id?: null | string
  artist_name?: string
  audio_url?: null | string
  cover_url?: null | string
  duration_seconds: number
  genre?: string
  id: string
  title: string
}

const MOOD_META: MoodMeta[] = [
  {
    activeIconBg: 'bg-blue-500/20 text-blue-400',
    description: 'ریتم ملایم و دلنشین',
    gradient: 'from-blue-500/15 via-indigo-500/5 to-transparent',
    icon: Moon,
    keywords: ['آرام', 'ملایم', 'سنتی', 'کلاسیک', 'acoustic', 'ambient', 'calm', 'piano'],
    label: 'آرامش',
    selectedClass: 'border border-blue-400/50 bg-blue-500/10',
    spot1: 'bg-blue-500',
    spot2: 'bg-indigo-500',
    textClass: 'text-blue-400',
    value: 'calm',
  },
  {
    activeIconBg: 'bg-teal-500/20 text-teal-400',
    description: 'سبک، روان و بی‌دغدغه',
    gradient: 'from-teal-500/15 via-cyan-500/5 to-transparent',
    icon: Coffee,
    keywords: ['ریلکس', 'lo-fi', 'lofi', 'chill', 'jazz', 'soul', 'indie', 'آکوستیک'],
    label: 'ریلکس',
    selectedClass: 'border border-teal-400/50 bg-teal-500/10',
    spot1: 'bg-teal-500',
    spot2: 'bg-cyan-500',
    textClass: 'text-teal-400',
    value: 'chill',
  },
  {
    activeIconBg: 'bg-orange-500/20 text-orange-400',
    description: 'ریتم تند و پرهیجان',
    gradient: 'from-orange-500/15 via-red-500/5 to-transparent',
    icon: Flame,
    keywords: ['پاپ', 'الکترونیک', 'رقص', 'هیپ', 'رپ', 'pop', 'dance', 'electronic', 'hip'],
    label: 'پرانرژی',
    selectedClass: 'border border-orange-400/50 bg-orange-500/10',
    spot1: 'bg-orange-500',
    spot2: 'bg-red-500',
    textClass: 'text-orange-400',
    value: 'energetic',
  },
  {
    activeIconBg: 'bg-emerald-500/20 text-emerald-400',
    description: 'مناسب کار و مطالعه',
    gradient: 'from-emerald-500/15 via-green-500/5 to-transparent',
    icon: Brain,
    keywords: ['بی‌کلام', 'کلاسیک', 'پیانو', 'instrumental', 'classical', 'ambient', 'soundtrack'],
    label: 'تمرکز',
    selectedClass: 'border border-emerald-400/50 bg-emerald-500/10',
    spot1: 'bg-emerald-500',
    spot2: 'bg-green-500',
    textClass: 'text-emerald-400',
    value: 'focus',
  },
  {
    activeIconBg: 'bg-amber-500/20 text-amber-400',
    description: 'حس مثبت و سرزنده',
    gradient: 'from-amber-500/15 via-yellow-500/5 to-transparent',
    icon: Sun,
    keywords: ['شاد', 'پاپ', 'pop', 'funk', 'disco', 'dance', 'upbeat'],
    label: 'شاد',
    selectedClass: 'border border-amber-400/50 bg-amber-500/10',
    spot1: 'bg-amber-500',
    spot2: 'bg-yellow-500',
    textClass: 'text-amber-400',
    value: 'happy',
  },
  {
    activeIconBg: 'bg-rose-500/20 text-rose-400',
    description: 'گرم، احساسی و صمیمی',
    gradient: 'from-rose-500/15 via-pink-500/5 to-transparent',
    icon: Heart,
    keywords: ['عاشقانه', 'احساسی', 'پاپ', 'r&b', 'soul', 'ballad', 'love'],
    label: 'عاشقانه',
    selectedClass: 'border border-rose-400/50 bg-rose-500/10',
    spot1: 'bg-rose-500',
    spot2: 'bg-pink-500',
    textClass: 'text-rose-400',
    value: 'romantic',
  },
  {
    activeIconBg: 'bg-indigo-500/20 text-indigo-400',
    description: 'ملودی‌های عمیق و آرام',
    gradient: 'from-indigo-500/15 via-violet-500/5 to-transparent',
    icon: CloudRain,
    keywords: ['غمگین', 'احساسی', 'سنتی', 'راک', 'ballad', 'indie', 'acoustic'],
    label: 'احساسی',
    selectedClass: 'border border-indigo-400/50 bg-indigo-500/10',
    spot1: 'bg-indigo-500',
    spot2: 'bg-violet-500',
    textClass: 'text-indigo-400',
    value: 'sad',
  },
  {
    activeIconBg: 'bg-purple-500/20 text-purple-400',
    description: 'ریتم کوبنده و انگیزه‌بخش',
    gradient: 'from-purple-500/15 via-fuchsia-500/5 to-transparent',
    icon: Sparkles,
    keywords: ['رپ', 'هیپ هاپ', 'راک', 'hip hop', 'rap', 'rock', 'trap'],
    label: 'پرقدرت',
    selectedClass: 'border border-purple-400/50 bg-purple-500/10',
    spot1: 'bg-purple-500',
    spot2: 'bg-fuchsia-500',
    textClass: 'text-purple-400',
    value: 'confident',
  },
  {
    activeIconBg: 'bg-red-500/20 text-red-400',
    description: 'پرشور، حماسی و پرتنش',
    gradient: 'from-red-500/15 via-orange-500/5 to-transparent',
    icon: Zap,
    keywords: ['راک', 'متال', 'رپ', 'الکترونیک', 'rock', 'metal', 'electronic'],
    label: 'حماسی',
    selectedClass: 'border border-red-400/50 bg-red-500/10',
    spot1: 'bg-red-500',
    spot2: 'bg-orange-600',
    textClass: 'text-red-400',
    value: 'intense',
  },
  {
    activeIconBg: 'bg-slate-400/20 text-slate-300',
    description: 'صداهای لطیف و آرام‌بخش',
    gradient: 'from-slate-400/15 via-blue-500/5 to-transparent',
    icon: Moon,
    keywords: ['آرام', 'بی‌کلام', 'پیانو', 'ambient', 'sleep', 'piano', 'classical'],
    label: 'خواب آرام',
    selectedClass: 'border border-slate-400/50 bg-slate-400/10',
    spot1: 'bg-slate-400',
    spot2: 'bg-blue-500',
    textClass: 'text-slate-300',
    value: 'sleep',
  },
]

const homeApi = useHomeApi()
const recoApi = useRecommendationsApi()
const tracksApi = useTracksApi()
const player = usePlayer()
const route = useRoute()
const router = useRouter()
const toast = useToast()

const selectedMood = ref('')
const promptInput = ref('')
const activePromptLabel = ref('')
const contextTags = ref<string[]>([])
const loading = ref(false)
const tracks = ref<MoodTrackItem[]>([])

const quickPrompts = [
  'رانندگی شبانه اتمسفریک',
  'آرام بدون غم',
  'تمرکز و مطالعه بی‌کلام',
  'یه چیز متفاوت و جدید',
]

const moodMetaList = MOOD_META
const validMoods = new Set(MOOD_META.map((m) => m.value))
let moodRequestId = 0

const activeMoodMeta = computed(() => MOOD_META.find((m) => m.value === selectedMood.value) ?? null)
const moodSpotClass = computed(() => activeMoodMeta.value?.spot1 ?? 'bg-transparent')
const moodSpotClass2 = computed(() => activeMoodMeta.value?.spot2 ?? 'bg-transparent')

function isCurrentTrack(id: string): boolean {
  return player.currentTrack.value?.id === String(id)
}

function extractContextTags(prompt: string): { moodValue: string; tags: string[] } {
  const text = prompt.toLowerCase()
  const tags: string[] = []
  let moodValue = 'chill'
  if (/رانندگی شب|night drive|جاده شب/.test(text)) {
    tags.push('رانندگی شبانه', 'اتمسفریک')
    moodValue = 'chill'
  } else if (/مطالعه|درس|تمرکز|study|focus|بی‌کلام|بی کلام/.test(text)) {
    tags.push('تمرکز', 'آرام و بی‌حاشیه')
    moodValue = 'focus'
  } else if (/ورزش|پرانرژی|انرژی|workout|energy/.test(text)) {
    tags.push('پرانرژی', 'ریتم بالا')
    moodValue = 'energetic'
  } else if (/خواب|خسته|استراحت|tired|relax|sleep/.test(text)) {
    tags.push('آرامش', 'ریست ذهنی')
    moodValue = 'calm'
  }
  if (/غمگین نباش|بدون غم|not sad|no sad/.test(text)) {
    tags.push('بدون غم')
  }
  if (/تکراری نباش|جدید|متفاوت|new|different|fresh/.test(text)) {
    tags.push('کشف تازه')
  }
  if (!tags.length) tags.push('متناسب با لحظه شما')
  return { moodValue, tags }
}

async function applyQuickPrompt(prompt: string) {
  promptInput.value = prompt
  await submitPrompt()
}

async function submitPrompt() {
  const cleaned = promptInput.value.trim()
  if (!cleaned) return
  const parsed = extractContextTags(cleaned)
  activePromptLabel.value = cleaned
  contextTags.value = parsed.tags
  void router.replace({ query: { ...route.query, mood: undefined, prompt: cleaned } })
  await loadMood(parsed.moodValue, true)
}

async function loadMood(moodValue: string, isPrompt = false) {
  const requestId = ++moodRequestId
  selectedMood.value = moodValue
  if (!isPrompt) {
    activePromptLabel.value = ''
    contextTags.value = []
  }
  loading.value = true

  try {
    const [popularRes, newRes, bestRes, randomRes] = await Promise.allSettled([
      homeApi.getPopular({ limit: 30 }),
      homeApi.getNewReleases({ limit: 30 }),
      recoApi.getBest({ limit: 30 }),
      tracksApi.getRandomTracks({ limit: 30 }),
    ])
    if (requestId !== moodRequestId) return

    const pool = new Map<string, MoodTrackItem>()
    const addItems = (items: undefined | unknown[]) => {
      if (!Array.isArray(items)) return
      for (const raw of items) {
        if (!raw || typeof raw !== 'object') continue
        const normalized = normalizeCandidate(raw as Record<string, unknown>)
        if (normalized && !pool.has(normalized.id)) {
          pool.set(normalized.id, normalized)
        }
      }
    }

    if (randomRes.status === 'fulfilled') addItems(Array.isArray(randomRes.value) ? randomRes.value : [])
    if (popularRes.status === 'fulfilled') addItems(popularRes.value?.items)
    if (newRes.status === 'fulfilled') addItems(newRes.value?.items)
    if (bestRes.status === 'fulfilled') addItems(bestRes.value?.items)

    const moodIdx = MOOD_META.findIndex((m) => m.value === moodValue)
    const meta = MOOD_META[moodIdx]
    const allTracks = Array.from(pool.values())

    if (meta) {
      allTracks.sort((a, b) => scoreTrackForMood(b, meta, moodIdx) - scoreTrackForMood(a, meta, moodIdx))
    }

    // Mix familiar top matches with random discovery tracks when prompt asks for something fresh
    if (isPrompt && contextTags.value.includes('کشف تازه')) {
      for (let i = allTracks.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[allTracks[i], allTracks[j]] = [allTracks[j]!, allTracks[i]!]
      }
    }

    tracks.value = allTracks.slice(0, 30)
  } catch {
    if (requestId !== moodRequestId) return
    toast.add({ life: 2500, severity: 'error', summary: 'بارگذاری آهنگ‌های این حال‌وهوا ناموفق بود' })
    tracks.value = []
  } finally {
    if (requestId === moodRequestId) {
      loading.value = false
    }
  }
}

function moodSelectedClass(mood: string): string {
  return MOOD_META.find((m) => m.value === mood)?.selectedClass ?? 'border border-accent/50 bg-accent-subtle'
}

function normalizeCandidate(raw: Record<string, unknown>): MoodTrackItem | null {
  const id = String(raw.id ?? raw.track_id ?? '').trim()
  const title = String(raw.title ?? raw.track_title ?? '').trim()
  if (!id || !title) return null

  const rawCover =
    (raw.cover_url as string | undefined) ??
    (raw.cover_large as string | undefined) ??
    (raw.cover_medium as string | undefined) ??
    (raw.cover_small as string | undefined) ??
    null
  const durMs = Number(raw.duration_ms ?? 0)
  const durSec = Number(raw.duration_seconds ?? raw.duration ?? (durMs > 0 ? durMs / 1000 : 0))

  return {
    album_title: raw.album_title ? String(raw.album_title) : undefined,
    artist_id: raw.artist_id ? String(raw.artist_id) : null,
    artist_name: raw.artist_name ? String(raw.artist_name) : undefined,
    audio_url: raw.audio_url ? String(raw.audio_url) : null,
    cover_url: rawCover ? normalizeMediaUrl(rawCover) : null,
    duration_seconds: Number.isFinite(durSec) && durSec > 0 ? Math.round(durSec) : 0,
    genre: raw.genre ? String(raw.genre) : undefined,
    id,
    title,
  }
}

function parseMoodQuery(raw: unknown): string {
  const candidate =
    typeof raw === 'string'
      ? raw.trim().toLowerCase()
      : Array.isArray(raw) && typeof raw[0] === 'string'
        ? raw[0].trim().toLowerCase()
        : ''
  return validMoods.has(candidate) ? candidate : ''
}

function playTrack(index: number) {
  if (!tracks.value.length) return
  const target = tracks.value[index]
  if (target && isCurrentTrack(target.id)) {
    void player.toggleTrack(mapToPlaybackTracks([target as unknown as PlaybackTrackInput])[0]!)
    return
  }
  const queue = mapToPlaybackTracks(tracks.value as unknown as PlaybackTrackInput[])
  void player.setQueueAndPlay(queue, index)
}

function scoreTrackForMood(track: MoodTrackItem, mood: MoodMeta, seedIndex: number): number {
  const haystack = `${track.title} ${track.artist_name ?? ''} ${track.album_title ?? ''} ${track.genre ?? ''}`.toLowerCase()
  let score = 0
  for (const kw of mood.keywords) {
    if (haystack.includes(kw.toLowerCase())) {
      score += 10
    }
  }
  // Deterministic rotation per mood so each mood surfaces a distinct mix even when genres are sparse
  const hash = (track.id.charCodeAt(0) + track.id.charCodeAt(track.id.length - 1) + seedIndex * 7) % 13
  return score * 10 + hash
}

function shuffleAndPlay() {
  if (tracks.value.length === 0) return
  const shuffled = [...tracks.value]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!]
  }
  const queue = mapToPlaybackTracks(shuffled as unknown as PlaybackTrackInput[])
  void player.setQueueAndPlay(queue, 0)
}

async function toggleMood(mood: string) {
  if (selectedMood.value === mood) {
    moodRequestId++
    selectedMood.value = ''
    tracks.value = []
    loading.value = false
    void router.replace({ query: { ...route.query, mood: undefined } })
    return
  }
  void router.replace({ query: { ...route.query, mood } })
  await loadMood(mood)
}

watch(
  () => [route.query.mood, route.query.prompt] as const,
  ([rawMood, rawPrompt]) => {
    const prompt =
      typeof rawPrompt === 'string'
        ? rawPrompt.trim()
        : Array.isArray(rawPrompt) && typeof rawPrompt[0] === 'string'
          ? rawPrompt[0].trim()
          : ''
    if (prompt) {
      if (prompt !== activePromptLabel.value) {
        promptInput.value = prompt
        const parsed = extractContextTags(prompt)
        activePromptLabel.value = prompt
        contextTags.value = parsed.tags
        void loadMood(parsed.moodValue, true)
      }
      return
    }
    const mood = parseMoodQuery(rawMood)
    if (!mood) {
      if (selectedMood.value) {
        moodRequestId++
        selectedMood.value = ''
        activePromptLabel.value = ''
        contextTags.value = []
        tracks.value = []
        loading.value = false
      }
      return
    }
    if (mood !== selectedMood.value || activePromptLabel.value) {
      void loadMood(mood, false)
    }
  },
  { immediate: true },
)

// Context menu
const menuVisible = ref(false)
const menuX = ref(0)
const menuY = ref(0)
const contextTrack = ref<null | TrackContextItem>(null)

function openContextMenu(e: MouseEvent, track: MoodTrackItem) {
  menuX.value = e.clientX
  menuY.value = e.clientY
  contextTrack.value = track as unknown as TrackContextItem
  menuVisible.value = true
}

const { accentColor, header, sections } = useTrackContextMenu(computed(() => contextTrack.value))
</script>
