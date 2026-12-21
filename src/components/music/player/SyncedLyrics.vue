<template>
  <div
    class="lyrics-experience relative flex h-full w-full flex-col overflow-hidden"
    :data-motion="prefersReducedMotion ? 'reduce' : 'allow'"
  >
    <!-- Empty state -->
    <div
      v-if="lines.length === 0"
      dir="rtl"
      class="flex h-full flex-col items-center justify-center gap-3 px-6 text-center"
    >
      <div
        class="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5"
      >
        <AlignLeft aria-hidden="true" class="h-6 w-6 text-white/35" />
      </div>
      <p class="text-sm font-semibold text-white/75">متن این آهنگ هنوز در دسترس نیست</p>
      <p class="max-w-xs text-xs leading-relaxed text-white/45">
        اگر متن آهنگ اضافه شود، می‌توانی آن را هم‌زمان با موسیقی دنبال کنی.
      </p>
    </div>

    <template v-else>
      <!-- Top controls: reading mode switcher + font scale toggle (outside scroll mask) -->
      <div class="z-10 flex shrink-0 flex-wrap items-center justify-center gap-2 px-4 pt-3 pb-2">
        <div
          role="group"
          aria-label="حالت نمایش متن آهنگ"
          dir="rtl"
          class="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/45 p-1 backdrop-blur-md"
        >
          <button
            v-for="mode in LYRICS_MODE_OPTIONS"
            :key="mode.key"
            type="button"
            :aria-pressed="accessibilityStore.lyricsMode === mode.key"
            class="min-h-8 cursor-pointer rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
            :class="
              accessibilityStore.lyricsMode === mode.key
                ? 'bg-white/20 text-white'
                : 'text-white/70 hover:bg-white/10 hover:text-white'
            "
            @click="accessibilityStore.setLyricsMode(mode.key)"
          >
            {{ mode.label }}
          </button>
        </div>

        <div
          role="group"
          aria-label="اندازه متن آهنگ"
          dir="rtl"
          class="inline-flex items-center gap-0.5 rounded-full border border-white/15 bg-black/45 p-1 backdrop-blur-md"
        >
          <button
            v-for="scale in FONT_SCALE_OPTIONS"
            :key="scale.key"
            type="button"
            :aria-label="scale.ariaLabel"
            :aria-pressed="accessibilityStore.fontScale === scale.key"
            class="min-h-8 cursor-pointer rounded-full px-2.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
            :class="
              accessibilityStore.fontScale === scale.key
                ? 'bg-white/20 text-white'
                : 'text-white/70 hover:bg-white/10 hover:text-white'
            "
            @click="accessibilityStore.setFontScale(scale.key)"
          >
            {{ scale.label }}
          </button>
        </div>
      </div>

      <!-- Masked scroll viewport -->
      <div class="lyrics-scroll-mask relative min-h-0 flex-1 overflow-hidden">
        <div
          ref="containerRef"
          class="scrollbar-none relative h-full w-full overflow-y-auto"
          @wheel.passive="onUserScroll"
          @touchstart.passive="cancelScrollAnimation"
          @touchmove.passive="onUserScroll"
        >
          <!-- Plain non-interactive reading mode -->
          <article
            v-if="accessibilityStore.lyricsMode === 'plain'"
            :dir="isContainerRtl ? 'rtl' : 'ltr'"
            aria-label="متن کامل آهنگ"
            class="mx-auto flex min-h-full max-w-2xl flex-col gap-3 px-6 pt-6 pb-24 md:px-10"
            :class="isContainerRtl ? 'lyrics-font-fa' : 'lyrics-font-latin'"
          >
            <p
              v-for="line in lines"
              :key="line.id"
              :dir="isLineRtl(line.text) ? 'rtl' : 'ltr'"
              class="leading-[2.1] font-medium select-text [text-shadow:0_2px_10px_rgba(0,0,0,0.4)]"
              :class="isLineRtl(line.text) ? 'lyrics-font-fa text-right' : 'lyrics-font-latin text-left'"
              :style="{
                color: tintWhite(props.mutedColor, 0.12, 0.92),
                fontSize: baseFontSize,
              }"
            >
              <bdi>{{ line.text }}</bdi>
            </p>
          </article>

          <!-- Synced / manual scrolling lyrics list -->
          <div
            v-else
            ref="scrollRef"
            :dir="isContainerRtl ? 'rtl' : 'ltr'"
            class="flex flex-col items-center gap-1 pt-[14vh] pb-[28vh]"
          >
            <button
              v-for="(line, idx) in lines"
              :key="line.id"
              :ref="(el) => setLineRef(line.id, el)"
              type="button"
              :dir="isLineRtl(line.text) ? 'rtl' : 'ltr'"
              class="lyric-row w-full max-w-2xl cursor-pointer rounded-2xl px-6 py-2.5 select-none transition-colors hover:bg-white/[0.04] focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none md:px-10"
              :class="isLineRtl(line.text) ? 'lyrics-font-fa text-right' : 'lyrics-font-latin text-left'"
              :style="lineStyle(idx)"
              @click="handleSeek(line.timeSeconds)"
            >
              <span
                class="relative inline-block leading-[2.05]"
                :class="[
                  isLineRtl(line.text) ? 'lyrics-font-fa' : 'lyrics-font-latin',
                  idx === activeIdx && accessibilityStore.lyricsMode !== 'manual'
                    ? 'font-bold'
                    : 'font-medium',
                ]"
                :style="innerSpanStyle(idx, isLineRtl(line.text))"
              >
                <!-- Active line: soft ambient glow pill -->
                <span
                  v-if="idx === activeIdx && accessibilityStore.lyricsMode !== 'manual'"
                  aria-hidden="true"
                  class="pointer-events-none absolute -inset-x-6 -inset-y-2 rounded-3xl blur-md transition-opacity duration-500 ease-out"
                  :class="isLineRtl(line.text) ? 'glow-rtl' : 'glow-ltr'"
                  :style="activeGlowStyle(isLineRtl(line.text))"
                />

                <!-- Karaoke word highlight on active line -->
                <bdi v-if="idx === activeIdx && hasWordTimings(line)" dir="auto" class="relative">
                  <span
                    v-for="(word, wIdx) in line.words"
                    :key="`${line.id}-w-${wIdx}`"
                    class="relative"
                    :style="wordStyle(line, idx, wIdx)"
                    >{{ word.text }}<template v-if="wIdx < line.words.length - 1"> </template></span
                  >
                </bdi>
                <bdi v-else dir="auto" class="relative">{{ line.text }}</bdi>
              </span>
            </button>
          </div>
        </div>
      </div>

      <!-- FollowCurrentLineButton: floating pill shown when auto-follow is paused by user scroll -->
      <Transition name="follow-pill">
        <div
          v-if="showFollowButton"
          class="pointer-events-none absolute inset-x-0 bottom-5 z-20 flex justify-center px-4"
        >
          <button
            type="button"
            data-testid="follow-current-line-btn"
            dir="rtl"
            class="pointer-events-auto inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-white/20 bg-black/65 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/75 focus-visible:outline-none"
            :style="{
              boxShadow: `0 8px 28px rgba(0, 0, 0, 0.45), 0 0 18px ${withAlpha(props.activeColor, 0.28)}`,
            }"
            @click="resumeAutoFollow"
          >
            <LocateFixed aria-hidden="true" class="h-3.5 w-3.5" />
            <span>بازگشت به خط فعال</span>
          </button>
        </div>
      </Transition>
    </template>
  </div>
