<template>
  <div dir="ltr" class="flex items-center gap-1">
    <button
      type="button"
      class="text-secondary hover:bg-surface-active hover:text-primary focus-visible:ring-accent/50 relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none active:scale-95"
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
        class="player-range"
        :min="0"
        :max="1"
        :step="0.01"
        :value="effectiveVolume"
        :style="{
          '--accent-color': progressColor || 'var(--c-primary, var(--p-500, #2dd4bf))',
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
