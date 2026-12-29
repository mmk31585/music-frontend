<template>
  <Transition name="bar-slide">
    <div
      v-if="currentTrack"
      key="mobile-bar"
      role="region"
      aria-label="پخش‌کننده کوچک موسیقی"
      class="fixed inset-x-2 z-45 select-none md:hidden"
      style="
        bottom: calc(4.55rem + max(0.625rem, env(safe-area-inset-bottom, 0px)));
        padding-left: env(safe-area-inset-left, 0px);
        padding-right: env(safe-area-inset-right, 0px);
      "
    >
      <div
        class="bg-surface-1/94 relative flex touch-pan-y items-center gap-2 overflow-hidden rounded-2xl border border-white/[0.1] p-1.5 ps-2 pe-1.5 shadow-[0_10px_32px_rgba(0,0,0,0.6)] backdrop-blur-2xl"
        :style="swipeStyle"
        @touchstart="onSwipeStart"
        @touchmove="onSwipeMove"
        @touchend="onSwipeEnd"
        @touchcancel="onSwipeCancel"
      >
        <!-- Artwork background blur -->
        <img
          v-if="coverUrl && !imgFailed"
          :src="coverUrl"
          alt=""
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-20 blur-2xl"
          @error="imgFailed = true"
        />
        <div
          class="from-surface-1/90 via-surface-1/75 to-surface-1/90 pointer-events-none absolute inset-0 bg-linear-to-r"
          aria-hidden="true"
        />

        <!-- Track button (artwork + metadata, no nested buttons!) -->
        <button
          type="button"
          class="focus-visible:ring-accent/60 relative flex min-h-[44px] min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-xl text-start focus-visible:ring-2 focus-visible:outline-none"
          aria-label="باز کردن پخش‌کننده تمام‌صفحه"
          @click="$emit('open-fullscreen')"
        >
          <div class="border-border-default h-11 w-11 shrink-0 overflow-hidden rounded-xl border shadow-md">
            <img
              v-if="coverUrl && !imgFailed"
              :src="coverUrl"
              :alt="title"
              class="h-full w-full object-cover"
              loading="lazy"
              @error="imgFailed = true"
            />
            <div
              v-else
              class="from-accent/25 via-accent/10 to-surface-2 flex h-full w-full items-center justify-center bg-linear-to-br"
            >
              <Music class="text-tertiary h-5 w-5" aria-hidden="true" />
            </div>
          </div>

          <div class="min-w-0 flex-1 space-y-0.5">
            <p class="mobile-track-title text-primary text-[13.5px] font-semibold">
              <MarqueeText :text="title" />
            </p>
            <p class="mobile-track-artist text-secondary text-xs font-medium">
              <MarqueeText :text="artistName" :speed="32" />
            </p>
            <p
              v-if="deviceName"
              class="text-accent mt-0.5 flex items-center gap-1 truncate text-[10px] leading-none font-semibold"
            >
              <span class="bg-accent h-1.5 w-1.5 shrink-0 rounded-full" aria-hidden="true" />
              <span class="truncate">{{ deviceName }}</span>
            </p>
          </div>
        </button>

        <!-- Transport controls (sibling of track button, kept LTR for icon semantics) -->
        <div dir="ltr" class="relative flex shrink-0 items-center gap-0.5">
          <GuestPlayGate action="play" @proceed="props.togglePlayPause" #default="{ proceed }">
            <button
              type="button"
              class="focus-visible:ring-accent/60 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full shadow-lg transition-transform active:scale-95 focus-visible:ring-2 focus-visible:outline-none disabled:opacity-40"
              :style="playBtnStyle"
              :disabled="!props.currentTrack || props.isLoadingTrack"
              :aria-label="playAriaLabel"
              :aria-busy="props.isLoadingTrack || props.isBuffering"
              @click="props.isPlaying ? props.togglePlayPause() : proceed()"
            >
              <Loader2
                v-if="props.isLoadingTrack || props.isBuffering"
                class="animate-spin-slow h-5 w-5"
                aria-hidden="true"
              />
              <Pause v-else-if="props.isPlaying" class="h-5 w-5" aria-hidden="true" />
              <Play v-else class="h-5 w-5 translate-x-[1px]" aria-hidden="true" />
            </button>
          </GuestPlayGate>

          <button
            type="button"
            class="text-secondary hover:bg-surface-active hover:text-primary focus-visible:ring-accent/50 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-transform active:scale-95 focus-visible:ring-2 focus-visible:outline-none disabled:opacity-30"
            :disabled="!props.hasNext"
            aria-label="آهنگ بعدی"
            @click="$emit('play-next')"
          >
            <SkipForward class="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <!-- Mini progress strip along bottom edge (LTR) -->
        <div
          dir="ltr"
          class="bg-surface-active pointer-events-none absolute inset-x-0 bottom-0 h-0.5"
          aria-hidden="true"
        >
          <div
            class="mobile-progress-fill h-full transition-[width] duration-150"
            :style="{
              background: accentColor,
              width: `${clampedProgress}%`,
            }"
          />
        </div>
      </div>

      <div
        v-if="playbackError"
        role="alert"
        class="mt-1.5 flex items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-950/90 px-4 py-1.5 text-xs text-red-300 backdrop-blur-md"
      >
        <AlertCircle class="h-4 w-4 shrink-0" aria-hidden="true" />
        <span class="truncate">{{ playbackError }}</span>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { AlertCircle, Loader2, Music, Pause, Play, SkipForward } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'

