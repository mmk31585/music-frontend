<template>
  <div dir="rtl" class="mx-auto w-full max-w-6xl px-3 pt-4 pb-32 sm:px-4 md:px-6 lg:px-8 lg:pt-6">
    <!-- Compact Minimal Hero Header -->
    <section
      class="border-border-subtle relative overflow-hidden rounded-2xl border p-4 sm:rounded-3xl sm:p-6 md:p-7"
      :class="heroSurfaceClass"
    >
      <div
        aria-hidden="true"
        class="pointer-events-none absolute -top-20 -inset-s-16 h-56 w-56 rounded-full blur-3xl"
        :class="accentGlowClass"
      />

      <div class="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div class="flex items-center gap-3.5 sm:items-start sm:gap-4">
          <div
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 sm:h-16 sm:w-16"
            :class="iconBoxClass"
          >
            <component :is="icon" aria-hidden="true" class="h-6 w-6 sm:h-8 sm:w-8" />
          </div>

          <div class="min-w-0">
            <p class="text-[11px] font-bold" :class="eyebrowClass">{{ eyebrow }}</p>
            <h1 class="text-primary mt-0.5 text-xl font-black sm:text-3xl md:text-4xl">
              {{ title }}
            </h1>
            <p class="text-secondary mt-1 hidden max-w-xl text-sm leading-relaxed sm:block">
              {{ description }}
            </p>
            <div
              v-if="!loading && items.length > 0"
              class="text-tertiary mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs tabular-nums sm:mt-2"
            >
              <span>{{ toPersianDigits(items.length) }} آهنگ</span>
              <span aria-hidden="true">•</span>
              <span>{{ totalDurationLabel }}</span>
            </div>
          </div>
        </div>

        <!-- Actions -->
        <div class="flex flex-wrap items-center gap-2">
          <button
            v-if="items.length > 0"
            type="button"
            class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-5 text-xs font-bold shadow-sm transition-transform duration-150 active:scale-95 motion-reduce:transition-none sm:min-h-11 sm:text-sm"
            @click="playAll"
          >
            <Play aria-hidden="true" class="h-4 w-4 fill-current" />
            <span>پخش همه</span>
          </button>

          <button
            v-if="items.length > 1"
            type="button"
            class="border-border-default bg-surface-1/80 text-primary hover:bg-surface-hover inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-colors motion-reduce:transition-none sm:min-h-11 sm:text-sm"
            @click="shufflePlay"
          >
            <Shuffle aria-hidden="true" class="h-4 w-4" />
            <span>تصادفی</span>
          </button>

          <button
            type="button"
            :disabled="loading"
            :aria-label="`بروزرسانی ${title}`"
            class="border-border-default bg-surface-1/80 text-secondary hover:bg-surface-hover hover:text-primary inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition-colors disabled:opacity-50 motion-reduce:transition-none sm:h-11 sm:w-11"
            @click="emit('refresh')"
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

    <!-- Tracklist Section -->
    <section class="mt-4 sm:mt-6" :aria-label="`فهرست ${title}`">
      <!-- Loading skeleton -->
      <div v-if="loading" class="space-y-2">
        <div
          v-for="i in 8"
          :key="i"
          class="bg-surface-1/70 flex items-center gap-3 rounded-2xl p-2.5"
        >
          <div class="bg-surface-active h-12 w-12 shrink-0 animate-pulse rounded-xl motion-reduce:animate-none" />
          <div class="flex-1 space-y-2">
            <div class="bg-surface-active h-3.5 w-40 animate-pulse rounded motion-reduce:animate-none" />
            <div class="bg-surface-hover h-3 w-28 animate-pulse rounded motion-reduce:animate-none" />
          </div>
          <div class="bg-surface-hover h-3.5 w-10 animate-pulse rounded motion-reduce:animate-none" />
        </div>
      </div>

      <!-- Error state -->
      <div
        v-else-if="error"
        role="alert"
        class="bg-danger-subtle border-danger/25 rounded-2xl border px-5 py-10 text-center"
      >
        <div
          class="bg-danger/15 text-danger mx-auto flex h-12 w-12 items-center justify-center rounded-full"
        >
          <AlertTriangle aria-hidden="true" class="h-5 w-5" />
        </div>
        <h2 class="text-primary mt-3 text-base font-bold">دریافت فهرست ناموفق بود</h2>
        <p class="text-secondary mt-1 text-xs sm:text-sm">{{ error }}</p>
        <button
          type="button"
          class="bg-accent text-accent-text hover:bg-accent-hover mt-4 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-5 text-xs font-bold transition-transform duration-150 active:scale-95 motion-reduce:transition-none sm:text-sm"
          @click="emit('refresh')"
        >
          <RefreshCw aria-hidden="true" class="h-4 w-4" />
          <span>تلاش مجدد</span>
        </button>
      </div>

      <!-- Empty state -->
      <div
        v-else-if="items.length === 0"
        class="bg-surface-1/60 border-border-subtle rounded-2xl border px-5 py-12 text-center"
      >
        <div
          class="bg-surface-active text-tertiary mx-auto flex h-14 w-14 items-center justify-center rounded-full"
        >
          <component :is="icon" aria-hidden="true" class="h-6 w-6" />
        </div>
        <h2 class="text-primary mt-4 text-lg font-bold">{{ emptyTitle }}</h2>
        <p class="text-tertiary mt-1.5 text-xs sm:text-sm">{{ emptyDescription }}</p>
      </div>

      <!-- Borderless Spotify-style Interactive Tracklist -->
      <div v-else>
        <!-- Desktop column header -->
        <div
          class="text-tertiary border-border-subtle/70 hidden grid-cols-[2.5rem_minmax(0,1.7fr)_minmax(0,1fr)_5.5rem_4rem_2.5rem] items-center gap-3 border-b px-3.5 py-2 text-xs font-medium md:grid"
        >
          <span class="text-center">#</span>
          <span>عنوان</span>
          <span>آلبوم</span>
          <span class="text-center">{{ showScore ? 'امتیاز' : 'سبک' }}</span>
          <span class="text-end">مدت</span>
          <span />
        </div>

        <ul class="mt-1 space-y-0.5">
          <li
            v-for="(track, index) in items"
            :key="track.id"
            role="button"
            tabindex="0"
            :aria-label="
              isCurrentTrack(track.id) && player.isPlaying
                ? `توقف ${track.title}`
                : `پخش ${track.title}`
            "
            class="group flex min-h-[60px] cursor-pointer items-center gap-2.5 rounded-2xl px-2 py-1.5 transition-colors motion-reduce:transition-none sm:gap-3 sm:px-3.5 md:grid md:grid-cols-[2.5rem_minmax(0,1.7fr)_minmax(0,1fr)_5.5rem_4rem_2.5rem]"
            :class="
              isCurrentTrack(track.id)
                ? 'bg-accent-subtle'
                : 'hover:bg-surface-hover/80'
            "
            @click="playAtIndex(index)"
            @keydown.enter="playAtIndex(index)"
            @keydown.space.prevent="playAtIndex(index)"
            @contextmenu.prevent="openContextMenu($event, track)"
          >
            <!-- Rank / Play / Active Equalizer (md+) -->
            <div class="hidden h-8 w-8 shrink-0 items-center justify-center md:flex">
              <template v-if="isCurrentTrack(track.id) && player.isPlaying">
                <div class="flex h-4 items-end gap-0.5 group-hover:hidden" aria-hidden="true">
                  <span class="bg-accent animate-eq h-1.5 w-0.5 rounded-full" style="animation-delay: 0ms" />
                  <span class="bg-accent animate-eq h-3.5 w-0.5 rounded-full" style="animation-delay: 140ms" />
                  <span class="bg-accent animate-eq h-2 w-0.5 rounded-full" style="animation-delay: 280ms" />
                </div>
                <Pause aria-hidden="true" class="text-accent hidden h-4 w-4 fill-current group-hover:block" />
              </template>
              <template v-else>
                <span
                  class="text-xs font-semibold tabular-nums group-hover:hidden"
                  :class="isCurrentTrack(track.id) ? 'text-accent' : 'text-tertiary'"
                >
                  {{ toPersianDigits(index + 1) }}
                </span>
                <Play
                  aria-hidden="true"
                  class="text-primary hidden h-4 w-4 fill-current group-hover:block"
                />
              </template>
            </div>

            <!-- Cover + Title + Artist -->
            <div class="flex min-w-0 flex-1 items-center gap-3">
              <div class="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                <img
                  v-if="resolvedCover(track) && !failedCovers.has(track.id)"
                  :src="resolvedCover(track)"
                  :alt="track.title"
                  class="h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                  @error="markCoverFailed(track.id)"
                />
                <div
                  v-else
                  class="rec-cover-fallback flex h-full w-full items-center justify-center"
                  aria-hidden="true"
                >
                  <div class="rec-cover-fallback-ring flex h-8 w-8 items-center justify-center rounded-full">
                    <Music2 class="h-4 w-4 opacity-80" />
                  </div>
                </div>

                <!-- Mobile active overlay -->
                <div
                  v-if="isCurrentTrack(track.id)"
                  class="absolute inset-0 flex items-center justify-center bg-black/45 text-white md:hidden"
                >
                  <Pause v-if="player.isPlaying" aria-hidden="true" class="h-4 w-4 fill-current" />
                  <Play v-else aria-hidden="true" class="h-4 w-4 fill-current" />
                </div>
              </div>

              <div class="min-w-0 flex-1">
                <p
                  class="truncate text-sm font-semibold"
                  :class="isCurrentTrack(track.id) ? 'text-accent' : 'text-primary'"
                  dir="auto"
                >
                  {{ track.title || 'آهنگ بدون عنوان' }}
                </p>
                <div class="mt-0.5 flex items-center gap-1.5 text-xs">
                  <RouterLink
                    v-if="track.artist_id"
                    :to="{ name: 'artist.detail', params: { id: track.artist_id } }"
                    class="text-secondary hover:text-primary truncate hover:underline"
                    dir="auto"
                    @click.stop
                  >
                    {{ track.artist_name || 'هنرمند ناشناس' }}
                  </RouterLink>
                  <span v-else class="text-secondary truncate" dir="auto">
                    {{ track.artist_name || 'هنرمند ناشناس' }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Album (md+) -->
            <div class="hidden min-w-0 md:block">
              <RouterLink
                v-if="track.album_id && track.album_title"
                :to="{ name: 'album.detail', params: { id: track.album_id } }"
                class="text-tertiary hover:text-primary block truncate text-xs hover:underline"
                dir="auto"
                @click.stop
              >
                {{ track.album_title }}
              </RouterLink>
              <span v-else-if="track.album_title" class="text-tertiary block truncate text-xs" dir="auto">
                {{ track.album_title }}
              </span>
              <span v-else class="text-tertiary/60 text-xs">—</span>
            </div>

            <!-- Score or Genre (md+) -->
            <div class="hidden justify-center md:flex">
              <span
                v-if="showScore && track.score"
                class="bg-warning-subtle text-warning inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums"
              >
                <Star aria-hidden="true" class="h-3 w-3 fill-current" />
                {{ toPersianDigits(track.score.toFixed(1)) }}
              </span>
              <span
                v-else-if="track.genre"
                class="bg-surface-hover text-secondary max-w-full truncate rounded-full px-2 py-0.5 text-[11px]"
              >
                {{ track.genre }}
              </span>
              <span v-else class="text-tertiary/60 text-xs">—</span>
            </div>

            <!-- Duration -->
            <span class="text-tertiary shrink-0 text-end text-xs tabular-nums">
              {{ track.duration_seconds ? formatTimePersian(track.duration_seconds) : '—' }}
            </span>

            <!-- 3-dot Context Menu Button (works on mobile & desktop) -->
            <button
              type="button"
              :aria-label="`گزینه‌های بیشتر برای ${track.title}`"
              class="text-tertiary hover:bg-surface-active hover:text-primary flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full opacity-75 transition-colors md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
              @click.stop="openContextMenu($event, track)"
            >
              <MoreHorizontal aria-hidden="true" class="h-4 w-4" />
            </button>
          </li>
        </ul>
      </div>
    </section>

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
import type { Component } from 'vue'

import {
  AlertTriangle,
  MoreHorizontal,
  Music2,
  Pause,
  Play,
  RefreshCw,
  Shuffle,
  Star,
} from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'

import type { TrackContextItem } from '@/composables/useTrackContextMenu'
import type { PlaybackTrack } from '@/services/api/player/types'
import type { RecommendationTrack } from '@/services/api/recommendation'

import ContextMenu from '@/components/common/ContextMenu.vue'
import { useTrackContextMenu } from '@/composables/useTrackContextMenu'
import { usePlayerStore } from '@/stores/player'
import { normalizeMediaUrl } from '@/utils/helpers'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

const props = withDefaults(
  defineProps<{
    accent?: 'amber' | 'emerald' | 'sky'
    description: string
    emptyDescription: string
    emptyTitle: string
    error?: null | string
    eyebrow: string
    icon: Component
    items: RecommendationTrack[]
    loading: boolean
    showScore?: boolean
    title: string
  }>(),
  {
    accent: 'emerald',
    error: null,
    showScore: false,
  },
)

const emit = defineEmits<{ refresh: [] }>()

const player = usePlayerStore()
const failedCovers = ref<Set<string>>(new Set())

watch(
  () => props.items,
  () => {
    failedCovers.value = new Set()
  },
)

const heroSurfaceClass = computed(() => {
  if (props.accent === 'amber') return 'bg-linear-to-bl from-amber-500/12 via-surface-1/90 to-surface-1'
  if (props.accent === 'sky') return 'bg-linear-to-bl from-sky-500/12 via-surface-1/90 to-surface-1'
  return 'bg-linear-to-bl from-emerald-500/12 via-surface-1/90 to-surface-1'
})

const accentGlowClass = computed(() => {
  if (props.accent === 'amber') return 'bg-amber-500/18'
  if (props.accent === 'sky') return 'bg-sky-500/18'
  return 'bg-emerald-500/18'
})

const iconBoxClass = computed(() => {
  if (props.accent === 'amber') return 'bg-amber-500/15 text-amber-500 ring-amber-500/25'
  if (props.accent === 'sky') return 'bg-sky-500/15 text-sky-500 ring-sky-500/25'
  return 'bg-emerald-500/15 text-emerald-500 ring-emerald-500/25'
})

const eyebrowClass = computed(() => {
  if (props.accent === 'amber') return 'text-amber-500'
  if (props.accent === 'sky') return 'text-sky-500'
  return 'text-emerald-500'
})

const totalDurationLabel = computed(() => {
  const totalSec = props.items.reduce((acc, t) => acc + (t.duration_seconds || 0), 0)
  const mins = Math.round(totalSec / 60)
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60)
    const rem = mins % 60
    return rem > 0
      ? `${toPersianDigits(hrs)} ساعت و ${toPersianDigits(rem)} دقیقه`
      : `${toPersianDigits(hrs)} ساعت`
  }
  return `${toPersianDigits(mins)} دقیقه`
})

