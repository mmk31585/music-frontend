<script lang="ts">
export interface MarqueeMetrics {
  distancePx: number
  durationMs: number
  overflowPx: number
  overflows: boolean
}

const DEFAULT_SPEED_PX_PER_SEC = 36
const DEFAULT_PAUSE_MS = 1800
const MIN_TRAVEL_MS = 2200
const MAX_DURATION_MS = 26000
// Matches CSS keyframe stops: 0%-12% start pause, 12%-50% scroll, 50%-62% end pause, 62%-100% return.
const TRAVEL_PORTION = 0.76

/**
 * Pure helper computing overflow distance and animation timing for MarqueeText.
 * In RTL containers, text starts on the inline-start (right) edge and overflows left,
 * so shifting to the end requires a positive translateX(+overflowPx).
 */
export function computeMarqueeMetrics(
  clientWidth: number,
  scrollWidth: number,
  dir: 'ltr' | 'rtl',
  speed = DEFAULT_SPEED_PX_PER_SEC,
  pauseMs = DEFAULT_PAUSE_MS,
): MarqueeMetrics {
  const safeClient = Math.max(0, Number.isFinite(clientWidth) ? clientWidth : 0)
  const safeScroll = Math.max(0, Number.isFinite(scrollWidth) ? scrollWidth : 0)
  const rawOverflow = Math.ceil(safeScroll - safeClient)

  if (safeClient <= 0 || rawOverflow <= 1) {
    return {
      distancePx: 0,
      durationMs: 0,
      overflowPx: 0,
      overflows: false,
    }
  }

  const safeSpeed = Math.max(12, Number.isFinite(speed) ? speed : DEFAULT_SPEED_PX_PER_SEC)
  const safePause = Math.max(0, Number.isFinite(pauseMs) ? pauseMs : DEFAULT_PAUSE_MS)
  const travelMs = Math.max(MIN_TRAVEL_MS, (rawOverflow / safeSpeed) * 1000)
  const totalFromPause = travelMs * 2 + safePause * 2
  const totalFromRatio = (travelMs * 2) / TRAVEL_PORTION
  const durationMs = Math.min(MAX_DURATION_MS, Math.round(Math.max(totalFromPause, totalFromRatio)))

  return {
    distancePx: dir === 'rtl' ? rawOverflow : -rawOverflow,
    durationMs,
    overflowPx: rawOverflow,
    overflows: true,
  }
}
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { detectTextDirection } from '@/utils/persian'

const props = withDefaults(
  defineProps<{
    /** When false, disables scrolling and renders static ellipsized text. */
    active?: boolean
    /** Text alignment when content fits inside the container. */
    align?: 'center' | 'end' | 'start'
    /** HTML element tag for the outer viewport. */
    as?: string
    /** Explicit direction or automatic detection from first strong Unicode character. */
    dir?: 'auto' | 'ltr' | 'rtl'
    /** Width of the soft edge fade mask in pixels while overflowing. */
    fadeWidthPx?: number
    /** Desired pause duration at start and end of each scroll cycle (ms). */
    pauseMs?: number
    /** Scroll speed in pixels per second. */
    speed?: number
    /** Text content to render. */
    text: string
    /** Optional classes applied to the inner text element. */
    textClass?: string
  }>(),
  {
    active: true,
    align: 'start',
    as: 'span',
    dir: 'auto',
    fadeWidthPx: 14,
    pauseMs: DEFAULT_PAUSE_MS,
    speed: DEFAULT_SPEED_PX_PER_SEC,
    textClass: '',
  },
)

const viewportRef = ref<HTMLElement | null>(null)
const textRef = ref<HTMLElement | null>(null)
const metrics = ref<MarqueeMetrics>({
  distancePx: 0,
  durationMs: 0,
  overflowPx: 0,
  overflows: false,
})

// Incrementing restarts CSS animation smoothly from offset 0 when track/text changes.
const animKey = ref(0)

const resolvedDir = computed<'ltr' | 'rtl'>(() => {
  if (props.dir === 'ltr' || props.dir === 'rtl') return props.dir
  return detectTextDirection(props.text)
})

const shouldAnimate = computed(() => props.active && metrics.value.overflows)

