<template>
  <div
    dir="rtl"
    class="room-now-playing-hero surface-card relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] p-4 sm:p-6"
    :class="isPlaying ? 'border-spotify/30' : ''"
  >
    <!-- Soft ambient glow -->
    <div class="pointer-events-none absolute inset-0 opacity-25" :style="auroraStyle" aria-hidden="true" />

    <div class="relative z-10">
      <div class="mb-3 flex items-center justify-between gap-2">
        <h2 class="text-tertiary text-xs font-bold">در حال پخش</h2>
        <span
          v-if="nowPlaying"
          class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
          :class="sourceBadgeClass"
        >
          <RefreshCw v-if="nowPlaying.source === 'autofill'" class="h-3 w-3" aria-hidden="true" />
          <ThumbsUp v-else class="h-3 w-3" aria-hidden="true" />
          {{ sourceLabel }}
        </span>
      </div>

      <div v-if="isLoading" class="flex items-center gap-4">
        <div class="bg-surface-3 h-20 w-20 shrink-0 animate-pulse rounded-2xl sm:h-24 sm:w-24" />
        <div class="min-w-0 flex-1 space-y-2">
          <div class="bg-surface-3 h-5 w-3/4 animate-pulse rounded" />
          <div class="bg-surface-3 h-4 w-1/2 animate-pulse rounded" />
        </div>
      </div>

      <div v-else-if="nowPlaying" class="flex items-center gap-4 sm:gap-5">
        <div class="relative shrink-0">
          <div class="disc" :class="{ spinning: isPlaying }">
            <div class="disc-inner">
              <img
                v-if="nowPlaying.track.cover_url"
                :src="nowPlaying.track.cover_url"
                :alt="nowPlaying.track.title"
                @error="onImgError"
              />
              <div v-else class="bg-surface-3 flex h-full w-full items-center justify-center">
                <Headphones class="text-tertiary h-7 w-7" aria-hidden="true" />
              </div>
            </div>
            <div class="disc-hole" />
          </div>
        </div>

        <div class="min-w-0 flex-1">
          <p class="text-primary truncate text-base font-bold sm:text-lg">
            <bdi>{{ nowPlaying.track.title }}</bdi>
          </p>
          <p class="text-secondary truncate text-xs sm:text-sm">
            <bdi>{{ nowPlaying.track.artist_name }}</bdi>
          </p>
          <p v-if="nowPlaying.track.album_title" class="text-tertiary mt-0.5 truncate text-[11px]">
            <bdi>{{ nowPlaying.track.album_title }}</bdi>
          </p>

          <div class="mt-2.5 flex items-center gap-2.5">
            <span
              class="text-[11px] font-semibold"
              :class="isPlaying ? 'text-spotify' : 'text-tertiary'"
            >
              {{ isPlaying ? '● در حال پخش' : '⏸ متوقف' }}
            </span>
          </div>
        </div>

        <button
          type="button"
          class="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full shadow-lg transition hover:scale-105 active:scale-95"
          :class="
            isPlaying
              ? 'bg-surface-3 text-primary hover:bg-surface-active'
              : 'bg-spotify play-pulse text-black'
          "
          :aria-label="isPlaying ? 'توقف پخش' : 'شروع پخش'"
          @click="$emit('toggle-play')"
        >
          <Pause v-if="isPlaying" class="h-5 w-5" aria-hidden="true" />
          <Play v-else class="h-5 w-5 translate-x-px" aria-hidden="true" />
        </button>
      </div>

      <div v-else class="text-tertiary flex flex-col items-center gap-2 py-6 text-center text-xs">
        <Headphones class="h-7 w-7 opacity-40" aria-hidden="true" />
        <span>هنوز آهنگی در حال پخش نیست — یک آهنگ پیشنهاد دهید!</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Headphones, Pause, Play, RefreshCw, ThumbsUp } from 'lucide-vue-next'
import { computed } from 'vue'

import type { RoomNowPlaying } from '@/services/api/social/room-queue'

import { onImgError } from '@/utils/helpers'

const props = defineProps<{
  isLoading: boolean
  isPlaying: boolean
  nowPlaying: null | RoomNowPlaying
}>()

defineEmits<{
  'toggle-play': []
}>()

const auroraStyle = computed(() => ({
  background: 'radial-gradient(ellipse at 50% 0%, rgba(29,185,84,0.22) 0%, transparent 72%)',
}))

const sourceLabel = computed(() => {
  if (!props.nowPlaying) return ''
  return props.nowPlaying.source === 'autofill' ? 'پخش خودکار' : 'پیشنهاد اعضا'
})

const sourceBadgeClass = computed(() => {
  if (!props.nowPlaying) return ''
  return props.nowPlaying.source === 'autofill'
    ? 'bg-surface-3 text-secondary'
    : 'bg-spotify/15 text-spotify'
})
</script>

<style scoped>
.disc {
  width: 76px;
  height: 76px;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

@media (min-width: 640px) {
  .disc {
    width: 92px;
    height: 92px;
  }
}

.disc-inner {
  width: 100%;
  height: 100%;
  border-radius: 999px;
  overflow: hidden;
  border: 2px solid var(--border-default, rgba(255, 255, 255, 0.1));
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28);
}

.disc-inner img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.disc.spinning .disc-inner {
  animation: spinDisc 8s linear infinite;
}

.disc-hole {
  position: absolute;
  width: 18px;
  height: 18px;
  border-radius: 999px;
  background: var(--surface-1, #0e0f14);
  border: 2px solid var(--border-default, rgba(255, 255, 255, 0.12));
}

@keyframes spinDisc {
  to {
    transform: rotate(360deg);
  }
}

@keyframes playPulse {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(29, 185, 84, 0.45);
  }
  50% {
    box-shadow: 0 0 0 8px rgba(29, 185, 84, 0);
  }
}

.play-pulse {
  animation: playPulse 2s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .disc.spinning .disc-inner,
  .play-pulse {
    animation: none !important;
  }
}
</style>
