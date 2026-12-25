<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-3 pt-4 pb-32 sm:px-4 md:px-6 lg:px-8 lg:pt-6">
    <!-- Minimal Clean Banner -->
    <section
      class="border-border-subtle relative overflow-hidden rounded-2xl border px-4 py-4 sm:rounded-3xl sm:px-6 sm:py-5"
      :class="heroSurfaceClass"
    >
      <div
        aria-hidden="true"
        class="pointer-events-none absolute -top-16 -inset-s-16 h-48 w-48 rounded-full blur-3xl"
        :class="accentGlowClass"
      />

      <div class="relative flex items-center justify-between gap-3.5">
        <div class="flex min-w-0 items-center gap-3.5 sm:gap-4">
          <div
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 sm:h-14 sm:w-14"
            :class="iconBoxClass"
          >
            <component :is="icon" aria-hidden="true" class="h-6 w-6 sm:h-7 sm:w-7" />
          </div>

          <div class="min-w-0">
            <h1 class="text-primary truncate text-xl font-black sm:text-2xl md:text-3xl">
              {{ title }}
            </h1>
            <p
              v-if="!loading && items.length > 0"
              class="text-tertiary mt-0.5 truncate text-xs tabular-nums sm:text-sm"
            >
              {{ toPersianDigits(items.length) }} آهنگ • {{ totalDurationLabel }}
            </p>
            <p v-else class="text-secondary mt-0.5 truncate text-xs sm:text-sm">
              {{ description }}
            </p>
          </div>
        </div>

        <!-- Single primary action -->
        <button
          v-if="!loading && items.length > 0"
          type="button"
          class="bg-accent text-accent-text hover:bg-accent-hover inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full px-5 text-xs font-bold shadow-md transition-transform duration-150 active:scale-95 motion-reduce:transition-none sm:text-sm"
          @click="playAll"
        >
          <Play aria-hidden="true" class="h-4 w-4 fill-current" />
          <span class="hidden sm:inline">پخش همه</span>
          <span class="sm:hidden">پخش</span>
        </button>
      </div>
    </section>

    <!-- Track Grid Section -->
    <section class="mt-5 sm:mt-7" :aria-label="`فهرست ${title}`">
      <!-- Loading skeleton grid -->
      <div
        v-if="loading"
        class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
      >
        <div v-for="i in 12" :key="i" class="space-y-2.5 rounded-2xl p-2.5">
          <div class="bg-surface-active aspect-square w-full animate-pulse rounded-xl motion-reduce:animate-none" />
          <div class="bg-surface-active h-3.5 w-3/4 animate-pulse rounded motion-reduce:animate-none" />
          <div class="bg-surface-hover h-3 w-1/2 animate-pulse rounded motion-reduce:animate-none" />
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

      <!-- HomeTrackCard Grid (matches Home & Search design) -->
      <div
        v-else
        class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
      >
        <TrackCard
          v-for="(track, index) in items"
          :key="track.id"
          :item="toCardItem(track)"
          :delay="index * 25"
          :rank="showScore ? index + 1 : undefined"
          :is-playing="isCurrentTrack(track.id)"
          :is-audio-playing="Boolean(player.isPlaying)"
          @play="playAtIndex(index)"
        />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'

import { AlertTriangle, Play } from 'lucide-vue-next'
import { computed } from 'vue'

import type { PlaybackTrack } from '@/services/api/player/types'
import type { RecommendationTrack } from '@/services/api/recommendation'

import TrackCard from '@/components/music/home/TrackCard.vue'
import { usePlayerStore } from '@/stores/player'
import { normalizeMediaUrl } from '@/utils/helpers'
import { toPersianDigits } from '@/utils/persian'

const props = withDefaults(
  defineProps<{
    accent?: 'amber' | 'emerald' | 'sky'
    description: string
    emptyDescription: string
    emptyTitle: string
    error?: null | string
    eyebrow?: string
    icon: Component
    items: RecommendationTrack[]
    loading: boolean
    showScore?: boolean
    title: string
  }>(),
  {
    accent: 'emerald',
    error: null,
    eyebrow: '',
    showScore: false,
  },
)

const emit = defineEmits<{ refresh: [] }>()

const player = usePlayerStore()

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

function isCurrentTrack(trackId: string): boolean {
  return player.currentTrack?.id === trackId
}

async function playAll() {
  if (props.items.length === 0) return
  await player.setQueueAndPlay(props.items.map(toPlaybackTrack), 0)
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

function resolvedCover(track: RecommendationTrack): null | string {
  if (!track.cover_url) return null
  return normalizeMediaUrl(track.cover_url) ?? null
}

function toCardItem(track: RecommendationTrack) {
  return {
    album_title: track.album_title ?? null,
    artist_id: track.artist_id ?? null,
    artist_name: track.artist_name ?? null,
    cover_url: resolvedCover(track),
    duration_seconds: track.duration_seconds ?? 0,
    id: track.id,
    title: track.title || 'آهنگ بدون عنوان',
  }
}

function toPlaybackTrack(track: RecommendationTrack): PlaybackTrack {
  return {
    albumId: track.album_id ?? null,
    albumTitle: track.album_title ?? null,
    artistId: track.artist_id ?? null,
    artistName: track.artist_name || 'هنرمند ناشناس',
    coverUrl: resolvedCover(track),
    durationSeconds: track.duration_seconds ?? 0,
    id: track.id,
    streamUrl: track.audio_url || `/api/v1/player/tracks/${track.id}/stream`,
    title: track.title || 'آهنگ بدون عنوان',
  }
}
</script>
