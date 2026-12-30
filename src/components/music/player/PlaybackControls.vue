<template>
  <div
    class="flex w-full max-w-xl flex-col items-center gap-1.5 px-2"
    role="group"
    aria-label="کنترل‌های پخش"
  >
    <!-- Playback Controls Row (kept LTR for universal media transport ergonomics) -->
    <div
      dir="ltr"
      class="flex items-center justify-center gap-2 sm:gap-3"
      role="group"
      aria-label="دکمه‌های کنترل پخش"
    >
      <!-- Shuffle -->
      <div ref="shuffleWrapRef" class="relative">
        <button
          ref="shuffleBtnRef"
          type="button"
          class="hover:bg-surface-active focus-visible:ring-accent/50 relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none active:scale-95 disabled:pointer-events-none disabled:opacity-30"
          :class="
            props.shuffleMode !== 'off'
              ? 'hover:bg-white/10'
              : 'text-secondary hover:text-primary'
          "
          :style="props.shuffleMode !== 'off' ? { color: effectiveAccent } : undefined"
          :disabled="props.disabled || !props.currentTrack"
          :aria-label="shuffleAriaLabel"
          :aria-expanded="showShuffleMenu"
          aria-haspopup="menu"
          :title="shuffleAriaLabel"
          @click="toggleShuffleMenu"
          @keydown.escape="closeMenu('shuffle')"
        >
          <ShuffleModeIcon :mode="props.shuffleMode" icon-class="h-4 w-4" />
        </button>

        <!-- Shuffle mode selector popup (teleported to body so it never clips off the player bar) -->
        <Teleport to="body">
          <Transition name="fade-scale">
            <div
              v-if="showShuffleMenu"
              ref="shuffleMenuRef"
              dir="rtl"
              role="menu"
              tabindex="-1"
              aria-label="انتخاب حالت پخش تصادفی"
              class="border-border-default bg-surface-popover pointer-events-auto fixed z-[9999] max-h-[calc(100dvh-24px)] w-48 max-w-[calc(100vw-24px)] overflow-y-auto rounded-xl border p-1.5 shadow-2xl"
              :style="shuffleMenuStyle"
              @keydown="onMenuKeydown($event, 'shuffle')"
            >
              <button
                v-for="(mode, idx) in shuffleModes"
                :key="mode.value"
                :ref="
                  (el) => {
                    if (el) shuffleItemRefs[idx] = el as HTMLElement
                  }
                "
                type="button"
                role="menuitemradio"
                :aria-checked="props.shuffleMode === mode.value"
                :tabindex="idx === 0 ? 0 : -1"
                class="hover:bg-surface-hover hover:text-primary focus-visible:bg-surface-active flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-start text-xs font-medium transition-colors focus-visible:outline-none"
                :class="
                  props.shuffleMode === mode.value
                    ? 'bg-accent-subtle text-accent'
                    : 'text-secondary'
                "
                @click="handleShuffleMode(mode.value)"
              >
                <component :is="mode.icon" class="h-4 w-4 shrink-0" aria-hidden="true" />
                <span class="flex-1">{{ mode.label }}</span>
                <span
                  v-if="props.shuffleMode === mode.value"
                  class="bg-accent h-2 w-2 shrink-0 rounded-full"
                  aria-hidden="true"
                />
              </button>
            </div>
          </Transition>
        </Teleport>
      </div>

      <!-- Previous -->
      <button
        type="button"
        class="text-secondary hover:bg-surface-active hover:text-primary focus-visible:ring-accent/50 relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none active:scale-95 disabled:pointer-events-none disabled:opacity-30"
        :disabled="props.disabled || !props.hasPrevious"
        aria-label="آهنگ قبلی"
        title="آهنگ قبلی"
        @click="props.playPrevious"
      >
        <SkipBack class="h-5 w-5" aria-hidden="true" />
      </button>

      <!-- Play/Pause - Main Control -->
      <GuestPlayGate action="play" @proceed="props.togglePlayPause" #default="{ proceed }">
        <button
          type="button"
          class="play-btn-dynamic focus-visible:ring-accent/60 focus-visible:ring-offset-surface-1 relative flex size-11 cursor-pointer items-center justify-center rounded-full hover:scale-105 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          :style="playBtnStyle"
          :disabled="props.disabled || !props.currentTrack || props.isLoadingTrack"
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

      <!-- Next -->
      <button
        type="button"
        class="text-secondary hover:bg-surface-active hover:text-primary focus-visible:ring-accent/50 relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none active:scale-95 disabled:pointer-events-none disabled:opacity-30"
        :disabled="props.disabled || !props.hasNext"
        aria-label="آهنگ بعدی"
        title="آهنگ بعدی"
        @click="props.playNext"
      >
        <SkipForward class="h-5 w-5" aria-hidden="true" />
      </button>

      <!-- Repeat -->
      <div ref="repeatWrapRef" class="relative">
        <button
          ref="repeatBtnRef"
          type="button"
          class="hover:bg-surface-active focus-visible:ring-accent/50 relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none active:scale-95 disabled:pointer-events-none disabled:opacity-30"
          :class="
            props.repeatMode !== 'off'
              ? 'hover:bg-white/10'
              : 'text-secondary hover:text-primary'
          "
          :style="props.repeatMode !== 'off' ? { color: effectiveAccent } : undefined"
          :disabled="props.disabled || !props.currentTrack"
          :aria-label="repeatAriaLabel"
          :aria-expanded="showRepeatMenu"
          aria-haspopup="menu"
          :title="repeatAriaLabel"
          @click="toggleRepeatMenu"
          @keydown.escape="closeMenu('repeat')"
        >
          <Repeat1 v-if="props.repeatMode === 'one'" class="h-4 w-4" aria-hidden="true" />
          <Repeat v-else class="h-4 w-4" aria-hidden="true" />
        </button>

        <!-- Repeat mode selector popup (teleported to body so it never clips off the player bar) -->
        <Teleport to="body">
          <Transition name="fade-scale">
            <div
              v-if="showRepeatMenu"
              ref="repeatMenuRef"
              dir="rtl"
              role="menu"
              tabindex="-1"
              aria-label="انتخاب حالت تکرار"
              class="border-border-default bg-surface-popover pointer-events-auto fixed z-[9999] max-h-[calc(100dvh-24px)] w-44 max-w-[calc(100vw-24px)] overflow-y-auto rounded-xl border p-1.5 shadow-2xl"
              :style="repeatMenuStyle"
              @keydown="onMenuKeydown($event, 'repeat')"
            >
              <button
                v-for="(mode, idx) in repeatModes"
                :key="mode.value"
                :ref="
                  (el) => {
                    if (el) repeatItemRefs[idx] = el as HTMLElement
                  }
                "
                type="button"
                role="menuitemradio"
                :aria-checked="props.repeatMode === mode.value"
                :tabindex="idx === 0 ? 0 : -1"
                class="hover:bg-surface-hover hover:text-primary focus-visible:bg-surface-active flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-start text-xs font-medium transition-colors focus-visible:outline-none"
                :class="
                  props.repeatMode === mode.value
                    ? 'bg-accent-subtle text-accent'
                    : 'text-secondary'
                "
                @click="selectRepeatMode(mode.value)"
              >
                <component :is="mode.icon" class="h-4 w-4 shrink-0" aria-hidden="true" />
                <span class="flex-1">{{ mode.label }}</span>
                <span
                  v-if="props.repeatMode === mode.value"
                  class="bg-accent h-2 w-2 shrink-0 rounded-full"
                  aria-hidden="true"
                />
              </button>
            </div>
          </Transition>
        </Teleport>
      </div>
    </div>

    <!-- Progress Bar / Timeline (explicitly LTR so 0:00 -> duration matches scrubbing & arrow keys) -->
    <div dir="ltr" class="flex w-full items-center gap-2.5">
      <span class="text-primary/80 w-10 text-end font-mono text-[11px] font-medium tabular-nums select-none">
        {{ formatTime(props.currentTime) }}
      </span>
      <input
        type="range"
        min="0"
        max="100"
        step="0.1"
        dir="ltr"
        :value="clampedProgress"
        :disabled="props.disabled || !props.currentTrack || !props.duration"
        aria-label="جستجو در زمان پخش"
        :aria-valuetext="`${formatTime(props.currentTime)} از ${formatTime(props.duration)}`"
        class="player-progress min-w-0 flex-1"
        :style="progressTrackStyle"
        @input="onSeekInput"
      />
      <span class="text-primary/80 w-10 text-start font-mono text-[11px] font-medium tabular-nums select-none">
        {{ formatTime(props.duration) }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  Ban,
  Globe,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
} from 'lucide-vue-next'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

