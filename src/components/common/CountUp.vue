<template>
  <span>{{ formattedValue }}</span>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import { useLocaleStore } from '@/stores/locale'

const props = withDefaults(
  defineProps<{
    duration?: number
    to: number
  }>(),
  { duration: 1000 },
)

const localeStore = useLocaleStore()
const current = ref(0)
let animationId: null | number = null

const formattedValue = computed(() =>
  current.value.toLocaleString(localeStore.locale === 'fa' ? 'fa-IR' : 'en-US'),
)

function animate() {
  if (prefersReducedMotion()) {
    current.value = props.to
    return
  }

  const startTime = performance.now()
  const startValue = 0
  const delta = props.to - startValue

  function step(now: number) {
    const elapsed = now - startTime
    const progress = Math.min(elapsed / props.duration, 1)
    const eased = 1 - (1 - progress) * (1 - progress)
    current.value = Math.round(startValue + delta * eased)

    if (progress < 1) {
      animationId = requestAnimationFrame(step)
    }
  }

  animationId = requestAnimationFrame(step)
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

watch(
  () => props.to,
  () => {
    if (animationId) cancelAnimationFrame(animationId)
    animate()
  },
)

onMounted(() => animate())
</script>