</template>

<script setup lang="ts">
import { AlignLeft, LocateFixed } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import type { ParsedLine } from '@/composables/lyrics'
import type { FontScale, LyricsMode } from '@/stores/accessibility'

import { useAccessibilityStore } from '@/stores/accessibility'

const LYRICS_MODE_OPTIONS: Array<{ key: LyricsMode; label: string }> = [
  { key: 'synced', label: 'هماهنگ با پخش' },
  { key: 'manual', label: 'مطالعه متن' },
  { key: 'plain', label: 'متن کامل' },
]

const FONT_SCALE_OPTIONS: Array<{ ariaLabel: string; key: FontScale; label: string }> = [
  { ariaLabel: 'اندازه متن کوچک', key: 'default', label: 'کوچک' },
  { ariaLabel: 'اندازه متن متوسط', key: 'large', label: 'متوسط' },
  { ariaLabel: 'اندازه متن بزرگ', key: 'xlarge', label: 'بزرگ' },
]

const RTL_LANG_RE =
  /^(fa|fas|far|persian|farsi|ar|ara|arabic|ur|urd|urdu|he|heb|hebrew|ps|pus|pashto|sd|sindhi|ug|uyghur|yi|yiddish)([-_].*)?$/i
const RTL_CHAR_RE = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
const LTR_CHAR_RE = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF]/

