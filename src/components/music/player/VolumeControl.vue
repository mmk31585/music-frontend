<template>
  <div class="flex items-center gap-1.5" :dir="dir">
    <button
      type="button"
      class="relative flex h-9 w-9 items-center justify-center rounded-full text-white/45 transition-colors duration-150 hover:bg-white/6 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 disabled:pointer-events-none disabled:opacity-25"
      :aria-label="muted ? 'Unmute' : 'Mute'"
      @click="$emit('mute')"
    >
      <VolumeX v-if="muted || volume === 0" class="h-4 w-4" aria-hidden="true" />
      <Volume2 v-else class="h-4 w-4" aria-hidden="true" />
    </button>

    <div class="relative w-20 h-6 flex items-center">
      <input
        type="range"
        class="player-range"
        :min="0"
        :max="1"
        :step="0.01"
        :value="muted ? 0 : volume"
        :style="{
          '--range-progress': `${(muted ? 0 : volume) * 100}%`,background: progressColor,
        }"
        @input="onVolume"
        @change="onVolume"
        aria-label="Volume"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Volume2, VolumeX } from 'lucide-vue-next'

import { useRTL } from '@/composables/useRTL'

interface Props {
  muted: boolean
  progressColor?: string
  volume: number
}

defineProps<Props>()
const emit = defineEmits<{
  mute: []
  volume: [value: number]
}>()

const { dir } = useRTL()

function onVolume(e: Event) {
  const val = (e.target as HTMLInputElement).valueAsNumber
  emit('volume', val)
}
</script>
