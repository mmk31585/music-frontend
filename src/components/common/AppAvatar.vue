<template>
  <div
    class="relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10"
    :class="sizeClass"
    :style="showFallback ? { background: fallbackStyle.background } : undefined"
    :aria-label="fullName"
    role="img"
  >
    <img
      v-if="resolvedSrc && !hasError"
      :src="resolvedSrc"
      :alt="fullName"
      referrerpolicy="no-referrer"
      loading="lazy"
      class="h-full w-full object-cover"
      @error="onError"
    />
    <span
      v-else
      class="flex h-full w-full items-center justify-center font-bold select-none"
      :style="{ color: fallbackStyle.accent }"
    >
      {{ monogram || '?' }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { getMonogram, getMonogramStyle } from '@/utils/coverFallback'
import { normalizeMediaUrl } from '@/utils/helpers'

type AvatarProps = {
  fullName?: string
  size?: 'lg' | 'md' | 'sm'
  src?: null | string
}

const props = withDefaults(defineProps<AvatarProps>(), {
  fullName: '',
  size: 'md',
  src: null,
})

const hasError = ref(false)

const resolvedSrc = computed(() => {
  if (!props.src) return ''
  const trimmed = props.src.trim()
  if (!trimmed) return ''
  return normalizeMediaUrl(trimmed) ?? trimmed
})

watch(resolvedSrc, () => {
  hasError.value = false
})

const monogram = computed(() => getMonogram(props.fullName))
const fallbackStyle = computed(() => getMonogramStyle(props.fullName || 'user'))
const showFallback = computed(() => !resolvedSrc.value || hasError.value)

const sizeClass = computed(() => {
  switch (props.size) {
    case 'lg':
      return 'h-12 w-12 text-base'
    case 'sm':
      return 'h-7 w-7 text-xs'
    default:
      return 'h-9 w-9 text-sm'
  }
})

const onError = () => {
  hasError.value = true
}
</script>

<style scoped>
/* Avatar base styles are applied via Tailwind classes */
</style>
