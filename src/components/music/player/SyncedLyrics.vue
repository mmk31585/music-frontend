<template>
  <div class="lyrics-scroll-mask relative h-full w-full overflow-hidden">
    <div ref="containerRef" class="h-full w-full scrollbar-none overflow-y-auto">
    <!-- Empty state -->
    <div
      v-if="lines.length === 0"
      dir="rtl"
      class="flex h-full flex-col items-center justify-center gap-3 px-6 text-center"
    >
      <div class="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
        <AlignLeft aria-hidden="true" class="h-6 w-6 text-white/35" />
      </div>
      <p class="text-sm font-semibold text-white/60">متن آهنگی ثبت نشده است</p>
      <p class="text-xs text-white/35">در صورت افزوده شدن متن، به‌صورت هم‌زمان نمایش داده می‌شود</p>
    </div>

    <template v-else>
      <!-- Compact keyboard-accessible lyrics reading mode switcher -->
      <div class="sticky top-0 z-10 flex justify-center px-4 pt-3 pb-2">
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
            class="min-h-9 cursor-pointer rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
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
      </div>

      <!-- Plain non-interactive reading mode -->
      <article
        v-if="accessibilityStore.lyricsMode === 'plain'"
        :dir="isRtl ? 'rtl' : 'ltr'"
        aria-label="متن ساده آهنگ"
        class="mx-auto flex min-h-full max-w-2xl flex-col gap-3 px-6 pt-6 pb-24 md:px-10"
        :class="isRtl ? 'lyrics-font-fa text-right' : 'lyrics-font-latin text-left'"
      >
        <p
          v-for="(line, idx) in lines"
          :key="idx"
          class="text-lg leading-[2.1] font-medium text-white/92 select-text"
          :class="isRtl ? 'lyrics-font-fa' : 'lyrics-font-latin'"
        >
          {{ line.text }}
        </p>
      </article>

      <!-- Synced / manual scrolling lyrics list -->
      <div
        v-else
        ref="scrollRef"
        class="flex flex-col items-center gap-1 pt-[14vh] pb-[28vh]"
      >
        <button
          v-for="(line, idx) in lines"
          :key="idx"
          :ref="
            (el) => {
              if (el) lineRefs[idx] = el as HTMLElement
            }
          "
          type="button"
          class="lyric-row w-full max-w-2xl cursor-pointer rounded-2xl px-6 py-2.5 select-none transition-colors hover:bg-white/[0.04] focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none md:px-10"
          :class="isRtl ? 'lyrics-font-fa text-right' : 'lyrics-font-latin text-left'"
          :dir="isRtl ? 'rtl' : 'ltr'"
          :style="lineStyle(idx)"
          @click="emit('seek', line.timeSeconds)"
        >
          <span
            class="relative inline-block leading-[2.05]"
            :dir="isRtl ? 'rtl' : 'ltr'"
            :class="[
              isRtl ? 'lyrics-font-fa text-right' : 'lyrics-font-latin text-left',
              idx === activeIdx ? 'font-bold' : 'font-medium',
            ]"
            :style="{
              fontSize: idx === activeIdx ? (isRtl ? '1.55rem' : '1.5rem') : (isRtl ? '1.12rem' : '1.08rem'),
              letterSpacing: isRtl ? '0em' : idx === activeIdx ? '-0.015em' : '0em',
            }"
          >
            <!-- Active line: soft ambient glow pill -->
            <span
              v-if="idx === activeIdx"
              aria-hidden="true"
              class="pointer-events-none absolute -inset-x-5 -inset-y-1.5 rounded-2xl transition-opacity duration-500 ease-out"
              :class="isRtl ? 'glow-rtl' : 'glow-ltr'"
              :style="{
                background: `radial-gradient(ellipse at ${isRtl ? '80% 50%' : '20% 50%'}, ${props.activeColor || '#a855f7'}26 0%, transparent 72%)`,
              }"
            />

            <!-- Karaoke word highlight on active line -->
            <template v-if="idx === activeIdx && hasWordTimings(line)">
              <span
                v-for="(word, wIdx) in line.words"
                :key="wIdx"
                class="relative"
                :style="wordStyle(line, wIdx)"
                >{{ word.text }}&nbsp;</span
              >
            </template>
            <template v-else>
              <span class="relative">{{ line.text }}</span>
            </template>
          </span>
        </button>
      </div>
    </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AlignLeft } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import type { ParsedLine } from '@/composables/lyrics'
import type { LyricsMode } from '@/stores/accessibility'

import { useAccessibilityStore } from '@/stores/accessibility'

const LYRICS_MODE_OPTIONS: Array<{ key: LyricsMode; label: string }> = [
  { key: 'synced', label: 'هماهنگ' },
  { key: 'manual', label: 'مطالعه دستی' },
  { key: 'plain', label: 'متن ساده' },
]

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
const lineRefs = ref<HTMLElement[]>([])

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

// ── Active line index ────────────────────────
const activeIdx = computed(() => {
  const t = props.currentTime
  for (let i = props.lines.length - 1; i >= 0; i--) {
    if (t >= props.lines[i]!.timeSeconds) return i
  }
  // Plain lyrics: estimate position
  if (props.lines.length > 0 && props.duration > 0 && props.lines[0]!.timeSeconds === 0) {
    const progress = t / props.duration
    return Math.min(Math.floor(progress * props.lines.length), props.lines.length - 1)
  }
  return -1
})

const scrollRef = ref<HTMLElement | null>(null)

// ── Auto-scroll to active line (paused in manual & plain modes) ─
// We do NOT clear lineRefs manually — Vue's template ref callbacks
// automatically update the array when the v-for re-renders.
let scrollTimer: null | ReturnType<typeof setTimeout> = null