const props = withDefaults(
  defineProps<{
    activeColor?: string
    currentTime: number
    duration: number
    language?: string
    lines: ParsedLine[]
    mutedColor?: string
  }>(),
  {
    language: 'en',
  },
)

const emit = defineEmits<{
  seek: [seconds: number]
}>()

const accessibilityStore = useAccessibilityStore()

const containerRef = ref<HTMLElement | null>(null)
const scrollRef = ref<HTMLElement | null>(null)
const lineRefs = new Map<string, HTMLElement>()
const autoFollowPaused = ref(false)
let isNextScrollInstant = false

function setLineRef(id: string, el: unknown) {
  if (el instanceof HTMLElement) {
    lineRefs.set(id, el)
  } else {
    lineRefs.delete(id)
  }
}

// ── Motion preference (store override or OS setting) ─────────
const systemReducedMotion = ref(
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false,
)
let motionMq: MediaQueryList | null = null
function onMotionChange(e: MediaQueryListEvent) {
  systemReducedMotion.value = e.matches
}

onMounted(() => {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    motionMq = window.matchMedia('(prefers-reduced-motion: reduce)')
    systemReducedMotion.value = motionMq.matches
    motionMq.addEventListener?.('change', onMotionChange)
  }
})

const prefersReducedMotion = computed(() => {
  if (accessibilityStore.motion === 'reduce') return true
  if (accessibilityStore.motion === 'allow') return false
  return systemReducedMotion.value
})

// ── Language vs per-line direction ───────────────────────────
const isPersianLang = computed(() => {
  const lang = props.language?.trim()
  return lang ? RTL_LANG_RE.test(lang) : false
})

function detectLineDirection(text: string): 'ltr' | 'rtl' {
  for (const ch of text) {
    if (RTL_CHAR_RE.test(ch)) return 'rtl'
    if (LTR_CHAR_RE.test(ch)) return 'ltr'
  }
  return isContainerRtl.value ? 'rtl' : 'ltr'
}

function isLineRtl(text: string): boolean {
  return detectLineDirection(text) === 'rtl'
}

const isContainerRtl = computed(() => {
  if (isPersianLang.value) return true
  const nonEmptyLines = props.lines.filter((line) => line.text.trim().length > 0)
  if (nonEmptyLines.length === 0) return false
  let rtlCount = 0
  for (const line of nonEmptyLines) {
    if (RTL_CHAR_RE.test(line.text)) rtlCount++
  }
  return rtlCount > nonEmptyLines.length / 2
})

// Constant base font-size across active/inactive lines (prevents layout shift)
const baseFontSize = computed(() => {
  switch (accessibilityStore.fontScale) {
    case 'large':
      return isContainerRtl.value ? '1.4375rem' : '1.375rem'
    case 'xlarge':
      return isContainerRtl.value ? '1.625rem' : '1.5625rem'
    default:
      return isContainerRtl.value ? '1.25rem' : '1.2rem'
  }
})

// ── Active line index (binary search for synced lines) ───────
const hasSyncedTimestamps = computed(() =>
  props.lines.some((line) => line.isSynced || line.timeSeconds > 0),
)

function findActiveLineIndex(lines: ParsedLine[], currentTime: number): number {
  let low = 0
  let high = lines.length - 1
  let result = -1

  while (low <= high) {
    const mid = (low + high) >>> 1
    if (lines[mid]!.timeSeconds <= currentTime) {
      result = mid
      low = mid + 1
    } else {
      high = mid - 1
    }
  }

  return result
}

const activeIdx = computed(() => {
  const lines = props.lines
  if (lines.length === 0) return -1

  if (hasSyncedTimestamps.value) {
    return findActiveLineIndex(lines, props.currentTime)
  }

  // Unsynced / plain lyrics: proportional fallback based on playback progress
  if (props.duration > 0) {
    const clampedProgress = Math.min(1, Math.max(0, props.currentTime / props.duration))
    return Math.min(Math.floor(clampedProgress * lines.length), lines.length - 1)
  }

  return -1
})

const showFollowButton = computed(
  () =>
    accessibilityStore.lyricsMode === 'synced' &&
    autoFollowPaused.value &&
    activeIdx.value >= 0 &&
    props.lines.length > 0,
)