const viewportStyle = computed(() => {
  const fade = Math.max(4, Math.min(28, props.fadeWidthPx))
  const style: Record<string, string> = {
    '--marquee-fade': `${fade}px`,
  }
  if (!shouldAnimate.value) {
    style.textAlign =
      props.align === 'center' ? 'center' : props.align === 'end' ? 'end' : 'start'
  }
  return style
})

const trackStyle = computed(() => {
  if (!shouldAnimate.value) return undefined
  return {
    '--marquee-distance': `${metrics.value.distancePx}px`,
    '--marquee-duration': `${metrics.value.durationMs}ms`,
  }
})

let resizeObserver: null | ResizeObserver = null
let rafId: null | number = null

function measure() {
  const viewport = viewportRef.value
  const textEl = textRef.value
  if (!viewport || !textEl) return

  const clientWidth = viewport.clientWidth
  const scrollWidth = Math.max(textEl.scrollWidth, textEl.getBoundingClientRect().width)
  metrics.value = computeMarqueeMetrics(
    clientWidth,
    scrollWidth,
    resolvedDir.value,
    props.speed,
    props.pauseMs,
  )
}

function scheduleMeasure() {
  if (rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
    cancelAnimationFrame(rafId)
  }
  void nextTick(() => {
    if (typeof requestAnimationFrame !== 'undefined') {
      rafId = requestAnimationFrame(() => {
        rafId = null
        measure()
      })
    } else {
      measure()
    }
  })
}

watch(
  () => [props.text, props.dir, props.speed, props.pauseMs] as const,
  () => {
    animKey.value += 1
    scheduleMeasure()
  },
)

onMounted(() => {
  scheduleMeasure()

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      scheduleMeasure()
    })
    if (viewportRef.value) resizeObserver.observe(viewportRef.value)
    if (textRef.value) resizeObserver.observe(textRef.value)
  }

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    void document.fonts.ready.then(() => {
      scheduleMeasure()
    })
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  if (rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
    cancelAnimationFrame(rafId)
    rafId = null
  }
})

defineExpose({ measure, metrics, resolvedDir, shouldAnimate })
</script>

<template>
  <component
    :is="as"
    ref="viewportRef"
    :dir="resolvedDir"
    class="marquee-viewport"
    :class="{
      'is-overflowing': shouldAnimate,
      'is-centered': align === 'center' && !shouldAnimate,
      'is-rtl': resolvedDir === 'rtl',
    }"
    :style="viewportStyle"
  >
    <span
      :key="animKey"
      ref="textRef"
      class="marquee-track"
      :class="[textClass, { 'is-animating': shouldAnimate }]"
      :style="trackStyle"
    >
      <bdi>{{ text }}</bdi>
    </span>
  </component>
</template>

<style scoped>
.marquee-viewport {
  display: block;
  position: relative;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
}

.marquee-viewport.is-centered {
  text-align: center;
}

.marquee-viewport.is-overflowing {
  -webkit-mask-image: linear-gradient(
    to right,
    transparent 0,
    #000 var(--marquee-fade, 14px),
    #000 calc(100% - var(--marquee-fade, 14px)),
    transparent 100%
  );
  mask-image: linear-gradient(
    to right,
    transparent 0,
    #000 var(--marquee-fade, 14px),
    #000 calc(100% - var(--marquee-fade, 14px)),
    transparent 100%
  );
}

.marquee-track {
  display: inline-block;
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: bottom;
}

.marquee-track.is-animating {
  max-width: none;
  overflow: visible;
  text-overflow: clip;
  will-change: transform;
  animation: muse-marquee-scroll var(--marquee-duration, 10s) linear infinite;
}

.marquee-viewport:hover .marquee-track.is-animating,
.marquee-viewport:focus-within .marquee-track.is-animating {
  animation-play-state: paused;
}

@keyframes muse-marquee-scroll {
  0%,
  12% {
    transform: translate3d(0, 0, 0);
  }
  50%,
  62% {
    transform: translate3d(var(--marquee-distance, 0px), 0, 0);
  }
  100% {
    transform: translate3d(0, 0, 0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .marquee-viewport.is-overflowing {
    -webkit-mask-image: none;
    mask-image: none;
  }

  .marquee-track.is-animating {
    animation: none !important;
    transform: none !important;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    will-change: auto;
  }
}
</style>
