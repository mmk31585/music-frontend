<template>
  <span
    v-if="value !== undefined && value !== null"
    class="inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold"
    :class="badgeClass"
  >
    {{ displayValue }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  value?: null | number | string
  variant?: 'count' | 'default' | 'new'
}>()

const badgeClass = computed(() => {
  switch (props.variant) {
    case 'count':
      return 'bg-surface-active text-secondary'
    case 'new':
      return 'bg-accent-subtle text-accent'
    default:
      return 'bg-surface-active text-secondary'
  }
})

const displayValue = computed(() => {
  if (props.variant === 'new') return 'NEW'
  return String(props.value ?? '')
})
</script>