// ── Scroll positioning & animation ───────────────────────────
let scrollRafId: null | number = null

function cancelScrollAnimation() {
  if (scrollRafId !== null) {
    cancelAnimationFrame(scrollRafId)
    scrollRafId = null
  }
}

function animateScrollTo(container: HTMLElement, targetTop: number, durationMs: number) {
  cancelScrollAnimation()
  const startTop = container.scrollTop
  const delta = targetTop - startTop
  if (durationMs <= 0 || Math.abs(delta) < 1 || prefersReducedMotion.value) {
    container.scrollTop = targetTop
    return
  }

  const startTime = performance.now()
  const easeOutQuart = (t: number) => 1 - (1 - t) ** 4

  const step = (now: number) => {
    const elapsed = now - startTime
    const progress = Math.min(1, elapsed / durationMs)
    container.scrollTop = startTop + delta * easeOutQuart(progress)
    if (progress < 1) {
      scrollRafId = requestAnimationFrame(step)
    } else {
      scrollRafId = null
    }
  }

  scrollRafId = requestAnimationFrame(step)
}

function getScrollDuration(lineDistance: number, instant: boolean): number {
  if (instant || prefersReducedMotion.value) return 0
  if (lineDistance <= 1) return 360
  return Math.min(520, 440 + Math.min(lineDistance - 2, 4) * 20)
}

function getTargetScrollTop(container: HTMLElement, target: HTMLElement): number {
  const containerRect = container.getBoundingClientRect()
  const targetRect = target.getBoundingClientRect()
  const relativeTop = targetRect.top - containerRect.top + container.scrollTop
  const centeredTop = relativeTop - container.clientHeight / 2 + targetRect.height / 2
  const maxScrollTop = Math.max(0, container.scrollHeight - container.clientHeight)
  return Math.min(maxScrollTop, Math.max(0, centeredTop))
}

function handleSeek(seconds: number) {
  if (accessibilityStore.lyricsMode === 'synced') {
    autoFollowPaused.value = false
  }
  emit('seek', seconds)
}

function onUserScroll() {
  cancelScrollAnimation()
  if (accessibilityStore.lyricsMode === 'synced' && props.lines.length > 0) {
    autoFollowPaused.value = true
  }
}

function resumeAutoFollow() {
  autoFollowPaused.value = false
  scrollToActiveLine(activeIdx.value, 2, false)
}

function scrollToActiveLine(idx: number, lineDistance: number, instant = false) {
  const container = containerRef.value
  const line = props.lines[idx]
  if (idx < 0 || !container || !line) return
  const target = lineRefs.get(line.id)
  if (!target) return
  const targetTop = getTargetScrollTop(container, target)
  const durationMs = getScrollDuration(lineDistance, instant)
  animateScrollTo(container, targetTop, durationMs)
}

// Reset state and snap scroll immediately when track lines change
watch(
  () => props.lines,
  (_newLines, _oldLines, onCleanup) => {
    cancelScrollAnimation()
    autoFollowPaused.value = false
    lineRefs.clear()
    isNextScrollInstant = true

    if (accessibilityStore.lyricsMode !== 'synced') return

    const rafId = requestAnimationFrame(() => {
      const container = containerRef.value
      if (!container) return
      if (activeIdx.value >= 0) {
        scrollToActiveLine(activeIdx.value, 0, true)
      } else {
        container.scrollTop = 0
      }
      isNextScrollInstant = false
    })

    onCleanup(() => {
      cancelAnimationFrame(rafId)
    })
  },
)

// Resume auto-follow when switching back to synced mode
watch(
  () => accessibilityStore.lyricsMode,
  (mode) => {
    if (mode === 'synced') {
      autoFollowPaused.value = false
    } else {
      cancelScrollAnimation()
    }
  },
)

// Auto-scroll to active line when synced and not paused by manual user scroll
watch([activeIdx, () => accessibilityStore.lyricsMode], ([idx, mode], [oldIdx], onCleanup) => {
  cancelScrollAnimation()
  if (mode !== 'synced' || autoFollowPaused.value) return

  const instant = isNextScrollInstant
  isNextScrollInstant = false
  const lineDistance = typeof oldIdx === 'number' && oldIdx >= 0 ? Math.abs(idx - oldIdx) : 1

  const rafId = requestAnimationFrame(() => {
    scrollToActiveLine(idx, lineDistance, instant)
  })

  onCleanup(() => {
    cancelAnimationFrame(rafId)
    cancelScrollAnimation()
  })
})