import type { PlaybackTrack } from '@/services/api/player'

import GuestPlayGate from '@/components/common/GuestPlayGate.vue'
import { getTextColor } from '@/utils/helpers'

import ShuffleModeIcon from './ShuffleModeIcon.vue'

const props = defineProps<{
  currentTime: number
  currentTrack: null | PlaybackTrack
  disabled?: boolean
  duration: number
  hasNext: boolean
  hasPrevious: boolean
  isBuffering: boolean
  isLoadingTrack: boolean
  isPlaying: boolean
  playNext: () => void
  playPrevious: () => void
  progressColor: string
  progressPercent: number
  repeatMode: 'all' | 'off' | 'one'
  setRepeatMode: (mode: 'all' | 'off' | 'one') => void
  setShuffleMode: (mode: 'catalog' | 'off' | 'queue' | 'similar') => void
  shuffleMode: 'catalog' | 'off' | 'queue' | 'similar'
  togglePlayPause: () => void
}>()

const emit = defineEmits<{
  seek: [percent: number]
}>()

const showShuffleMenu = ref(false)
const shuffleWrapRef = ref<HTMLElement | null>(null)
const shuffleBtnRef = ref<HTMLElement | null>(null)
const shuffleMenuRef = ref<HTMLElement | null>(null)
const shuffleItemRefs = ref<HTMLElement[]>([])

