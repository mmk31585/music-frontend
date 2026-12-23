<template>
  <div dir="rtl" class="mx-auto w-full max-w-6xl px-3 pt-5 pb-32 sm:px-4 md:px-6 lg:px-8 lg:pt-6">
    <!-- Discover Weekly Hero -->
    <section
      class="border-border-subtle glass-panel relative overflow-hidden rounded-3xl border p-5 sm:p-7 md:p-9"
    >
      <div
        aria-hidden="true"
        class="pointer-events-none absolute -top-20 -inset-s-20 h-64 w-64 rounded-full bg-pink-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        class="pointer-events-none absolute -inset-e-20 -bottom-24 h-64 w-64 rounded-full bg-purple-500/15 blur-3xl"
      />

      <div class="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div class="flex items-start gap-4">
          <div
            class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-pink-500/15 text-pink-500 ring-1 ring-pink-500/25 sm:h-16 sm:w-16"
          >
            <Sparkles aria-hidden="true" class="h-7 w-7 sm:h-8 sm:w-8" />
          </div>

          <div class="min-w-0">
            <p class="text-xs font-bold text-pink-500">پیشنهاد شخصی‌سازی‌شده</p>
            <h1 class="text-primary mt-1 text-2xl font-black sm:text-3xl md:text-4xl">
              کشف هفتگی شما
            </h1>
            <p v-if="weekLabel" class="text-tertiary mt-1 text-xs font-medium">
              {{ weekLabel }}
            </p>
            <p class="text-secondary mt-1.5 max-w-xl text-xs leading-relaxed sm:text-sm">
              آهنگ‌هایی که بر اساس سلیقه و سابقه شنیداری شما انتخاب شده‌اند و هر هفته تازه‌سازی می‌شوند.
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            v-if="tracks.length > 0"
            type="button"
            class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-xs font-bold shadow-sm transition-transform duration-150 active:scale-95 motion-reduce:transition-none sm:text-sm"
            @click="playAll"
          >
            <Play aria-hidden="true" class="h-4 w-4 fill-current" />
            <span>پخش همه</span>
          </button>

          <button
            v-if="!isGuest"
            type="button"
            :disabled="loading"
            aria-label="بروزرسانی کشف هفتگی"
            class="border-border-default bg-surface-1/80 text-secondary hover:bg-surface-hover hover:text-primary inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition-colors disabled:opacity-50 motion-reduce:transition-none"
            @click="fetchDiscoverWeekly"
          >
            <RefreshCw
              aria-hidden="true"
              class="h-4 w-4"
              :class="{ 'animate-spin motion-reduce:animate-none': loading }"
            />
          </button>
        </div>
      </div>
    </section>

    <!-- Loading skeleton -->
    <div
      v-if="loading"
      class="mt-6 grid grid-cols-2 gap-4 sm:mt-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
    >
      <div v-for="i in 10" :key="i" class="space-y-2.5">
        <div class="bg-surface-active aspect-square animate-pulse rounded-2xl motion-reduce:animate-none" />
        <div class="bg-surface-active h-3.5 w-3/4 animate-pulse rounded motion-reduce:animate-none" />
        <div class="bg-surface-hover h-3 w-1/2 animate-pulse rounded motion-reduce:animate-none" />
      </div>
    </div>

    <!-- Guest state -->
    <div
      v-else-if="isGuest"
      class="glass-panel border-border-subtle mt-6 flex flex-col items-center gap-4 rounded-3xl border px-6 py-16 text-center sm:mt-8"
    >
      <div class="bg-surface-active text-tertiary flex h-16 w-16 items-center justify-center rounded-full">
        <UserCircle aria-hidden="true" class="h-8 w-8" />
      </div>
      <h2 class="text-primary text-xl font-bold">ورود به حساب کاربری</h2>
      <p class="text-secondary max-w-sm text-sm leading-relaxed">
        کشف هفتگی شخصی‌سازی‌شده فقط برای کاربران واردشده فعال است.
      </p>
      <div class="mt-2 flex flex-wrap items-center justify-center gap-3">
        <RouterLink
          :to="{ name: 'auth', query: { redirect: $route.fullPath } }"
          class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold transition-transform active:scale-95"
        >
          <LogIn aria-hidden="true" class="h-4 w-4" />
          <span>ورود به حساب</span>
        </RouterLink>
        <RouterLink
          to="/recommendations/popular"
          class="border-border-default bg-surface-1 text-primary hover:bg-surface-hover inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors"
        >
          <Play aria-hidden="true" class="h-4 w-4" />
          <span>مشاهده محبوب‌ترین‌ها</span>
        </RouterLink>
      </div>
    </div>

    <!-- Error state -->
    <div
      v-else-if="error"
      role="alert"
      class="glass-panel border-danger/25 bg-danger-subtle mt-6 flex flex-col items-center gap-3 rounded-3xl border px-6 py-14 text-center sm:mt-8"
    >
      <div class="bg-danger/15 text-danger flex h-14 w-14 items-center justify-center rounded-full">
        <AlertTriangle aria-hidden="true" class="h-6 w-6" />
      </div>
      <h2 class="text-primary text-lg font-bold">دریافت کشف هفتگی ناموفق بود</h2>
      <p class="text-secondary text-sm">{{ error }}</p>
      <button
        type="button"
        class="bg-accent text-accent-text hover:bg-accent-hover mt-2 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-bold transition-transform active:scale-95"
        @click="fetchDiscoverWeekly"
      >
        <RefreshCw aria-hidden="true" class="h-4 w-4" />
        <span>تلاش مجدد</span>
      </button>
    </div>

    <!-- Empty state -->
    <div
      v-else-if="tracks.length === 0"
      class="glass-panel border-border-subtle mt-6 flex flex-col items-center gap-4 rounded-3xl border px-6 py-16 text-center sm:mt-8"
    >
      <div class="bg-surface-active text-tertiary flex h-16 w-16 items-center justify-center rounded-full">
        <Sparkles aria-hidden="true" class="h-7 w-7" />
      </div>
      <h2 class="text-primary text-xl font-bold">هنوز داده کافی برای پیشنهاد وجود ندارد</h2>
      <p class="text-secondary max-w-sm text-sm leading-relaxed">
        چند آهنگ بیشتر گوش دهید یا هنرمندان موردعلاقه‌تان را دنبال کنید تا لیست هفتگی شما ساخته شود.
      </p>
      <RouterLink
        to="/recommendations/popular"
        class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold transition-transform active:scale-95"
      >
        <span>مرور محبوب‌ترین آهنگ‌ها</span>
      </RouterLink>
    </div>

    <!-- Track Grid -->
    <div v-else class="mt-6 sm:mt-8" aria-live="polite">
      <div class="text-tertiary mb-4 flex items-center gap-2 text-xs">
        <Info aria-hidden="true" class="h-4 w-4 shrink-0" />
        <span>برای مشاهده دلیل پیشنهاد هر آهنگ، نشانگر را روی آن نگه دارید.</span>
      </div>

      <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        <button
          v-for="(track, idx) in tracks"
          :key="track.id"
          type="button"
          class="group relative w-full cursor-pointer text-start"
          @click="play(idx)"
          @contextmenu.prevent="openContextMenu($event, track)"
        >
          <div
            class="bg-surface-active ring-border-subtle group-hover:ring-accent/40 relative mb-2.5 aspect-square overflow-hidden rounded-2xl shadow-sm ring-1 transition-all duration-200 motion-reduce:transition-none"
            :class="{ 'ring-accent! ring-2!': isCurrentTrack(track.id) }"
          >
            <img
              v-if="track.cover_url"
              :src="track.cover_url"
              :alt="track.title"
              loading="lazy"
              class="h-full w-full object-cover transition duration-300 group-hover:scale-105 motion-reduce:transition-none"
              @error="onImgError"
            />
            <div v-else class="text-tertiary flex h-full items-center justify-center">
              <Music aria-hidden="true" class="h-8 w-8" />
            </div>

            <div
              class="absolute inset-0 flex items-center justify-center bg-black/35 transition-opacity duration-200 motion-reduce:transition-none"
              :class="isCurrentTrack(track.id) ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'"
            >
              <div
                class="bg-accent text-accent-text flex h-11 w-11 items-center justify-center rounded-full shadow-lg"
              >
                <Pause
                  v-if="isCurrentTrack(track.id) && player.isPlaying"
                  aria-hidden="true"
                  class="h-5 w-5 fill-current"
                />
                <Play v-else aria-hidden="true" class="h-5 w-5 fill-current" />
              </div>
            </div>

            <span
              v-if="track.genre"
              class="absolute top-2 inset-e-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100"
            >
              {{ track.genre }}
            </span>
          </div>

          <p
            class="truncate text-sm font-semibold"
            :class="isCurrentTrack(track.id) ? 'text-accent' : 'text-primary'"
          >
            {{ track.title }}
          </p>
          <p class="text-secondary truncate text-xs">{{ track.artist_name || 'هنرمند ناشناس' }}</p>
          <p class="text-tertiary mt-0.5 truncate text-[11px]">
            {{ track.genre ? `بر اساس علاقه به ${track.genre}` : 'پیشنهاد هوشمند' }}
          </p>
        </button>
      </div>
    </div>

    <ContextMenu
      v-model:visible="menuVisible"
      :sections="sections"
      :header="header"
      :accent-color="accentColor"
      :position="{ x: menuX, y: menuY }"
    />
  </div>