onBeforeUnmount(() => {
  cancelScrollAnimation()
  lineRefs.clear()
  motionMq?.removeEventListener?.('change', onMotionChange)
})

// ── Word-level karaoke validation & styling ──────────────────
function hasWordTimings(line: ParsedLine): boolean {
  if (line.words.length === 0) return false
  if (line.words[0]!.timeSeconds < line.timeSeconds - 0.5) return false

  let prev = -Infinity
  for (const word of line.words) {
    if (!Number.isFinite(word.timeSeconds) || word.timeSeconds < 0) return false
    if (word.timeSeconds < prev) return false
    prev = word.timeSeconds
  }

  return true
}

function parseRgb(color: string | undefined): [number, number, number] | null {
  if (!color) return null
  const c = color.trim()
  if (c.startsWith('#')) {
    const hex = c.slice(1)
    const full =
      hex.length === 3
        ? hex
            .split('')
            .map((ch) => ch + ch)
            .join('')
        : hex.slice(0, 6)
    if (full.length !== 6) return null
    const r = Number.parseInt(full.slice(0, 2), 16)
    const g = Number.parseInt(full.slice(2, 4), 16)
    const b = Number.parseInt(full.slice(4, 6), 16)
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return [r, g, b]
    }
  }
  const rgbMatch = c.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i)
  if (rgbMatch) {
    return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])]
  }
  return null
}

