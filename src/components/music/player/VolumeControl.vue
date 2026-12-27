<template>
  <div dir="ltr" class="flex items-center gap-1" :style="{ '--vol-accent': accentColor }">
    <button
      type="button"
      class="vol-btn hover:bg-surface-active focus-visible:ring-accent/50 relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:ring-2 focus-visible:outline-none active:scale-95"
      :class="muted || volume === 0 ? 'text-secondary' : 'vol-btn--active'"
      :aria-label="muted || volume === 0 ? 'وصل صدا' : 'بی‌صدا کردن'"
      :aria-pressed="muted || volume === 0"
      :title="muted || volume === 0 ? 'وصل صدا' : 'بی‌صدا کردن'"
      @click="$emit('mute')"
    >
      <VolumeX v-if="muted || volume === 0" class="h-4 w-4" aria-hidden="true" />
      <Volume1 v-else-if="volume < 0.5" class="h-4 w-4" aria-hidden="true" />
      <Volume2 v-else class="h-4 w-4" aria-hidden="true" />
    </button>

    <div class="relative flex h-6 w-16 items-center xl:w-24">
      <input
        type="range"
        dir="ltr"
        class="player-range vol-range"
        :min="0"
        :max="1"
        :step="0.01"
        :value="effectiveVolume"
        :style="{
          '--accent-color': accentColor,
          '--range-progress': `${effectiveVolume * 100}%`,
        }"
        aria-label="تنظیم صدا"
        :aria-valuetext="`${Math.round(effectiveVolume * 100)} درصد`"
        @input="onVolume"
        @change="onVolume"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Volume1, Volume2, VolumeX } from 'lucide-vue-next'
import { computed } from 'vue'

interface Props {
  muted: boolean
  progressColor?: string
  volume: number
}

const props = defineProps<Props>()
const emit = defineEmits<{
  mute: []
  volume: [value: number]
}>()

const accentColor = computed(() => props.progressColor || 'var(--c-primary, var(--p-500, #2dd4bf))')

const effectiveVolume = computed(() => {
  if (props.muted) return 0
  return Math.min(1, Math.max(0, Number.isFinite(props.volume) ? props.volume : 0))
})

function onVolume(e: Event) {
  const val = (e.target as HTMLInputElement).valueAsNumber
  if (Number.isFinite(val)) {
    emit('volume', Math.min(1, Math.max(0, val)))
  }
}
</script>

<style scoped>
.vol-btn {
  transition:
    color 380ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 150ms ease,
    transform 120ms ease;
}

.vol-btn--active {
  color: color-mix(in srgb, var(--vol-accent) 85%, var(--text-primary, #ffffff));
}

.vol-btn:hover {
  color: var(--vol-accent);
}

.vol-range:hover::-webkit-slider-thumb,
.vol-range:focus-visible::-webkit-slider-thumb,
.vol-range:active::-webkit-slider-thumb {
  background: var(--vol-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--vol-accent) 32%, transparent);
}

.vol-range:hover::-moz-range-thumb,
.vol-range:focus-visible::-moz-range-thumb,
.vol-range:active::-moz-range-thumb {
  background: var(--vol-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--vol-accent) 32%, transparent);
}

@media (prefers-reduced-motion: reduce) {
  .vol-btn {
    transition: none;
  }
}
</style>