function resolvedCover(track: RecommendationTrack): string {
  if (!track.cover_url) return ''
  return normalizeMediaUrl(track.cover_url) ?? ''
}

function isCurrentTrack(trackId: string): boolean {
  return player.currentTrack?.id === trackId
}

function markCoverFailed(trackId: string) {
  const next = new Set(failedCovers.value)
  next.add(trackId)
  failedCovers.value = next
}

function toPlaybackTrack(track: RecommendationTrack): PlaybackTrack {
  return {
    albumId: track.album_id ?? null,
    albumTitle: track.album_title ?? null,
    artistId: track.artist_id ?? null,
    artistName: track.artist_name || 'هنرمند ناشناس',
    coverUrl: resolvedCover(track) || null,
    durationSeconds: track.duration_seconds ?? 0,
    id: track.id,
    streamUrl: track.audio_url || `/api/v1/player/tracks/${track.id}/stream`,
    title: track.title || 'آهنگ بدون عنوان',
  }
}

async function playAtIndex(index: number) {
  const target = props.items[index]
  if (!target) return

  if (isCurrentTrack(target.id)) {
    if (player.isPlaying) {
      player.pause()
    } else {
      await player.resume()
    }
    return
  }

  await player.setQueueAndPlay(props.items.map(toPlaybackTrack), index)
}

