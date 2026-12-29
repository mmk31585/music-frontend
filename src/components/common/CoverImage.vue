<template>
  <div
    :class="['relative overflow-hidden', containerClass]"
    :style="containerStyle"
    :aria-label="alt"
    role="img"
  >
    <!-- Subtle shimmer skeleton while external cover is loading -->
    <div
      v-if="showSkeleton"
      class="cover-skeleton absolute inset-0"
      aria-hidden="true"
    />

    <img
      v-if="resolvedSrc && !hasError"
      ref="imgRef"
      :src="resolvedSrc"
      :alt="alt"
      :loading="lazy ? 'lazy' : undefined"
      :referrerpolicy="referrerpolicy"
      class="h-full w-full object-cover transition-opacity duration-300"
      :class="[imgClass, isLoaded ? 'opacity-100' : 'opacity-0']"
      :width="width"
      :height="height"
      @error="onError"
      @load="onLoad"
    />
    <ArtworkFallback
      v-else
      :label="fallbackLabel"
      :variant="variant"
      :size="fallbackSize"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import ArtworkFallback from '@/components/common/ArtworkFallback.vue'
import { COVER_LOAD_TIMEOUT_MS } from '@/utils/coverFallback'
import { normalizeMediaUrl } from '@/utils/helpers'

interface Props {
  alt?: string
  containerClass?: string
  containerStyle?: string
  fallbackIcon?: string
  fallbackSize?: 'lg' | 'md' | 'sm' | 'xs'
  height?: number
  iconSize?: string
  imgClass?: string
  label?: null | string
  lazy?: boolean
  referrerpolicy?: '' | 'no-referrer' | 'origin' | 'strict-origin-when-cross-origin'
  src?: null | string
  timeoutMs?: number
  variant?: 'album' | 'artist' | 'playlist' | 'track'
  width?: number
}

const props = withDefaults(defineProps<Props>(), {
  alt: '',
  containerClass: '',
  containerStyle: '',
  fallbackIcon: 'pi pi-music',
  fallbackSize: 'md',
  height: 400,
  iconSize: '1.5rem',
  imgClass: '',
  label: undefined,
  lazy: true,
  referrerpolicy: undefined,
  src: '',
  timeoutMs: COVER_LOAD_TIMEOUT_MS,
  variant: 'track',
  width: 400,
})

const emit = defineEmits(['load', 'error'])

const hasError = ref(false)
const isLoaded = ref(false)
const imgRef = ref<HTMLImageElement | null>(null)
let timeoutId: null | ReturnType<typeof setTimeout> = null

const resolvedSrc = computed(() => {
  if (!props.src) return ''
  return normalizeMediaUrl(props.src) ?? ''
})

const fallbackLabel = computed(() => props.label || props.alt || '')
const showSkeleton = computed(() => Boolean(resolvedSrc.value && !hasError.value && !isLoaded.value))

function clearLoadTimeout() {
  if (timeoutId !== null) {
    clearTimeout(timeoutId)
    timeoutId = null
  }
}

function startLoadTimeout() {
  clearLoadTimeout()
  if (!resolvedSrc.value || props.timeoutMs <= 0) return
  timeoutId = setTimeout(() => {
    if (!isLoaded.value) {
      hasError.value = true
      emit('error', new Event('timeout'))
    }
  }, props.timeoutMs)
}

watch(
  resolvedSrc,
  (next) => {
    clearLoadTimeout()
    hasError.value = false
    isLoaded.value = false
    if (next) {
      startLoadTimeout()
    }
  },
  { immediate: true },
)

onBeforeUnmount(clearLoadTimeout)

function onError(event: Event) {
  clearLoadTimeout()
  hasError.value = true
  emit('error', event)
}

function onLoad(event: Event) {
  clearLoadTimeout()
  isLoaded.value = true
  emit('load', event)
}
</script>

<style scoped>
.cover-skeleton {
  background: linear-gradient(
    90deg,
    var(--c-surface-container, var(--surface-2, #14151c)) 0%,
    var(--surface-3, #1e202b) 50%,
    var(--c-surface-container, var(--surface-2, #14151c)) 100%
  );
  background-size: 200% 100%;
  animation: cover-shimmer 1.4s ease-in-out infinite;
}

@keyframes cover-shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cover-skeleton {
    animation: none;
  }
}
</style>