watch(
  [activeIdx, () => accessibilityStore.lyricsMode],
  ([idx, mode], _old, onCleanup) => {
    if (scrollTimer) {
      clearTimeout(scrollTimer)
      scrollTimer = null
    }
    if (mode !== 'synced') return

    scrollTimer = setTimeout(() => {
      const container = containerRef.value
      if (idx < 0 || !container) return
      const target = lineRefs.value[idx]
      if (target) {
        const targetTop = Math.max(
          0,
          target.offsetTop - container.clientHeight / 2 + target.clientHeight / 2,
        )
        container.scrollTo({
          behavior: prefersReducedMotion.value ? 'auto' : 'smooth',
          top: targetTop,
        })
      }
    }, 16)

    onCleanup(() => {
      if (scrollTimer) clearTimeout(scrollTimer)
    })
  },
)

onBeforeUnmount(() => {
  if (scrollTimer) clearTimeout(scrollTimer)
  motionMq?.removeEventListener?.('change', onMotionChange)
})

// ── Word-level karaoke style (smooth gradient reveal) ─────────
function hasWordTimings(line: ParsedLine): boolean {
  return line.words.length > 0 && line.words[0]!.timeSeconds >= 0
}

const transitionCss = computed(() =>
  prefersReducedMotion.value
    ? 'opacity 0.15s ease'
    : 'transform 0.48s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.42s ease, color 0.35s ease',
)

// ── Line opacity/style based on distance (compositor-only transforms) ─────
function lineStyle(idx: number): Record<string, string> {
  const isManual = accessibilityStore.lyricsMode === 'manual'
  const active = activeIdx.value
  if (active < 0) {
    return {
      color: '#fff',
      opacity: isManual ? '0.82' : '0.32',
      transform: isManual ? 'none' : 'translate3d(0, 0, 0) scale(0.96)',
      transition: transitionCss.value,
    }
  }

  const dist = Math.abs(idx - active)

  // Active line — bold, bright, crisp
  if (dist === 0) {
    return {
      color: '#fff',
      opacity: '1',
      textShadow: `0 0 36px ${props.activeColor || 'rgba(168,85,247,0.4)'}`,
      transform: 'translate3d(0, 0, 0) scale(1)',
      transition: transitionCss.value,
    }
  }

  // Manual reading mode — keep all lines crisp for effortless reading
  if (isManual) {
    return {
      color: 'rgba(255,255,255,0.88)',
      opacity: '0.8',
      transform: 'none',
      transition: transitionCss.value,
    }
  }

  // Past lines (already sung) — gentle fade
  if (idx < active) {
    const fade = Math.max(0.16, 0.52 - dist * 0.12)
    return {
      color: 'rgba(255,255,255,0.78)',
      opacity: String(fade),
      transform: `translate3d(0, ${Math.min(dist * 1.5, 6)}px, 0) scale(${Math.max(0.9, 1 - dist * 0.032)})`,
      transition: transitionCss.value,
    }
  }

  // Upcoming lines — readable anticipation
  const fade = Math.max(0.22, 0.62 - dist * 0.1)
  return {
    color: 'rgba(255,255,255,0.92)',
    opacity: String(fade),
    transform: `translate3d(0, ${Math.max(-dist * 1.5, -6)}px, 0) scale(${Math.max(0.91, 1 - dist * 0.028)})`,
    transition: transitionCss.value,
  }
}

function wordStyle(line: ParsedLine, wordIdx: number): Record<string, string> {
  const t = props.currentTime
  const word = line.words[wordIdx]
  if (!word) return { color: 'rgba(255,255,255,0.34)' }

  const nextWord = line.words[wordIdx + 1]
  const start = word.timeSeconds >= 0 ? word.timeSeconds : line.timeSeconds
  const end = nextWord?.timeSeconds ?? line.timeSeconds + 4

  const isSung = t >= end
  const isActive = t >= start && t < end
  const progress =
    isActive && end > start ? Math.min(1, (t - start) / (end - start)) : isActive ? 1 : 0

  return {
    color: isActive ? '#fff' : isSung ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.34)',
    textShadow: isActive
      ? `0 0 ${12 + progress * 16}px ${props.activeColor || 'rgba(168,85,247,0.45)'}`
      : 'none',
    transition: 'color 120ms ease-out, text-shadow 120ms ease-out',
  }
}
const isRtl = computed(() => {
  const lang = props.language?.trim().toLowerCase()
  if (
    /^(fa|fas|far|persian|farsi|ar|ara|arabic|ur|urd|urdu|he|heb|hebrew|ps|pus|pashto|sd|sindhi|ug|uyghur|yi|yiddish)([-_].*)?$/.test(
      lang ?? '',
    )
  ) {
    return true
  }
  return props.lines.slice(0, 6).some((l) => /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(l.text))
})
</script>

<style scoped>
.lyrics-font-fa,
.lyrics-font-fa * {
  font-family: 'IRANYekanWeb', 'Vazirmatn', system-ui, -apple-system, sans-serif !important;
}

.lyrics-font-latin,
.lyrics-font-latin * {
  font-family: 'Lexend', 'Inter', system-ui, -apple-system, sans-serif !important;
}

.lyrics-scroll-mask {
  -webkit-mask-image: linear-gradient(to bottom, transparent 0%, black 10%, black 88%, transparent 100%);
  mask-image: linear-gradient(to bottom, transparent 0%, black 10%, black 88%, transparent 100%);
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

@media (prefers-reduced-motion: reduce) {
  * {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
</style>