</template>

<script setup lang="ts">
import {
  AlertTriangle,
  Info,
  LogIn,
  Music,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  UserCircle,
} from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'

import type { TrackContextItem } from '@/composables/useTrackContextMenu'
import type {
  DiscoverWeeklyPlaylistMeta,
  RecommendationTrack,
} from '@/services/api/recommendation'

import ContextMenu from '@/components/common/ContextMenu.vue'
import { useTrackContextMenu } from '@/composables/useTrackContextMenu'
import { mapToPlaybackTracks } from '@/factories/playbackTrack'
import { useRecommendationsApi } from '@/services/api/recommendation'
import { useUserAuthStore } from '@/stores'
import { usePlayerStore } from '@/stores/player'
import { onImgError } from '@/utils/helpers'

defineOptions({ name: 'PageRecommendationsForYou' })

const api = useRecommendationsApi()
const player = usePlayerStore()
const auth = useUserAuthStore()
const isGuest = computed(() => !auth.isAuthenticated)

const loading = ref(true)
const error = ref<null | string>(null)
const tracks = ref<RecommendationTrack[]>([])
const playlistMeta = ref<DiscoverWeeklyPlaylistMeta | null>(null)

// Fixed inverted condition bug: previously returned '' when week_of existed.
const weekLabel = computed(() => {
  const raw = playlistMeta.value?.week_of
  if (!raw) return ''
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return ''
  const end = new Date(d)
  end.setDate(end.getDate() + 6)
  const fmt = (date: Date) => date.toLocaleDateString('fa-IR', { day: 'numeric', month: 'long' })
  return `${fmt(d)} تا ${fmt(end)}`
})

