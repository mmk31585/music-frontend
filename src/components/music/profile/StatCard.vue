<template>
  <div class="stat-card relative flex flex-col gap-1.5 rounded-2xl p-4 sm:p-5">
    <div class="flex items-center justify-between gap-2">
      <div
        class="stat-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
        :style="iconStyle"
      >
        <component :is="iconComponent" aria-hidden="true" class="h-4 w-4" />
      </div>
      <div
        v-if="trend !== undefined"
        class="stat-trend inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums"
        :class="trend >= 0 ? 'stat-trend--up' : 'stat-trend--down'"
      >
        <span aria-hidden="true">{{ trend >= 0 ? '▲' : '▼' }}</span>
        <span>{{ toPersianDigits(Math.abs(trend)) }}٪</span>
      </div>
    </div>

    <p
      class="mt-1 truncate text-2xl font-black tabular-nums sm:text-[1.65rem]"
      :class="displayText === '—' ? 'stat-value--empty' : 'stat-value'"
    >
      {{ displayText }}
    </p>
    <p v-if="sub" class="stat-sub truncate text-xs">{{ sub }}</p>
    <p class="stat-label mt-auto pt-1 text-xs font-medium">{{ label }}</p>
  </div>
</template>

<script setup lang="ts">
import { Award, Clock, Heart, Music, Sparkles, Star } from 'lucide-vue-next'
import { computed, onMounted, ref, watch } from 'vue'

import { toPersianDigits } from '@/utils/persian'

const props = defineProps<{
  animated?: boolean
  color?: string
  icon: string
  label: string
  sub?: string
  trend?: number
  value: string
}>()

const ICON_MAP = {
  award: Award,
  clock: Clock,
  heart: Heart,
  music: Music,
  sparkles: Sparkles,
  star: Star,
} as const

const iconComponent = computed(
  () => ICON_MAP[props.icon as keyof typeof ICON_MAP] ?? Sparkles,
)

const displayValue = ref(props.value)

function animateCountUp(target: string, duration = 700) {
  const num = parseInt(target.replace(/[^0-9]/g, ''), 10)
  if (Number.isNaN(num)) {
    displayValue.value = target
    return
  }
  const suffix = target.replace(/[0-9.]/g, '')
  const startTime = performance.now()
  const reduceMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduceMotion) {
    displayValue.value = target
    return
  }

  function tick(now: number) {
    const elapsed = now - startTime
    const progress = Math.min(elapsed / duration, 1)
    const eased = 1 - Math.pow(1 - progress, 3)
    const current = Math.round(num * eased)
    displayValue.value = `${current}${suffix}`
    if (progress < 1) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

onMounted(() => {
  if (props.animated) animateCountUp(props.value)
  else displayValue.value = props.value
})

watch(
  () => props.value,
  (next) => {
    displayValue.value = next
  },
)

const displayText = computed(() =>
  displayValue.value === '—' ? '—' : toPersianDigits(displayValue.value),
)

const iconStyle = computed(() => ({
  backgroundColor: props.color
    ? `color-mix(in srgb, ${props.color} 14%, transparent)`
    : undefined,
  color: props.color || undefined,
}))
</script>

<style scoped>
.stat-card {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 82%, transparent);
  backdrop-filter: blur(16px);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  box-shadow: var(--shadow-card, 0 12px 32px rgba(0, 0, 0, 0.22));
  transition:
    transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.stat-card:hover {
  transform: translateY(-2px);
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 86%, transparent);
  border-color: var(--border-default, rgba(255, 255, 255, 0.1));
}

.stat-icon {
  background: color-mix(in srgb, var(--surface-3, #1a1c24) 85%, transparent);
  color: var(--accent, var(--c-primary, #10b981));
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.05));
}

.stat-value {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.stat-value--empty {
  color: var(--text-muted, var(--c-text-muted, rgba(255, 255, 255, 0.28)));
}

.stat-sub {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.45)));
}

.stat-label {
  color: var(--text-secondary, rgba(255, 255, 255, 0.58));
}

.stat-trend--up {
  background: var(--success-subtle, rgba(16, 185, 129, 0.12));
  color: var(--success, #10b981);
}

.stat-trend--down {
  background: var(--danger-subtle, rgba(239, 68, 68, 0.12));
  color: var(--danger, #ef4444);
}

@media (prefers-reduced-motion: reduce) {
  .stat-card {
    transition: none;
  }
  .stat-card:hover {
    transform: none;
  }
}
</style>
