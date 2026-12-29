<template>
  <div dir="ltr" class="relative z-10 flex w-full items-center justify-center gap-3 px-6 pt-1 pb-3">
    <span class="w-10 text-end font-mono text-[11px] font-medium tabular-nums text-white/75 select-none">
      {{ formatTime(currentTime) }}
    </span>

    <div
      role="slider"
      tabindex="0"
      :aria-valuemin="0"
      :aria-valuemax="duration"
      :aria-valuenow="currentTime"
      :aria-valuetext="`${formatTime(currentTime)} از ${formatTime(duration)}`"
      aria-label="جستجو در زمان پخش"
      class="group relative flex h-4 w-full max-w-md cursor-pointer items-center focus-visible:outline-none"
      @click="onSeekClick"
      @keydown.arrow-left.prevent="seekRelative(-5)"
      @keydown.arrow-right.prevent="seekRelative(5)"
      @keydown.home.prevent="seekPercent(0)"
      @keydown.end.prevent="seekPercent(100)"
    >
      <!-- Base track -->
      <div
        class="h-1.5 w-full rounded-full transition-colors"
        :class="isPlaying ? 'bg-white/15' : 'bg-white/10'"
      />

      <!-- Progress fill (left-to-right to match audio timeline & arrow keys) -->
      <div
        class="pointer-events-none absolute left-0 h-1.5 rounded-full"
        :class="isPlaying ? 'progress-bar-fill' : ''"
        :style="progressStyle"
      />

      <!-- Thumb dot - visible on hover/focus -->
      <div
        class="ease-spring pointer-events-none absolute top-1/2 size-3.5 -translate-y-1/2 scale-0 rounded-full bg-white opacity-0 shadow-xl transition-[transform,opacity] duration-200 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100"
        :style="{
          left: `calc(${clampedPercent}% - 7px)`,
          boxShadow: `0 0 0 3px color-mix(in srgb, ${accentColor} 35%, transparent), 0 4px 12px rgba(0,0,0,0.5)`,
        }"
      />
    </div>

    <span class="w-10 text-start font-mono text-[11px] font-medium tabular-nums text-white/75 select-none">
      {{ formatTime(duration) }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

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

const clampedPercent = computed(() =>
  Math.min(100, Math.max(0, Number.isFinite(props.progressPercent) ? props.progressPercent : 0)),
)

const accentColor = computed(() => props.progressColor || 'var(--c-primary, var(--p-500, #2dd4bf))')

const progressStyle = computed(() => ({
  background: accentColor.value,
  boxShadow: `0 0 8px color-mix(in srgb, ${accentColor.value} 45%, transparent), 0 0 18px color-mix(in srgb, ${accentColor.value} 22%, transparent)`,
  transition: 'width 100ms linear, background 0.4s ease, box-shadow 0.3s ease',
  width: `${clampedPercent.value}%`,
}))

function formatTime(s: number) {
  if (!Number.isFinite(s) || s < 0) return '۰:۰۰'
  return formatTimePersian(s)
}

function onSeekClick(e: MouseEvent) {
  if (!props.duration) return
  const bar = e.currentTarget as HTMLElement
  const rect = bar.getBoundingClientRect()
  if (!rect.width) return
  const pct = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100))
  emit('seek', pct)
}

function seekPercent(pct: number) {
  if (!props.duration) return
  emit('seek', Math.min(100, Math.max(0, pct)))
}

function seekRelative(seconds: number) {
  if (!props.duration) return
  emit('seek-relative', seconds)
}
</script>

<style scoped>
@keyframes progress-glow {
  0%,
  100% {
    opacity: 0.55;
  }
  50% {
    opacity: 0.95;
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

.ease-spring {
  transition-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1);
}

@media (prefers-reduced-motion: reduce) {
  .progress-bar-fill,
  .progress-bar-fill::after {
    animation: none;
    transition: none !important;
  }
  .ease-spring {
    transition: none;
  }
}
</style>
