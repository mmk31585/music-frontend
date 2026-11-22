<template>
  <div class="relative z-10 flex items-center justify-center gap-3 px-6 pt-1 pb-3" :dir="dir">
    <span class="w-10 text-right font-mono text-[11px] text-white/50 tabular-nums">{{
      formatTime(currentTime)
    }}</span>

    <div
      role="slider"
      tabindex="0"
      :aria-valuemin="0"
      :aria-valuemax="duration"
      :aria-valuenow="currentTime"
      aria-label="Seek"
      class="group relative h-1.5 w-1/4 cursor-pointer rounded-full transition-transform duration-150"
      :class="isPlaying ? 'bg-white/15' : 'bg-white/10'"
      :dir="dir"
      @click="onSeekClick"
      @keydown.enter="onSeekClick"
      @keydown.space.prevent="onSeekClick"
      @keydown.arrow-left.prevent="seekRelative(-5)"
      @keydown.arrow-right.prevent="seekRelative(5)"
      @keydown.home.prevent="seekPercent(0)"
      @keydown.end.prevent="seekPercent(100)"
    >
      <!-- Base track glow when playing -->
      <div
        v-if="isPlaying && progressColor"
        class="absolute inset-0 rounded-full opacity-20 transition-opacity duration-500"
        :style="{ background: progressColor }"
      />

      <!-- Progress fill -->
      <div
        class="relative h-full rounded-full"
        :class="isPlaying ? 'progress-bar-fill' : ''"
        :style="progressStyle"
      />

      <!-- Thumb dot - only visible on hover/focus/drag -->
      <div
        class="ease-spring absolute top-1/2 size-4 -translate-y-1/2 scale-0 rounded-full opacity-0 shadow-xl transition-transform duration-300 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100"
        :style="{
          left: `calc(${progressPercent}% - 8px)`,
          background: progressColor || 'var(--p-500)',
          boxShadow: progressColor
            ? `0 0 0 3px ${progressColor}22, 0 4px 12px rgba(0,0,0,0.5)`
            : '0 0 0 3px rgba(29,185,84,0.2), 0 4px 12px rgba(0,0,0,0.5)',
        }"
      />
    </div>

    <span class="w-10 font-mono text-[11px] text-white/50 tabular-nums">{{
      formatTime(duration)
    }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { useRTL } from '@/composables/useRTL'
import { formatTimePersian } from '@/utils/persian'

interface Props {
  currentTime: number
  duration: number
  isPlaying: boolean
  progressColor?: string
  progressPercent: number
}

const props = defineProps<Props>()

const emit = defineEmits<{
  seek: [percent: number]
  'seek-relative': [seconds: number]
}>()

const { dir } = useRTL()

const progressStyle = computed(() => {
  if (!props.progressColor) return { width: `${props.progressPercent}%` }
  const isRTL = dir.value === 'rtl'
  return {
    background: props.progressColor,
    boxShadow: `0 0 8px ${props.progressColor}66, 0 0 20px ${props.progressColor}33`,
    [isRTL ? 'margin-left' : 'margin-right']: 'auto',
    transition: 'width 100ms linear, background 0.5s ease, box-shadow 0.3s ease',
    width: `${props.progressPercent}%`,
  }
})

function formatTime(s: number) {
  if (!isFinite(s)) return '۰:۰۰'
  return formatTimePersian(s)
}

function onSeekClick(e: KeyboardEvent | MouseEvent) {
  const bar = e.currentTarget as HTMLElement
  const rect = bar.getBoundingClientRect()
  const isRTL = dir.value === 'rtl'
  const offset = isRTL
    ? rect.right - (e as MouseEvent).clientX
    : (e as MouseEvent).clientX - rect.left
  const pct = (offset / rect.width) * 100
  emit('seek', pct)
}

function seekPercent(pct: number) {
  emit('seek', pct)
}

function seekRelative(seconds: number) {
  emit('seek-relative', seconds)
}
</script>

<style scoped>
/* Progress bar fill glow */
@keyframes progress-glow {
  0%,
  100% {
    opacity: 0.6;
  }
  50% {
    opacity: 1;
  }
}
.progress-bar-fill::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: inherit;
  filter: blur(6px);
  opacity: 0.35;
  animation: progress-glow 2s ease-in-out infinite;
  z-index: -1;
}

/* Ease-spring utility for the thumb dot */
.ease-spring {
  transition-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1);
}

@media (prefers-reduced-motion: reduce) {
  .progress-bar-fill::after {
    animation: none;
    opacity: 0;
  }
  .group-hover\:opacity-100 {
    opacity: 1 !important;
  }
  .group-hover\:scale-100 {
    transform: translateY(-50%) scale(1) !important;
  }
  .group-focus-visible\:opacity-100 {
    opacity: 1 !important;
  }
  .group-focus-visible\:scale-100 {
    transform: translateY(-50%) scale(1) !important;
  }
}
</style>
