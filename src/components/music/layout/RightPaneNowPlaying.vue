<template>
  <div
    class="group glass-panel border-border-subtle relative overflow-hidden rounded-2xl border transition-transform duration-200"
  >
    <div
      v-if="albumCover"
      class="pointer-events-none absolute inset-0 scale-110"
      aria-hidden="true"
    >
      <img
        :src="albumCover"
        alt=""
        class="h-full w-full object-cover opacity-[0.08]"
        style="filter: blur(40px) saturate(1.5)"
      />
    </div>

    <div class="relative z-10 p-5">
      <div class="flex items-start gap-4">
        <div class="relative shrink-0">
          <div
            class="ring-border-default h-24 w-24 overflow-hidden rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] ring-1 transition-transform duration-500"
            :class="isPlaying ? 'scale-100' : 'scale-95 opacity-80'"
          >
            <img
              v-if="albumCover"
              :src="albumCover"
              :alt="track.title"
              class="h-full w-full object-cover"
              loading="lazy"
            />
            <div
              v-else
              class="from-primary/30 to-accent/30 flex h-full w-full items-center justify-center bg-linear-to-br"
            >
              <Headphones :size="22" class="text-tertiary" />
            </div>
          </div>
          <div
            v-if="isPlaying"
            class="absolute -inset-e-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full shadow-lg"
            :style="playBtnStyle"
          >
            <Music :size="11" aria-hidden="true" />
          </div>
        </div>

        <div class="min-w-0 flex-1 pt-1">
          <p class="text-primary truncate text-base leading-tight font-bold">{{ track.title }}</p>
          <p class="text-secondary mt-0.5 truncate text-sm">{{ track.artistName }}</p>
          <p v-if="track.albumTitle" class="text-tertiary mt-0.5 truncate text-xs">
            {{ track.albumTitle }}
          </p>

          <div class="mt-3 flex items-center gap-1">
            <button
              type="button"
              :aria-label="liked ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'"
              :aria-pressed="liked"
              class="hover:bg-surface-active flex h-8 w-8 items-center justify-center rounded-full transition-all duration-150 active:scale-90 motion-reduce:transform-none motion-reduce:transition-none"
              :class="liked ? 'text-rose-400' : 'text-secondary hover:text-primary'"
              @click="$emit('toggle-like')"
            >
              <Heart :size="15" aria-hidden="true" :fill="liked ? 'currentColor' : 'none'" />
            </button>
            <button
              type="button"
              aria-label="تمام‌صفحه"
              class="text-secondary hover:bg-surface-active hover:text-primary flex h-8 w-8 items-center justify-center rounded-full transition-transform duration-150 active:scale-90 motion-reduce:transform-none motion-reduce:transition-none"
              @click="$emit('toggle-fullscreen')"
            >
              <Maximize2 :size="14" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div dir="ltr" class="mt-5">
        <div
          role="slider"
          tabindex="0"
          :aria-valuemin="0"
          :aria-valuemax="100"
          :aria-valuenow="Math.round(progressPercent)"
          :aria-valuetext="`${formatTime(currentTime)} از ${formatTime(duration)}`"
          aria-label="جستجو در زمان آهنگ"
          class="group/progress relative h-2 min-h-0! cursor-pointer rounded-full transition-transform duration-150 hover:scale-y-125 motion-reduce:transform-none motion-reduce:transition-none"
          :class="isPlaying ? 'bg-surface-active' : 'bg-surface-overlay'"
          @click="onSeekClick"
          @keydown="onSeekKeydown"
        >
          <div
            v-if="isPlaying && accentColor"
            class="absolute inset-0 rounded-full opacity-20 transition-opacity motion-reduce:transition-none"
            :style="{ background: accentColor }"
          />
          <div
            class="relative h-full rounded-full transition-transform duration-100 motion-reduce:transition-none"
            :style="{
              width: `${progressPercent}%`,
              background: accentColor || 'var(--c-primary, var(--accent, #10b981))',
              boxShadow: accentColor
                ? `0 0 6px ${accentColor}44, 0 0 12px ${accentColor}22`
                : '0 0 8px color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 35%, transparent)',
            }"
          />
        </div>
        <div class="mt-1.5 flex items-center justify-between">
          <span class="text-tertiary font-mono text-[10px] tabular-nums">{{
            formatTime(currentTime)
          }}</span>
          <span class="text-tertiary font-mono text-[10px] tabular-nums">{{
            formatTime(duration)
          }}</span>
        </div>
      </div>

      <div dir="ltr" class="mt-4 flex items-center justify-center gap-2.5">
        <button
          type="button"
          :aria-label="shuffleMode !== 'off' ? 'غیرفعال کردن پخش تصادفی' : 'پخش تصادفی'"
          :aria-pressed="shuffleMode !== 'off'"
          class="flex h-9 w-9 items-center justify-center rounded-full transition-all duration-150 active:scale-90 motion-reduce:transform-none motion-reduce:transition-none"
          :class="
            shuffleMode !== 'off'
              ? 'bg-white/10'
              : 'text-secondary hover:bg-surface-active hover:text-primary'
          "
          :style="shuffleMode !== 'off' ? { color: resolvedAccent } : undefined"
          @click="$emit('toggle-shuffle')"
        >
          <Shuffle :size="16" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="آهنگ قبلی"
          class="text-white/85 hover:bg-surface-active hover:text-white flex h-10 w-10 items-center justify-center rounded-full transition-transform duration-150 active:scale-90 disabled:opacity-30 motion-reduce:transform-none motion-reduce:transition-none"
          :disabled="!hasPrevious"
          @click="$emit('prev')"
        >
          <SkipBack :size="18" aria-hidden="true" class="fill-current/20" />
        </button>
        <button
          type="button"
          :aria-label="isPlaying ? 'توقف' : 'پخش'"
          class="flex h-12 w-12 items-center justify-center rounded-full shadow-xl transition-transform duration-150 hover:scale-105 active:scale-92 disabled:opacity-40 motion-reduce:transform-none motion-reduce:transition-none"
          :style="playBtnStyle"
          :disabled="!track"
          @click="$emit('toggle-play')"
        >
          <Loader2 v-if="isLoading || isBuffering" :size="18" aria-hidden="true" class="animate-spin" />
          <Play v-else-if="!isPlaying" :size="20" aria-hidden="true" class="translate-x-0.5 fill-current" />
          <Pause v-else :size="20" aria-hidden="true" class="fill-current" />
        </button>
        <button
          type="button"
          aria-label="آهنگ بعدی"
          class="text-white/85 hover:bg-surface-active hover:text-white flex h-10 w-10 items-center justify-center rounded-full transition-transform duration-150 active:scale-90 disabled:opacity-30 motion-reduce:transform-none motion-reduce:transition-none"
          :disabled="!hasNext"
          @click="$emit('next')"
        >
          <SkipForward :size="18" aria-hidden="true" class="fill-current/20" />
        </button>
        <button
          type="button"
          :aria-label="repeatLabel"
          :aria-pressed="repeatMode !== 'off'"
          class="flex h-9 w-9 items-center justify-center rounded-full transition-all duration-150 active:scale-90 motion-reduce:transform-none motion-reduce:transition-none"
          :class="
            repeatMode !== 'off'
              ? 'bg-white/10'
              : 'text-secondary hover:bg-surface-active hover:text-primary'
          "
          :style="repeatMode !== 'off' ? { color: resolvedAccent } : undefined"
          @click="$emit('toggle-repeat')"
        >
          <Repeat1 v-if="repeatMode === 'one'" :size="16" aria-hidden="true" />
          <Repeat v-else :size="16" aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  Headphones,
  Heart,
  Loader2,
  Maximize2,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
} from 'lucide-vue-next'
import { computed } from 'vue'

