<template>
  <div class="bg-surface-overlay ring-border-default rounded-2xl p-4 ring-1">
    <h3 class="text-tertiary mb-3 text-xs font-semibold tracking-wider uppercase">Genre DNA</h3>

    <!-- Segmented gradient bar -->
    <div
      v-if="items.length > 0"
      class="flex h-3 overflow-hidden rounded-full"
      role="img"
      :aria-label="ariaLabel"
    >
      <div
        v-for="g in items"
        :key="g.name"
        class="h-full transition-transform duration-500 first:rounded-s-full last:rounded-e-full"
        :style="{ width: g.percent + '%', backgroundColor: g.color }"
      />
    </div>
    <div v-else class="bg-surface-overlay flex h-3 overflow-hidden rounded-full" />

    <!-- Legend chips -->
    <div v-if="items.length > 0" class="mt-3 flex flex-wrap gap-2">
      <span
        v-for="g in items"
        :key="g.name"
        class="text-secondary ring-border-default inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium ring-1"
      >
        <span class="h-2 w-2 shrink-0 rounded-full" :style="{ backgroundColor: g.color }" />
        {{ g.name }}
        <span class="text-muted tabular-nums">{{ g.percent }}%</span>
      </span>
    </div>
    <p v-else class="text-muted mt-1 text-[11px]">Not enough data yet</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  genres: { color?: string; name: string; percent: number }[]
}>()

const GENRE_COLORS: Record<string, string> = {
  alternative: '#06b6d4',
  ambient: '#818cf8',
  blues: '#3b82f6',
  classical: '#60a5fa',
  country: '#f97316',
  dance: '#c084fc',
  electronic: '#8b5cf6',
  folk: '#84cc16',
  hip_hop: '#fbbf24',
  indie: '#06b6d4',
  instrumental: '#94a3b8',
  jazz: '#34d399',
  latin: '#e11d48',
  metal: '#6b7280',
  'persian classical': '#22d3ee',
  'persian folk': '#f43f5e',
  'persian pop': '#1db954',
  pop: '#f472b6',
  'r&b': '#a855f7',
  rap: '#f59e0b',
  reggae: '#16a34a',
  rock: '#ef4444',
  soul: '#fb923c',
  traditional: '#d946ef',
}

function getColor(name: string): string {
  const key = name.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]/g, '')
  return (
    GENRE_COLORS[key] ||
    GENRE_COLORS[Object.keys(GENRE_COLORS)[name.length % Object.keys(GENRE_COLORS).length]!]!
  )
}

const items = computed(() =>
  props.genres.map((g) => ({
    ...g,
    color: g.color || getColor(g.name),
  })),
)

const ariaLabel = computed(() => {
  return items.value.map((g) => `${g.name} ${g.percent}%`).join(', ')
})
</script>