function tintWhite(color: string | undefined, tintRatio: number, alpha = 1): string {
  const rgb = parseRgb(color)
  if (!rgb) return `rgba(255, 255, 255, ${alpha})`
  const r = Math.round(255 * (1 - tintRatio) + rgb[0] * tintRatio)
  const g = Math.round(255 * (1 - tintRatio) + rgb[1] * tintRatio)
  const b = Math.round(255 * (1 - tintRatio) + rgb[2] * tintRatio)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function withAlpha(color: string | undefined, alpha: number): string {
  const rgb = parseRgb(color) ?? [168, 85, 247]
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
}

const transitionCss = computed(() =>
  prefersReducedMotion.value
    ? 'opacity 0.15s ease'
    : 'opacity 0.42s ease, color 0.38s ease, text-shadow 0.45s ease',
)

function activeGlowStyle(isRtlLine: boolean): Record<string, string> {
  const position = isRtlLine ? '78% 50%' : '22% 50%'
  const primary = withAlpha(props.activeColor, 0.22)
  const secondary = props.mutedColor ? withAlpha(props.mutedColor, 0.12) : 'transparent'
  return {
    background: `radial-gradient(ellipse at ${position}, ${primary} 0%, ${secondary} 48%, transparent 74%)`,
  }
}

function innerSpanStyle(idx: number, isRtlLine: boolean): Record<string, string> {
  const isActive = idx === activeIdx.value && accessibilityStore.lyricsMode !== 'manual'
  return {
    fontSize: baseFontSize.value,
    letterSpacing: isRtlLine ? '0em' : isActive ? '-0.01em' : '0em',
    transform: isActive ? 'translate3d(0, 0, 0) scale(1.03)' : 'translate3d(0, 0, 0) scale(1)',
    transformOrigin: isRtlLine ? 'right center' : 'left center',
    transition: prefersReducedMotion.value
      ? 'none'
      : 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
  }
}

// ── Line opacity/style (cinematic hierarchy, no heavy blur) ──
function lineStyle(idx: number): Record<string, string> {
  const isManual = accessibilityStore.lyricsMode === 'manual'
  const active = activeIdx.value

  if (active < 0) {
    return {
      color: tintWhite(props.mutedColor, 0.18, 0.92),
      opacity: isManual ? '0.88' : '0.52',
      textShadow: '0 2px 10px rgba(0, 0, 0, 0.34)',
      transition: transitionCss.value,
    }
  }

  const dist = Math.abs(idx - active)

  // Active line — bold, bright, crisp with layered depth + ambient glow
  if (dist === 0 && !isManual) {
    const outerShadow = props.mutedColor
      ? `, 0 0 54px ${withAlpha(props.mutedColor, 0.22)}`
      : ''
    return {
      color: '#fff',
      opacity: '1',
      textShadow: `0 2px 14px rgba(0, 0, 0, 0.55), 0 0 22px ${withAlpha(props.activeColor, 0.42)}, 0 0 42px ${withAlpha(props.activeColor, 0.2)}${outerShadow}`,
      transition: transitionCss.value,
    }
  }

  // Manual reading mode — keep all lines crisp for effortless reading
  if (isManual) {
    return {
      color: tintWhite(props.mutedColor, 0.12, 0.92),
      opacity: '0.88',
      textShadow: '0 2px 10px rgba(0, 0, 0, 0.34)',
      transition: transitionCss.value,
    }
  }

  // Past lines (already sung) — gentle fade, still comfortably readable
  if (idx < active) {
    const fade = dist === 1 ? 0.54 : dist === 2 ? 0.48 : Math.max(0.36, 0.56 - dist * 0.05)
    return {
      color: tintWhite(props.mutedColor, 0.22, 0.9),
      opacity: String(fade),
      textShadow: '0 1px 8px rgba(0, 0, 0, 0.3)',
      transition: transitionCss.value,
    }
  }

  // Upcoming lines — readable anticipation
  const fade = dist === 1 ? 0.62 : dist === 2 ? 0.56 : Math.max(0.4, 0.64 - dist * 0.05)
  return {
    color: tintWhite(props.mutedColor, 0.14, 0.95),
    opacity: String(fade),
    textShadow: '0 2px 10px rgba(0, 0, 0, 0.34)',
    transition: transitionCss.value,
  }
}

function wordStyle(line: ParsedLine, lineIdx: number, wordIdx: number): Record<string, string> {
  const t = props.currentTime
  const word = line.words[wordIdx]
  if (!word) return { color: 'rgba(255,255,255,0.44)' }

  const nextWord = line.words[wordIdx + 1]
  const nextLine = props.lines[lineIdx + 1]
  const start = word.timeSeconds
  const lineEnd = line.endTimeSeconds ?? nextLine?.timeSeconds ?? line.timeSeconds + 4
  const end = nextWord ? nextWord.timeSeconds : lineEnd

  const isSung = t >= end
  const isActive = t >= start && t < end
  const progress =
    isActive && end > start ? Math.min(1, (t - start) / (end - start)) : isActive ? 1 : 0

  return {
    color: isActive ? '#fff' : isSung ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.44)',
    textShadow: isActive
      ? `0 2px 10px rgba(0, 0, 0, 0.45), 0 0 ${14 + progress * 18}px ${withAlpha(props.activeColor, 0.52)}`
      : '0 1px 8px rgba(0, 0, 0, 0.35)',
    transition: prefersReducedMotion.value
      ? 'none'
      : 'color 140ms ease-out, text-shadow 140ms ease-out',
  }
}
</script>

<style scoped>
.lyrics-font-fa,
.lyrics-font-fa * {
  font-family: 'IRANYekanWeb', 'Vazirmatn', 'Lexend', 'Inter', system-ui, -apple-system, sans-serif !important;
}

.lyrics-font-latin,
.lyrics-font-latin * {
  font-family: 'Lexend', 'Inter', 'IRANYekanWeb', 'Vazirmatn', system-ui, -apple-system, sans-serif !important;
}

.lyrics-scroll-mask {
  -webkit-mask-image: linear-gradient(
    to bottom,
    transparent 0%,
    rgba(0, 0, 0, 0.45) 6%,
    black 15%,
    black 82%,
    rgba(0, 0, 0, 0.45) 93%,
    transparent 100%
  );
  mask-image: linear-gradient(
    to bottom,
    transparent 0%,
    rgba(0, 0, 0, 0.45) 6%,
    black 15%,
    black 82%,
    rgba(0, 0, 0, 0.45) 93%,
    transparent 100%
  );
}

.scrollbar-none {
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.scrollbar-none::-webkit-scrollbar {
  display: none;
}

/* RTL vs LTR glow pill shifting */
.glow-ltr {
  transform-origin: left center;
}

.glow-rtl {
  transform-origin: right center;
}

.follow-pill-enter-active,
.follow-pill-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.follow-pill-enter-from,
.follow-pill-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

.lyrics-experience[data-motion='reduce'] * {
  transition-duration: 0.01ms !important;
  animation-duration: 0.01ms !important;
  scroll-behavior: auto !important;
}
</style>
