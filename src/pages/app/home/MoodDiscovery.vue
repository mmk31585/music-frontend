<template>
  <section class="mt-12">
    <div class="mb-5">
      <p class="text-[10px] font-bold tracking-[0.3em] text-white/30 uppercase">Discover by mood</p>
      <h2
        class="mt-1 text-start text-xl font-bold text-white md:text-2xl"
        style="letter-spacing: -0.02em"
      >
        What's your mood?
      </h2>
    </div>
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      <button
        v-for="mood in moods"
        :key="mood.id"
        type="button"
        class="group focus-visible:ring-spotify relative flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl p-4 text-center transition-transform duration-300 hover:scale-[1.03] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden"
        :style="{ background: mood.gradient }"
        @click="$emit('select', mood.id)"
      >
        <div
          class="absolute inset-0 rounded-2xl border-2 border-white/0 transition-transform duration-300 group-hover:border-white/15"
        />
        <component :is="mood.icon" class="relative z-10 h-8 w-8 text-white drop-shadow-lg" />
        <span class="relative z-10 text-sm font-bold text-white drop-shadow-xl">{{
          mood.label
        }}</span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { CloudSun, Coffee, Heart, Moon, Music, Sunset, Waves, Zap } from 'lucide-vue-next'
import { h } from 'vue'

interface MoodItem {
  gradient: string
  icon: ReturnType<typeof h>
  id: string
  label: string
}

defineEmits<{
  select: [moodId: string]
}>()

const moods: MoodItem[] = [
  {
    gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    icon: h(Heart),
    id: 'happy',
    label: 'Happy',
  },
  {
    gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    icon: h(CloudSun),
    id: 'chill',
    label: 'Chill',
  },
  {
    gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    icon: h(Zap),
    id: 'energetic',
    label: 'Energetic',
  },
  {
    gradient: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
    icon: h(Music),
    id: 'focus',
    label: 'Focus',
  },
  {
    gradient: 'linear-gradient(135deg, #0c3483 0%, #a2b6df 100%)',
    icon: h(Moon),
    id: 'night',
    label: 'Night',
  },
  {
    gradient: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
    icon: h(Coffee),
    id: 'morning',
    label: 'Morning',
  },
  {
    gradient: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
    icon: h(Sunset),
    id: 'sunset',
    label: 'Sunset',
  },
  {
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    icon: h(Waves),
    id: 'ambient',
    label: 'Ambient',
  },
  {
    gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    icon: h(Heart),
    id: 'romantic',
    label: 'Romantic',
  },
  {
    gradient: 'linear-gradient(135deg, #f12711 0%, #f5af19 100%)',
    icon: h(Zap),
    id: 'workout',
    label: 'Workout',
  },
]
</script>
