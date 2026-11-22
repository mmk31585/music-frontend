<template>
  <section class="mt-12">
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div
        v-for="widget in widgets"
        :key="widget.label"
        class="flex items-center gap-3 rounded-xl border border-white/[4%] bg-white/[1%] px-4 py-3"
      >
        <div
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
          :class="widget.bgClass"
        >
          <component :is="widget.icon" class="h-4 w-4" :class="widget.iconClass" />
        </div>
        <div>
          <p class="text-lg font-bold text-white">{{ widget.value }}</p>
          <p class="text-[11px] text-white/40">{{ widget.label }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { Award, BarChart3, Clock, Headphones } from 'lucide-vue-next'
import { h } from 'vue'

interface Widget {
  bgClass: string
  icon: ReturnType<typeof h>
  iconClass: string
  label: string
  value: string
}

defineProps<{
  minutesListened?: number
  streak?: number
  topGenre?: string
  tracksPlayed?: number
}>()

const widgets: Widget[] = [
  {
    bgClass: 'bg-spotify/15',
    icon: h(Clock),
    iconClass: 'text-spotify',
    label: 'Minutes Listened',
    value: '—',
  },
  {
    bgClass: 'bg-aurora-purple/15',
    icon: h(Headphones),
    iconClass: 'text-aurora-purple',
    label: 'Tracks Played',
    value: '—',
  },
  {
    bgClass: 'bg-amber-500/15',
    icon: h(Award),
    iconClass: 'text-amber-400',
    label: 'Top Genre',
    value: '—',
  },
  {
    bgClass: 'bg-rose-500/15',
    icon: h(BarChart3),
    iconClass: 'text-rose-300',
    label: 'Day Streak',
    value: '—',
  },
]
</script>
