<template>
  <div
    ref="containerRef"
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
      v-if="activeSrc && !allFailed"
      :key="`${activeSrc}#${attemptKey}`"
      ref="imgRef"
      :src="activeSrc"
      :alt="alt"
      :loading="lazy ? 'lazy' : 'eager'"
      :fetchpriority="fetchpriority"
      :decoding="decoding"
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
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import ArtworkFallback from '@/components/common/ArtworkFallback.vue'
import {
  buildCoverCandidates,
  COVER_LOAD_TIMEOUT_MS,
  COVER_RETRY_DELAY_MS,
  shouldRetryCoverUrl,
} from '@/utils/coverFallback'
import { normalizeMediaUrl } from '@/utils/helpers'

interface Props {
  alt?: string
  containerClass?: string
  containerStyle?: string
  decoding?: 'async' | 'auto' | 'sync'
  fallbackIcon?: string
  fallbackSize?: 'lg' | 'md' | 'sm' | 'xs'
  fallbackSrc?: null | string
  fetchpriority?: 'auto' | 'high' | 'low'
  height?: number
  iconSize?: string
  imgClass?: string
  label?: null | string
  lazy?: boolean
  maxRetries?: number
  referrerpolicy?: '' | 'no-referrer' | 'origin' | 'strict-origin-when-cross-origin'
  src?: null | string
  timeoutMs?: number
  trackId?: null | number | string
  variant?: 'album' | 'artist' | 'playlist' | 'track'
  width?: number
}

const props = withDefaults(defineProps<Props>(), {
  alt: '',
  containerClass: '',
  containerStyle: '',
  decoding: 'async',
  fallbackIcon: 'pi pi-music',
  fallbackSize: 'md',
  fallbackSrc: '',
  fetchpriority: undefined,
  height: 400,
  iconSize: '1.5rem',
  imgClass: '',
  label: undefined,
  lazy: true,
  maxRetries: 1,
  referrerpolicy: undefined,
  src: '',
  timeoutMs: COVER_LOAD_TIMEOUT_MS,
  trackId: null,
  variant: 'track',
  width: 400,
})

const emit = defineEmits<{
  error: [event: Event]
  load: [event: Event, url: string]
}>()

const allFailed = ref(false)
const attemptKey = ref(0)
const candidateIndex = ref(0)
const containerRef = ref<HTMLElement | null>(null)
const imgRef = ref<HTMLImageElement | null>(null)
const isInViewport = ref(!props.lazy)
const isLoaded = ref(false)
const retryCount = ref(0)

let observer: IntersectionObserver | null = null
let retryTimeoutId: null | ReturnType<typeof setTimeout> = null
let timeoutId: null | ReturnType<typeof setTimeout> = null

const normalizedSrc = computed(() => (props.src ? (normalizeMediaUrl(props.src) ?? '') : ''))
const normalizedFallbackSrc = computed(() =>
  props.fallbackSrc ? (normalizeMediaUrl(props.fallbackSrc) ?? '') : '',
)

const candidates = computed(() =>
  buildCoverCandidates({
    fallbackSrc: normalizedFallbackSrc.value,
    src: normalizedSrc.value,
    trackId: props.trackId,
  }),
)

const activeSrc = computed(() => candidates.value[candidateIndex.value] ?? '')
const fallbackLabel = computed(() => props.label || props.alt || '')
const showSkeleton = computed(() => Boolean(activeSrc.value && !allFailed.value && !isLoaded.value))

function clearLoadTimeout() {
  if (timeoutId !== null) {
    clearTimeout(timeoutId)
    timeoutId = null
  }
}

function clearRetryTimeout() {
  if (retryTimeoutId !== null) {
    clearTimeout(retryTimeoutId)
    retryTimeoutId = null
  }
}

function clearTimers() {
  clearLoadTimeout()
  clearRetryTimeout()
}

function disconnectObserver() {
  if (observer) {
    observer.disconnect()
    observer = null
  }
}

