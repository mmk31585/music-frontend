<template>
  <div dir="rtl" class="mx-auto w-full max-w-6xl px-3 pt-5 pb-32 sm:px-4 md:px-6 lg:px-8 lg:pt-6">
    <!-- Hero Header -->
    <section
      class="border-border-subtle glass-panel relative overflow-hidden rounded-3xl border p-5 sm:p-7 md:p-8"
    >
      <div
        aria-hidden="true"
        class="pointer-events-none absolute -top-20 -inset-s-20 h-60 w-60 rounded-full blur-3xl"
        :class="accentGlowClass"
      />
      <div
        aria-hidden="true"
        class="bg-accent/15 pointer-events-none absolute -inset-e-16 -bottom-20 h-56 w-56 rounded-full blur-3xl"
      />

      <div class="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div class="flex items-start gap-4">
          <div
            class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ring-1 sm:h-16 sm:w-16"
            :class="iconBoxClass"
          >
            <component :is="icon" aria-hidden="true" class="h-7 w-7 sm:h-8 sm:w-8" />
          </div>

          <div class="min-w-0">
            <p class="text-xs font-bold" :class="eyebrowClass">{{ eyebrow }}</p>
            <h1 class="text-primary mt-1 text-2xl font-black sm:text-3xl md:text-4xl">
              {{ title }}
            </h1>
            <p class="text-secondary mt-1.5 max-w-xl text-xs leading-relaxed sm:text-sm">
              {{ description }}
            </p>
            <div
              v-if="!loading && items.length > 0"
              class="text-tertiary mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums"
            >
              <span>{{ toPersianDigits(items.length) }} آهنگ</span>
              <span aria-hidden="true">•</span>
              <span>مجموع {{ totalDurationLabel }}</span>
            </div>
          </div>
        </div>

        <!-- Primary Actions -->
        <div class="flex flex-wrap items-center gap-2.5">
          <button
            v-if="items.length > 0"
            type="button"
            class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-xs font-bold shadow-sm transition-transform duration-150 active:scale-95 motion-reduce:transition-none sm:text-sm"
            @click="playAll"
          >
            <Play aria-hidden="true" class="h-4 w-4 fill-current" />
            <span>پخش همه</span>
          </button>

          <button
            v-if="items.length > 1"
            type="button"
            class="border-border-default bg-surface-1/80 text-primary hover:bg-surface-hover inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors motion-reduce:transition-none sm:text-sm"
            @click="shufflePlay"
          >
            <Shuffle aria-hidden="true" class="h-4 w-4" />
            <span>پخش تصادفی</span>
          </button>

          <button
            type="button"
            :disabled="loading"
            :aria-label="`بروزرسانی ${title}`"
            class="border-border-default bg-surface-1/80 text-secondary hover:bg-surface-hover hover:text-primary inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition-colors disabled:opacity-50 motion-reduce:transition-none"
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
    <section class="mt-6 sm:mt-8" :aria-label="`فهرست ${title}`">
      <!-- Loading skeleton -->
      <div v-if="loading" class="space-y-2.5">
        <div
          v-for="i in 8"
          :key="i"
          class="bg-surface-1 border-border-subtle flex items-center gap-3 rounded-2xl border p-3"
        >
          <div class="bg-surface-active h-4 w-5 animate-pulse rounded motion-reduce:animate-none" />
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
        class="glass-panel border-danger/25 bg-danger-subtle rounded-3xl border px-6 py-12 text-center"
      >
        <div
          class="bg-danger/15 text-danger mx-auto flex h-14 w-14 items-center justify-center rounded-full"
        >
          <AlertTriangle aria-hidden="true" class="h-6 w-6" />
        </div>
        <h2 class="text-primary mt-4 text-lg font-bold">دریافت فهرست ناموفق بود</h2>
        <p class="text-secondary mt-1.5 text-sm">{{ error }}</p>
        <button
          type="button"
          class="bg-accent text-accent-text hover:bg-accent-hover mt-5 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-bold transition-transform duration-150 active:scale-95 motion-reduce:transition-none"
          @click="emit('refresh')"
        >
          <RefreshCw aria-hidden="true" class="h-4 w-4" />
          <span>تلاش مجدد</span>
        </button>
      </div>

      <!-- Empty state -->
      <div
        v-else-if="items.length === 0"
        class="glass-panel border-border-subtle rounded-3xl border px-6 py-16 text-center"
      >
        <div
          class="bg-surface-active text-tertiary mx-auto flex h-16 w-16 items-center justify-center rounded-full"
        >
          <component :is="icon" aria-hidden="true" class="h-7 w-7" />
        </div>
        <h2 class="text-primary mt-5 text-xl font-black">{{ emptyTitle }}</h2>
        <p class="text-tertiary mt-2 text-sm">{{ emptyDescription }}</p>
      </div>

      <!-- Interactive track rows -->
      <div v-else class="glass-panel border-border-subtle overflow-hidden rounded-3xl border p-1.5 sm:p-2">
        <!-- Desktop column header -->
        <div
          class="text-tertiary border-border-subtle hidden grid-cols-[2.5rem_minmax(0,1.6fr)_minmax(0,1fr)_5.5rem_4.5rem] items-center gap-3 border-b px-3.5 py-2.5 text-xs font-medium md:grid"
        >
          <span class="text-center">#</span>
          <span>عنوان</span>
          <span>آلبوم</span>
          <span class="text-center">{{ showScore ? 'امتیاز' : 'سبک' }}</span>
          <span class="text-end">مدت</span>
        </div>

        <ul class="divide-border-subtle/50 divide-y md:divide-y-0">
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
            class="group flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl px-2.5 py-2 transition-colors motion-reduce:transition-none sm:px-3.5 md:grid md:grid-cols-[2.5rem_minmax(0,1.6fr)_minmax(0,1fr)_5.5rem_4.5rem]"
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
            <!-- Rank / Play toggle -->
            <div class="hidden h-8 w-8 shrink-0 items-center justify-center md:flex">
              <template v-if="isCurrentTrack(track.id) && player.isPlaying">
                <Pause aria-hidden="true" class="text-accent h-4 w-4 fill-current" />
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
              <div
                class="bg-surface-active relative h-12 w-12 shrink-0 overflow-hidden rounded-xl ring-1 ring-black/5"
              >
                <img
                  v-if="track.cover_url && !failedCovers.has(track.id)"
                  :src="track.cover_url"
                  :alt="track.title"
                  class="h-full w-full object-cover"
                  loading="lazy"
                  @error="markCoverFailed(track.id)"
                />
                <div v-else class="text-tertiary flex h-full w-full items-center justify-center">
                  <Music aria-hidden="true" class="h-5 w-5" />
                </div>

                <!-- Mobile play/pause overlay on active track -->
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
                >
                  {{ track.title || 'آهنگ بدون عنوان' }}
                </p>
                <div class="mt-0.5 flex items-center gap-1.5 text-xs">
                  <RouterLink
                    v-if="track.artist_id"
                    :to="{ name: 'artist.detail', params: { id: track.artist_id } }"
                    class="text-secondary hover:text-primary truncate hover:underline"
                    @click.stop
                  >
                    {{ track.artist_name || 'هنرمند ناشناس' }}
                  </RouterLink>
                  <span v-else class="text-secondary truncate">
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
                @click.stop
              >
                {{ track.album_title }}
              </RouterLink>
              <span v-else-if="track.album_title" class="text-tertiary block truncate text-xs">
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

import { AlertTriangle, Music, Pause, Play, RefreshCw, Shuffle, Star } from 'lucide-vue-next'
import { computed, ref } from 'vue'

import type { TrackContextItem } from '@/composables/useTrackContextMenu'
import type { PlaybackTrack } from '@/services/api/player/types'
import type { RecommendationTrack } from '@/services/api/recommendation'

import ContextMenu from '@/components/common/ContextMenu.vue'
import { useTrackContextMenu } from '@/composables/useTrackContextMenu'
import { usePlayerStore } from '@/stores/player'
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

const accentGlowClass = computed(() => {
  if (props.accent === 'amber') return 'bg-amber-500/15'
  if (props.accent === 'sky') return 'bg-sky-500/15'
  return 'bg-emerald-500/15'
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
    coverUrl: track.cover_url ?? null,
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
  contextTrack.value = track as TrackContextItem
  menuVisible.value = true
}

const { accentColor, header, sections } = useTrackContextMenu(computed(() => contextTrack.value))
</script>