const showRepeatMenu = ref(false)
const repeatWrapRef = ref<HTMLElement | null>(null)
const repeatBtnRef = ref<HTMLElement | null>(null)
const repeatMenuRef = ref<HTMLElement | null>(null)
const repeatItemRefs = ref<HTMLElement[]>([])

watch(showShuffleMenu, async (v) => {
  if (v) {
    await nextTick()
    shuffleItemRefs.value[0]?.focus()
  }
})
watch(showRepeatMenu, async (v) => {
  if (v) {
    await nextTick()
    repeatItemRefs.value[0]?.focus()
  }
})

function closeMenu(type: 'repeat' | 'shuffle') {
  if (type === 'shuffle') {
    showShuffleMenu.value = false
    shuffleBtnRef.value?.focus()
  } else {
    showRepeatMenu.value = false
    repeatBtnRef.value?.focus()
  }
}

function onMenuKeydown(e: KeyboardEvent, type: 'repeat' | 'shuffle') {
  const items = (type === 'shuffle' ? shuffleItemRefs.value : repeatItemRefs.value).filter(Boolean)
  if (!items.length) return
  const currentIdx = items.findIndex((el) => el === document.activeElement)

  switch (e.key) {
    case 'ArrowDown': {
      e.preventDefault()
      const next = (currentIdx + 1) % items.length
      items[next]?.focus()
      break
    }
    case 'ArrowUp': {
      e.preventDefault()
      const prev = (currentIdx - 1 + items.length) % items.length
      items[prev]?.focus()
      break
    }
    case 'End': {
      e.preventDefault()
      items[items.length - 1]?.focus()
      break
    }
    case 'Escape': {
      e.preventDefault()
      e.stopPropagation()
      closeMenu(type)
      break
    }
    case 'Home': {
      e.preventDefault()
      items[0]?.focus()
      break
    }
    case 'Tab': {
      if (type === 'shuffle') showShuffleMenu.value = false
      else showRepeatMenu.value = false
      break
    }
  }
}

const shuffleMenuStyle = ref<Record<string, string>>({})
const repeatMenuStyle = ref<Record<string, string>>({})