function shouldArmTimeout(): boolean {
  return !props.lazy || isInViewport.value
}

function startLoadTimeout() {
  clearLoadTimeout()
  if (!activeSrc.value || allFailed.value || isLoaded.value) return
  if (!shouldArmTimeout() || props.timeoutMs <= 0) return

  timeoutId = setTimeout(() => {
    if (!isLoaded.value && !allFailed.value) {
      advanceOrFail(new Event('timeout'), true)
    }
  }, props.timeoutMs)
}

function advanceOrFail(event: Event, isTimeout: boolean) {
  clearTimers()
  const currentUrl = activeSrc.value

  // 1 bounded retry for transient errors on non-presigned URLs only.
  // On timeout, skip retrying the hung URL and move straight to fallback.
  if (!isTimeout && retryCount.value < props.maxRetries && shouldRetryCoverUrl(currentUrl)) {
    retryCount.value += 1
    retryTimeoutId = setTimeout(() => {
      retryTimeoutId = null
      if (!isLoaded.value && !allFailed.value) {
        attemptKey.value += 1
        startLoadTimeout()
      }
    }, COVER_RETRY_DELAY_MS)
    return
  }

  // Advance to next candidate (e.g. explicit fallbackSrc or /api/v1/player/tracks/:id/cover).
  if (candidateIndex.value + 1 < candidates.value.length) {
    candidateIndex.value += 1
    retryCount.value = 0
    attemptKey.value = 0
    isLoaded.value = false
    startLoadTimeout()
    return
  }

  allFailed.value = true
  emit('error', event)
}

function observeContainer() {
  disconnectObserver()
  if (!props.lazy || isInViewport.value) return
  if (typeof IntersectionObserver === 'undefined') return
  const el = containerRef.value
  if (!el) return

  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          isInViewport.value = true
          disconnectObserver()
          if (!isLoaded.value && !allFailed.value && activeSrc.value) {
            startLoadTimeout()
          }
          break
        }
      }
    },
    { rootMargin: '200px' },
  )
  observer.observe(el)
}

function checkAlreadyLoaded() {
  const img = imgRef.value
  if (img && img.complete && img.naturalWidth > 0 && activeSrc.value && !allFailed.value) {
    clearTimers()
    isLoaded.value = true
    emit('load', new Event('load'), activeSrc.value)
  }
}

watch(
  () => props.lazy,
  (lazy) => {
    if (!lazy) {
      isInViewport.value = true
      disconnectObserver()
      startLoadTimeout()
    } else if (!isInViewport.value) {
      clearLoadTimeout()
      observeContainer()
    }
  },
)

watch(
  candidates,
  (next) => {
    clearTimers()
    candidateIndex.value = 0
    retryCount.value = 0
    attemptKey.value = 0
    isLoaded.value = false
    allFailed.value = false
    if (next.length > 0 && shouldArmTimeout()) {
      startLoadTimeout()
    }
  },
  { immediate: true },
)

function retryFailedCover() {
  if (!allFailed.value || candidates.value.length === 0) return
  clearTimers()
  allFailed.value = false
  isLoaded.value = false
  candidateIndex.value = 0
  retryCount.value = 0
  attemptKey.value += 1
  if (shouldArmTimeout()) {
    startLoadTimeout()
  }
}

function handleOnline() {
  retryFailedCover()
}

function handleVisibilityChange() {
  if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
    retryFailedCover()
  }
}

onMounted(() => {
  observeContainer()
  checkAlreadyLoaded()
  if (typeof window !== 'undefined') {
    window.addEventListener('online', handleOnline)
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange)
  }
})

onBeforeUnmount(() => {
  clearTimers()
  disconnectObserver()
  if (typeof window !== 'undefined') {
    window.removeEventListener('online', handleOnline)
  }
  if (typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  }
})

function onError(event: Event) {
  advanceOrFail(event, false)
}

function onLoad(event: Event) {
  clearTimers()
  isLoaded.value = true
  emit('load', event, activeSrc.value)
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