import type { PlaybackTrack } from '@/services/api/player/types'

import { getTextColor } from '@/utils/helpers'
import { formatTimePersian } from '@/utils/persian'

const props = defineProps<{
  accentColor?: null | string
  albumCover?: null | string
  currentTime?: null | number
  duration?: null | number
  hasNext: boolean
  hasPrevious: boolean
  isBuffering: boolean
  isLoading: boolean
  isPlaying: boolean
  liked: boolean
  progressPercent: number
  repeatMode: string
  shuffleMode: string
  track: PlaybackTrack
}>()

const emit = defineEmits<{
  next: []
  prev: []
  seek: [percent: number]
  'toggle-fullscreen': []
  'toggle-like': []
  'toggle-play': []
  'toggle-repeat': []
  'toggle-shuffle': []
}>()

const resolvedAccent = computed(
  () => props.accentColor || 'var(--accent, var(--c-primary, #2dd4bf))',
)

const playBtnStyle = computed(() => {
  const bg = resolvedAccent.value
  const fg = /^#[0-9a-f]{6}$/i.test(bg) ? getTextColor(bg, '#08090c', '#ffffff') : '#042f2e'
  return {
    background: bg,
    boxShadow: `0 6px 20px color-mix(in srgb, ${bg} 36%, transparent)`,
    color: fg,
  }
})

const repeatLabel = computed(() => {
  if (props.repeatMode === 'one') return 'تکرار یک آهنگ'
  if (props.repeatMode === 'all') return 'تکرار همه'
  return 'تکرار'
})

function formatTime(seconds?: null | number) {
  if (typeof seconds !== 'number' || !isFinite(seconds)) return '۰:۰۰'
  return formatTimePersian(seconds)
}

function onSeekClick(e: MouseEvent) {
  const bar = e.currentTarget as HTMLElement
  const rect = bar.getBoundingClientRect()
  if (rect.width <= 0) return
  const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100))
  emit('seek', pct)
}

function onSeekKeydown(e: KeyboardEvent) {
  const step = e.shiftKey ? 10 : 5
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
    e.preventDefault()
    emit('seek', Math.min(100, props.progressPercent + step))
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
    e.preventDefault()
    emit('seek', Math.max(0, props.progressPercent - step))
  } else if (e.key === 'Home') {
    e.preventDefault()
    emit('seek', 0)
  } else if (e.key === 'End') {
    e.preventDefault()
    emit('seek', 100)
  }
}
</script>