function computePopupStyle(anchor: HTMLElement | null, widthPx: number): Record<string, string> {
  if (!anchor || typeof window === 'undefined') {
    return {}
  }
  const rect = anchor.getBoundingClientRect()
  const margin = 12
  const centerX = rect.left + rect.width / 2
  const clampedLeft = Math.min(
    Math.max(margin, centerX - widthPx / 2),
    Math.max(margin, window.innerWidth - widthPx - margin),
  )
  const bottomPx = Math.max(margin, window.innerHeight - rect.top + 8)
  return {
    bottom: `${Math.round(bottomPx)}px`,
    left: `${Math.round(clampedLeft)}px`,
  }
}

function toggleRepeatMenu() {
  showShuffleMenu.value = false
  const next = !showRepeatMenu.value
  if (next) {
    repeatMenuStyle.value = computePopupStyle(repeatBtnRef.value, 176)
  }
  showRepeatMenu.value = next
}

function toggleShuffleMenu() {
  showRepeatMenu.value = false
  const next = !showShuffleMenu.value
  if (next) {
    shuffleMenuStyle.value = computePopupStyle(shuffleBtnRef.value, 192)
  }
  showShuffleMenu.value = next
}

const shuffleModes = [
  { icon: Ban, label: 'خاموش', value: 'off' as const },
  { icon: Shuffle, label: 'تصادفی در صف', value: 'queue' as const },
  { icon: Globe, label: 'آهنگ‌های تصادفی', value: 'catalog' as const },
  { icon: Sparkles, label: 'آهنگ‌های مشابه', value: 'similar' as const },
]

const repeatModes = [
  { icon: Ban, label: 'بدون تکرار', value: 'off' as const },
  { icon: Repeat, label: 'تکرار همه', value: 'all' as const },
  { icon: Repeat1, label: 'تکرار یک آهنگ', value: 'one' as const },
]

function handleShuffleMode(mode: 'catalog' | 'off' | 'queue' | 'similar') {
  props.setShuffleMode(mode)
  closeMenu('shuffle')
}

function selectRepeatMode(mode: 'all' | 'off' | 'one') {
  props.setRepeatMode(mode)
  closeMenu('repeat')
}

const effectiveAccent = computed(() => props.progressColor || 'var(--c-primary, var(--p-500, #2dd4bf))')

const playBtnStyle = computed(() => {
  const bg = effectiveAccent.value
  const fg = /^#[0-9a-f]{6}$/i.test(bg) ? getTextColor(bg, '#08090c', '#ffffff') : '#ffffff'
  return {
    background: bg,
    boxShadow: `0 4px 20px color-mix(in srgb, ${bg} 45%, transparent)`,
    color: fg,
  }
})

const clampedProgress = computed(() =>
  Math.min(100, Math.max(0, Number.isFinite(props.progressPercent) ? props.progressPercent : 0)),
)

const progressTrackStyle = computed(() => ({
  '--progress': `${clampedProgress.value}%`,
  '--progress-color': effectiveAccent.value,
}))

