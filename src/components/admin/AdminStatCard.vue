<template>
  <div
    dir="rtl"
    class="glass-panel border-border-subtle hover:border-border-hover group relative overflow-hidden rounded-2xl border p-5 transition-colors duration-300 motion-reduce:transition-none"
  >
    <!-- Subtle hover glow anchored at logical end edge -->
    <div
      class="pointer-events-none absolute -top-6 -inset-e-6 h-24 w-24 rounded-full opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-100 motion-reduce:transition-none"
      :class="glowColor"
      aria-hidden="true"
    />

    <div class="relative flex items-start justify-between gap-3">
      <div class="min-w-0 flex-1">
        <p class="text-tertiary text-xs font-medium">{{ label }}</p>

        <p class="text-primary mt-2 text-3xl font-bold tabular-nums">
          <span
            v-if="loading"
            class="bg-surface-active inline-block h-8 w-16 animate-pulse rounded-lg motion-reduce:animate-none"
          />
          <template v-else>{{ formattedValue }}</template>
        </p>

        <p v-if="hint" class="text-tertiary mt-2 text-xs leading-relaxed">{{ hint }}</p>
      </div>

      <div
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors motion-reduce:transition-none"
        :class="iconBgClass"
      >
        <i aria-hidden="true" :class="[icon, 'text-sm', iconColorClass]" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { toPersianDigits } from '@/utils/persian'

const props = withDefaults(
  defineProps<{
    color?: 'amber' | 'blue' | 'emerald' | 'purple'
    hint?: string
    icon?: string
    label: string
    loading?: boolean
    value: number
  }>(),
  {
    color: 'emerald',
    icon: 'pi pi-chart-bar',
    loading: false,
  },
)

const formattedValue = computed(() => {
  if (props.value >= 1000) {
    const compact = (props.value / 1000).toFixed(1).replace(/\.0$/, '')
    return `${toPersianDigits(compact)} هزار`
  }
  return toPersianDigits(props.value)
})

const colorMap = {
  amber: {
    glow: 'bg-warning-subtle',
    iconBg: 'bg-warning-subtle group-hover:bg-warning/20',
    iconColor: 'text-warning',
  },
  blue: {
    glow: 'bg-info-subtle',
    iconBg: 'bg-info-subtle group-hover:bg-info/20',
    iconColor: 'text-info',
  },
  emerald: {
    glow: 'bg-accent-glow',
    iconBg: 'bg-accent-subtle group-hover:bg-accent/20',
    iconColor: 'text-accent',
  },
  purple: {
    glow: 'bg-purple-500/20',
    iconBg: 'bg-purple-500/12 group-hover:bg-purple-500/20',
    iconColor: 'text-purple-400',
  },
}

const glowColor = computed(() => colorMap[props.color].glow)
const iconBgClass = computed(() => colorMap[props.color].iconBg)
const iconColorClass = computed(() => colorMap[props.color].iconColor)
</script>