async function playAll() {
  if (props.items.length === 0) return
  await player.setQueueAndPlay(props.items.map(toPlaybackTrack), 0)
}

async function shufflePlay() {
  if (props.items.length === 0) return
  const shuffled = [...props.items].sort(() => Math.random() - 0.5)
  await player.setQueueAndPlay(shuffled.map(toPlaybackTrack), 0)
}

// ── Context menu ──
const menuVisible = ref(false)
const menuX = ref(0)
const menuY = ref(0)
const contextTrack = ref<null | TrackContextItem>(null)

function openContextMenu(e: MouseEvent, track: RecommendationTrack) {
  menuX.value = e.clientX
  menuY.value = e.clientY
  contextTrack.value = {
    ...track,
    cover_url: resolvedCover(track) || track.cover_url,
  } as TrackContextItem
  menuVisible.value = true
}

const { accentColor, header, sections } = useTrackContextMenu(computed(() => contextTrack.value))
</script>

<style scoped>
.rec-cover-fallback {
  background: radial-gradient(
    circle at 30% 25%,
    color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 20%, var(--surface-2, #14151c)),
    var(--c-surface-container, var(--surface-2, #14151c)) 70%
  );
  color: var(--c-primary, var(--accent, #10b981));
}

.rec-cover-fallback-ring {
  border: 1px solid color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 28%, transparent);
  background: color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 10%, transparent);
}

.animate-eq {
  animation: recEqBeat 600ms ease-in-out infinite alternate;
  transform-origin: bottom;
}

@keyframes recEqBeat {
  from {
    transform: scaleY(0.35);
    opacity: 0.55;
  }
  to {
    transform: scaleY(1);
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .animate-eq {
    animation: none;
  }
}
</style>