function formatTime(s: number) {
  if (!Number.isFinite(s) || s < 0) return '0:00'
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${m}:${sec.toString().padStart(2, '0')}`
}

function onSeekInput(e: Event) {
  const target = e.target as HTMLInputElement
  const value = Number(target.value)
  if (Number.isFinite(value)) {
    emit('seek', value)
  }
}

const playAriaLabel = computed(() => {
  if (props.isLoadingTrack || props.isBuffering) return 'در حال بارگذاری'
  return props.isPlaying ? 'مکث' : 'پخش'
})

const shuffleAriaLabel = computed(() => {
  switch (props.shuffleMode) {
    case 'catalog':
      return 'پخش تصادفی از کاتالوگ'
    case 'queue':
      return 'پخش تصادفی صف'
    case 'similar':
      return 'پخش آهنگ‌های مشابه'
    default:
      return 'پخش تصادفی خاموش'
  }
})

const repeatAriaLabel = computed(() => {
  switch (props.repeatMode) {
    case 'all':
      return 'تکرار همه'
    case 'one':
      return 'تکرار این آهنگ'
    default:
      return 'تکرار خاموش'
  }
})

onMounted(() => {
  document.addEventListener('click', handleOutsideClick)
})
onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick)
})

function handleOutsideClick(e: MouseEvent) {
  const target = e.target as Node | null
  if (!target) return
  if (
    showShuffleMenu.value &&
    !shuffleWrapRef.value?.contains(target) &&
    !shuffleMenuRef.value?.contains(target)
  ) {
    showShuffleMenu.value = false
  }
  if (
    showRepeatMenu.value &&
    !repeatWrapRef.value?.contains(target) &&
    !repeatMenuRef.value?.contains(target)
  ) {
    showRepeatMenu.value = false
  }
}
</script>

<style scoped>
@keyframes spin-slow {
  to {
    transform: rotate(360deg);
  }
}

.animate-spin-slow {
  animation: spin-slow 1.2s linear infinite;
}

.play-btn-dynamic {
  transition:
    transform 150ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 420ms cubic-bezier(0.22, 1, 0.36, 1),
    color 320ms ease,
    box-shadow 420ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}

.fade-scale-enter-active,
.fade-scale-leave-active {
  transition:
    opacity 180ms cubic-bezier(0.34, 1.56, 0.64, 1),
    transform 180ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.fade-scale-enter-from {
  opacity: 0;
  transform: scale(0.95) translateY(4px);
}
.fade-scale-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

.player-progress {
  appearance: none;
  height: 16px;
  background: transparent;
  cursor: pointer;
  outline: none;
}

.player-progress::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 999px;
  background: linear-gradient(
    to right,
    var(--progress-color) 0%,
    var(--progress-color) var(--progress),
    var(--surface-active, rgba(255 255 255 / 16%)) var(--progress),
    var(--surface-active, rgba(255 255 255 / 16%)) 100%
  );
  transition: height 140ms ease;
}

.player-progress:hover::-webkit-slider-runnable-track,
.player-progress:focus-visible::-webkit-slider-runnable-track {
  height: 5px;
}

.player-progress::-webkit-slider-thumb {
  appearance: none;
  width: 12px;
  height: 12px;
  margin-top: -4px;
  border-radius: 50%;
  background: var(--text-primary, #ffffff);
  box-shadow: 0 1px 4px rgba(0 0 0 / 35%);
  opacity: 0;
  transition:
    opacity 140ms ease,
    transform 140ms ease;
}

.player-progress:hover::-webkit-slider-thumb,
.player-progress:focus-visible::-webkit-slider-thumb,
.player-progress:active::-webkit-slider-thumb {
  opacity: 1;
  background: var(--progress-color);
  box-shadow:
    0 0 0 3px color-mix(in srgb, var(--progress-color) 32%, transparent),
    0 1px 4px rgba(0 0 0 / 40%);
}

.player-progress:focus-visible::-webkit-slider-thumb {
  box-shadow:
    0 0 0 3px color-mix(in srgb, var(--progress-color) 45%, transparent),
    0 1px 4px rgba(0 0 0 / 45%);
}

.player-progress::-moz-range-track {
  height: 4px;
  border-radius: 999px;
  background: var(--surface-active, rgba(255 255 255 / 16%));
}

.player-progress::-moz-range-progress {
  height: 4px;
  border-radius: 999px;
  background: var(--progress-color);
}

.player-progress::-moz-range-thumb {
  width: 12px;
  height: 12px;
  border: 0;
  border-radius: 50%;
  background: var(--text-primary, #ffffff);
  box-shadow: 0 1px 4px rgba(0 0 0 / 35%);
  opacity: 0;
  transition:
    opacity 140ms ease,
    transform 140ms ease;
}

.player-progress:hover::-moz-range-thumb,
.player-progress:focus-visible::-moz-range-thumb,
.player-progress:active::-moz-range-thumb {
  opacity: 1;
}

.player-progress:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

@media (prefers-reduced-motion: reduce) {
  .fade-scale-enter-active,
  .fade-scale-leave-active {
    transition: none;
  }
  .fade-scale-enter-from,
  .fade-scale-leave-to {
    opacity: 1;
    transform: none;
  }
  .animate-spin-slow {
    animation: none;
  }
  .player-progress::-webkit-slider-runnable-track,
  .player-progress::-webkit-slider-thumb,
  .player-progress::-moz-range-thumb,
  .transition-transform,
  .transition-colors {
    transition: none;
  }
}
</style>
