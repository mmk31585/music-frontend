<template>
  <div
    :class="[
      'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10',
      sizeClass,
    ]"
    :style="showFallback ? { background: fallbackStyle.background } : undefined"
    :aria-label="alt || fullName"
    role="img"
  >
    <img
      v-if="resolvedSrc && !hasError"
      :src="resolvedSrc"
      :alt="alt || fullName"
      referrerpolicy="no-referrer"
      loading="lazy"
      class="h-full w-full rounded-full object-cover"
      @error="onError"
    />
    <span
      v-else
      class="flex h-full w-full items-center justify-center font-bold select-none"
      :class="textSizeClass"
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

interface Props {
  alt?: string
  fullName?: string
  size?: 'lg' | 'md' | 'sm' | 'xl'
  src?: null | string
}

const props = withDefaults(defineProps<Props>(), {
  alt: '',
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

const label = computed(() => props.fullName || props.alt || '')
const monogram = computed(() => getMonogram(label.value))
const fallbackStyle = computed(() => getMonogramStyle(label.value || 'user'))
const showFallback = computed(() => !resolvedSrc.value || hasError.value)

const sizeClass = computed(() => {
  switch (props.size) {
    case 'lg':
      return 'h-10 w-10'
    case 'md':
      return 'h-8 w-8'
    case 'sm':
      return 'h-6 w-6'
    case 'xl':
      return 'h-16 w-16'
    default:
      return 'h-8 w-8'
  }
})

const textSizeClass = computed(() => {
  switch (props.size) {
    case 'lg':
      return 'text-sm'
    case 'sm':
      return 'text-[10px]'
    case 'xl':
      return 'text-xl'
    default:
      return 'text-xs'
  }
})

function onError() {
  hasError.value = true
}
</script>

<style scoped></style>