import type { PlaybackTrack } from '@/services/api/player'

import GuestPlayGate from '@/components/common/GuestPlayGate.vue'
import MarqueeText from '@/components/common/MarqueeText.vue'
import { getTextColor } from '@/utils/helpers'

interface Props {
  artistName: string
  coverUrl: null | string
  currentTrack: null | PlaybackTrack
  deviceName?: string
  hasNext: boolean
  isBuffering: boolean
  isLoadingTrack: boolean
  isPlaying: boolean
  playbackError: null | string
  progressColor?: string
  progressPercent?: number
  title: string
  togglePlayPause: () => void
}

const props = withDefaults(defineProps<Props>(), {
  progressPercent: 0,
})

const emit = defineEmits<{
  'open-fullscreen': []
  'play-next': []
  'play-previous': []
}>()

// ── Swipe gestures (left=next, right=previous, up=fullscreen) ─────
const swipeOffsetX = ref(0)
const isSwiping = ref(false)
let touchStartX = 0
let touchStartY = 0
let swipeActive = false

const swipeStyle = computed(() => {
  if (!isSwiping.value && swipeOffsetX.value === 0) return undefined
  return {
    transform: swipeOffsetX.value ? `translateX(${swipeOffsetX.value}px)` : undefined,
    transition: isSwiping.value ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
  }
})

function onSwipeStart(e: TouchEvent) {
  const target = e.target as HTMLElement | null
  if (target?.closest('button')) {
    swipeActive = false
    return
  }
  const touch = e.touches[0]
  if (!touch) return
  touchStartX = touch.clientX
  touchStartY = touch.clientY
  swipeActive = true
  isSwiping.value = false
  swipeOffsetX.value = 0
}

function onSwipeMove(e: TouchEvent) {
  if (!swipeActive) return
  const touch = e.touches[0]
  if (!touch) return
  const dx = touch.clientX - touchStartX
  const dy = touch.clientY - touchStartY
  if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
    isSwiping.value = true
    swipeOffsetX.value = Math.max(-72, Math.min(72, dx * 0.6))
  }
}

function onSwipeEnd(e: TouchEvent) {
  if (!swipeActive) return
  swipeActive = false
  const touch = e.changedTouches[0]
  if (touch) {
    const dx = touch.clientX - touchStartX
    const dy = touch.clientY - touchStartY
    const absX = Math.abs(dx)
    const absY = Math.abs(dy)
    if (absX > 52 && absX > absY * 1.2) {
      if (dx < 0) emit('play-next')
      else emit('play-previous')
    } else if (dy < -44 && absY > absX * 1.2) {
      emit('open-fullscreen')
    }
  }
  isSwiping.value = false
  swipeOffsetX.value = 0
}

function onSwipeCancel() {
  swipeActive = false
  isSwiping.value = false
  swipeOffsetX.value = 0
}

const imgFailed = ref(false)

watch(
  () => props.coverUrl,
  () => {
    imgFailed.value = false
  },
)

const accentColor = computed(() => props.progressColor || 'var(--c-primary, var(--p-500, #2dd4bf))')

const clampedProgress = computed(() =>
  Math.min(100, Math.max(0, Number.isFinite(props.progressPercent) ? props.progressPercent : 0)),
)

const playBtnStyle = computed(() => {
  const bg = accentColor.value
  const fg = /^#[0-9a-f]{6}$/i.test(bg) ? getTextColor(bg, '#08090c', '#ffffff') : '#ffffff'
  return {
    background: bg,
    color: fg,
  }
})

const playAriaLabel = computed(() => {
  if (props.isLoadingTrack || props.isBuffering) return 'در حال بارگذاری'
  return props.isPlaying ? 'مکث' : 'پخش'
})
</script>

<style scoped>
.mobile-track-title,
.mobile-track-artist {
  line-height: 1.35;
}

.bar-slide-enter-active {
  transition:
    transform 320ms cubic-bezier(0.19, 1, 0.22, 1),
    opacity 240ms ease;
}
.bar-slide-leave-active {
  transition:
    transform 220ms ease-in,
    opacity 180ms ease;
}
.bar-slide-enter-from,
.bar-slide-leave-to {
  opacity: 0;
  transform: translateY(100%);
}

@keyframes spin-slow {
  to {
    transform: rotate(360deg);
  }
}
.animate-spin-slow {
  animation: spin-slow 1.2s linear infinite;
}

@media (prefers-reduced-motion: reduce) {
  .bar-slide-enter-active,
  .bar-slide-leave-active {
    transition: none;
  }
  .bar-slide-enter-from,
  .bar-slide-leave-to {
    opacity: 1;
    transform: none;
  }
  .animate-spin-slow {
    animation: none;
  }
  .mobile-progress-fill {
    transition: none;
  }
}
</style>