function isCurrentTrack(trackId: string): boolean {
  return player.currentTrack?.id === trackId
}

async function fetchDiscoverWeekly() {
  await auth.ready()
  if (!auth.isAuthenticated) {
    loading.value = false
    return
  }
  loading.value = true
  error.value = null
  try {
    const response = await api.getDiscoverWeekly()
    tracks.value = Array.isArray(response?.tracks) ? response.tracks : []
    playlistMeta.value = response?.playlist ?? null
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    error.value = msg || 'لطفاً اتصال اینترنت خود را بررسی کنید و دوباره تلاش کنید.'
  } finally {
    loading.value = false
  }
}

async function play(index: number) {
  const target = tracks.value[index]
  if (!target) return

  if (isCurrentTrack(target.id)) {
    if (player.isPlaying) {
      player.pause()
    } else {
      await player.resume()
    }
    return
  }

  await player.setQueueAndPlay(mapToPlaybackTracks(tracks.value), index)
}

async function playAll() {
  if (tracks.value.length === 0) return
  await player.setQueueAndPlay(mapToPlaybackTracks(tracks.value), 0)
}

onMounted(() => {
  void fetchDiscoverWeekly()
})

// ── Context menu ──
const menuVisible = ref(false)
const menuX = ref(0)
const menuY = ref(0)
const contextTrack = ref<null | TrackContextItem>(null)

function openContextMenu(e: MouseEvent, track: RecommendationTrack) {
  menuX.value = e.clientX
  menuY.value = e.clientY
  contextTrack.value = track as TrackContextItem
  menuVisible.value = true
}

const { accentColor, header, sections } = useTrackContextMenu(computed(() => contextTrack.value))
</script>
