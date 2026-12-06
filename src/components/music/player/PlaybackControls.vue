<template>
  <div
    class="flex w-full flex-col items-center gap-1 px-4 pb-2"
    role="group"
    aria-label="Playback controls"
  >
    <!-- Playback Controls Row -->
    <div
      class="flex items-center justify-center gap-1.5"
      role="group"
      aria-label="Playback controls"
    >
      <!-- Shuffle -->
      <div class="relative">
        <button
          ref="shuffleBtnRef"
          type="button"
          class="relative flex h-9 w-9 items-center justify-center rounded-full text-white/45 transition-colors duration-150 hover:bg-white/6 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 disabled:pointer-events-none disabled:opacity-25"
          :class="[
            props.shuffleMode !== 'off'
              ? 'text-aurora-purple hover:bg-aurora-purple/15'
              : '',
          ]"
          :disabled="props.disabled || !props.currentTrack"
          :aria-label="shuffleAriaLabel"
          @click="showShuffleMenu = !showShuffleMenu"
          @keydown.escape="showShuffleMenu = false"
        >
          <Shuffle class="h-4 w-4" aria-hidden="true" />
          <span
            v-if="props.shuffleMode !== 'off'"
            class="bg-aurora-purple absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8px] font-bold text-white"
          >
            {{ shuffleIndicator }}
          </span>
        </button>

        <!-- Shuffle mode selector popup -->
        <Transition name="fade-scale">
          <div
            v-if="showShuffleMenu"
            ref="shuffleMenuRef"
            role="menu"
            tabindex="0"
            aria-label="Select shuffle mode"
            class="bg-surface-raised pointer-events-auto absolute bottom-full left-1/2 z-50 mb-2 min-w-37.5 -translate-x-1/2 rounded-xl border border-white/10 p-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.6)]"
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
              role="menuitem"
              :tabindex="idx === 0 ? 0 : -1"
              class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-white/65 transition-colors hover:bg-white/6 hover:text-white focus-visible:bg-white/8 focus-visible:outline-none"
              :class="
                props.shuffleMode === mode.value
                  ? 'bg-white/8 text-aurora-purple'
                  : ''
              "
              @click="handleShuffleMode(mode.value)"
            >
              <component :is="mode.icon" class="h-4 w-4" aria-hidden="true" />
              <span class="flex-1 text-left">{{ mode.label }}</span>
              <span
                v-if="props.shuffleMode === mode.value"
                class="bg-aurora-purple h-2 w-2 rounded-full"
              ></span>
            </button>
          </div>
        </Transition>
      </div>

      <!-- Previous -->
      <button
        type="button"
        class="relative flex h-9 w-9 items-center justify-center rounded-full text-white/65 transition-colors duration-150 hover:bg-white/6 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 disabled:pointer-events-none disabled:opacity-25"
        :disabled="props.disabled || !props.hasPrevious"
        aria-label="Previous track"
        @click="props.playPrevious"
      >
        <SkipBack class="h-5 w-5" aria-hidden="true" />
      </button>

      <!-- Play/Pause - Main Control -->
      <GuestPlayGate action="play" @proceed="props.togglePlayPause" #default="{ proceed }">
        <button
          type="button"
          class="relative flex size-11 items-center justify-center rounded-full text-white shadow-lg transition-transform duration-150 hover:scale-105 hover:shadow-xl active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:cursor-not-allowed disabled:opacity-40"
          :style="{ '--accent-color': props.progressColor || 'var(--accent)', background: 'var(--accent-color)' }"
          :disabled="props.disabled || !props.currentTrack || props.isLoadingTrack"
          :aria-label="playAriaLabel"
          @click="props.isPlaying ? props.togglePlayPause() : proceed()"
        >
          <span
            v-if="props.isLoadingTrack || props.isBuffering"
            class="animate-spin-slow absolute inset-0 flex items-center justify-center"
          >
            <Loader class="h-5 w-5 text-white" aria-hidden="true" />
          </span>
          <span
            v-else-if="props.isPlaying"
            class="absolute inset-0 flex items-center justify-center"
            aria-hidden="true"
          >
            <Pause class="h-5 w-5 text-white" />
          </span>
          <span v-else class="absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <Play class="h-5 w-5 text-white" />
          </span>
        </button>
      </GuestPlayGate>

      <!-- Next -->
      <button
        type="button"
        class="relative flex h-9 w-9 items-center justify-center rounded-full text-white/65 transition-colors duration-150 hover:bg-white/6 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 disabled:pointer-events-none disabled:opacity-25"
        :disabled="props.disabled || !props.hasNext"
        aria-label="Next track"
        @click="props.playNext"
      >
        <SkipForward class="h-5 w-5" aria-hidden="true" />
      </button>

      <!-- Repeat -->
      <div class="relative">
        <button
          ref="repeatBtnRef"
          type="button"
          class="relative flex h-9 w-9 items-center justify-center rounded-full text-white/45 transition-colors duration-150 hover:bg-white/6 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 disabled:pointer-events-none disabled:opacity-25"
          :class="[
            props.repeatMode !== 'off'
              ? 'text-aurora-pink hover:bg-aurora-pink/15'
              : '',
          ]"
          :disabled="props.disabled || !props.currentTrack"
          :aria-label="repeatAriaLabel"
          @click="showRepeatMenu = !showRepeatMenu"
          @keydown.escape="showRepeatMenu = false"
        >
          <Repeat class="h-4 w-4" aria-hidden="true" />
          <span
            v-if="props.repeatMode === 'one'"
            class="bg-aurora-pink absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full text-[8px] font-bold text-black"
          >
            1
          </span>
        </button>

        <!-- Repeat mode selector popup -->
        <Transition name="fade-scale">
          <div
            v-if="showRepeatMenu"
            ref="repeatMenuRef"
            role="menu"
            tabindex="0"
            aria-label="Select repeat mode"
            class="bg-surface-raised absolute bottom-full left-1/2 z-60 mb-2 min-w-32.5 -translate-x-1/2 rounded-xl border border-white/10 p-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.6)]"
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
              role="menuitem"
              :tabindex="idx === 0 ? 0 : -1"
              class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-white/65 transition-colors hover:bg-white/6 hover:text-white focus-visible:bg-white/8 focus-visible:outline-none"
              :class="
                props.repeatMode === mode.value
                  ? 'bg-white/8 text-aurora-pink'
                  : ''
              "
              @click="selectRepeatMode(mode.value)"
            >
              <component :is="mode.icon" class="h-4 w-4" aria-hidden="true" />
              <span class="flex-1 text-left">{{ mode.label }}</span>
              <span
                v-if="props.repeatMode === mode.value"
                class="bg-aurora-pink h-2 w-2 rounded-full"
              ></span>
            </button>
          </div>
        </Transition>
      </div>
    </div>

    <!-- Progress Bar / Timeline -->
    <div class="flex w-full items-center gap-2 px-2">
      <span class="font-mono text-[10px] tabular-nums text-white/60 select-none">
        {{ formatTime(props.currentTime) }}
      </span>
      <input
        type="range"
        min="0"
        max="100"
        step="1"
        :value="clampedProgress"
        :disabled="props.disabled || !props.currentTrack || !props.duration"
        aria-label="Seek playback progress"
        class="player-progress min-w-0 flex-1"
        :style="progressTrackStyle"
        @input="onSeekInput"
      />
      <span class="font-mono text-[10px] tabular-nums text-white/60 select-none">
        {{ formatTime(props.duration) }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  Ban,
  Globe,
  Loader,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Shuffle,
  SkipBack,
  SkipForward,
  Star,
} from 'lucide-vue-next'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

import GuestPlayGate from '@/components/common/GuestPlayGate.vue'

const props = defineProps<{
  currentTime: number
  currentTrack: null | Record<string, unknown>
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
const shuffleBtnRef = ref<HTMLElement | null>(null)
const shuffleMenuRef = ref<HTMLElement | null>(null)
const shuffleItemRefs = ref<HTMLElement[]>([])
const showRepeatMenu = ref(false)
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

function onMenuKeydown(e: KeyboardEvent, type: 'repeat' | 'shuffle') {
  const items = type === 'shuffle' ? shuffleItemRefs.value : repeatItemRefs.value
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
    case 'Escape':
    case 'Tab': {
      if (type === 'shuffle') showShuffleMenu.value = false
      else showRepeatMenu.value = false
      const trigger = type === 'shuffle' ? shuffleBtnRef.value : repeatBtnRef.value
      trigger?.focus()
      break
    }
    case 'Home': {
      e.preventDefault()
      items[0]?.focus()
      break
    }
  }
}

const shuffleModes = [
  { icon: Ban, label: 'Off', value: 'off' as const },
  { icon: Shuffle, label: 'Shuffle Queue', value: 'queue' as const },
  { icon: Globe, label: 'Random Catalog', value: 'catalog' as const },
  { icon: Star, label: 'Similar Tracks', value: 'similar' as const },
]

const repeatModes = [
  { icon: RotateCcw, label: 'No Repeat', value: 'off' as const },
  { icon: Repeat, label: 'Repeat All', value: 'all' as const },
  { icon: RotateCcw, label: 'Repeat One', value: 'one' as const },
]

function handleShuffleMode(mode: 'catalog' | 'off' | 'queue' | 'similar') {
  props.setShuffleMode(mode)
  showShuffleMenu.value = false
}

function selectRepeatMode(mode: 'all' | 'off' | 'one') {
  props.setRepeatMode(mode)
  showRepeatMenu.value = false
}

const clampedProgress = computed(() =>
  Math.min(100, Math.max(0, props.progressPercent || 0)),
)

const progressTrackStyle = computed(() => ({
  '--progress': `${clampedProgress.value}%`,
  '--progress-color': props.progressColor || '#84cc16',
}))

function formatTime(s: number) {
  if (!isFinite(s) || s < 0) return '0:00'
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${m}:${sec.toString().padStart(2, '0')}`
}

function onSeekInput(e: Event) {
  const target = e.target as HTMLInputElement
  emit('seek', Number(target.value))
}

const playAriaLabel = computed(() => {
  if (props.isLoadingTrack || props.isBuffering) return 'Loading'
  return props.isPlaying ? 'Pause' : 'Play'
})

const shuffleAriaLabel = computed(() => {
  switch (props.shuffleMode) {
    case 'catalog':
      return 'Random catalog tracks'
    case 'queue':
      return 'Shuffle queue'
    case 'similar':
      return 'Similar tracks'
    default:
      return 'Shuffle off'
  }
})

const repeatAriaLabel = computed(() => {
  switch (props.repeatMode) {
    case 'all':
      return 'Repeat all'
    case 'one':
      return 'Repeat one'
    default:
      return 'Repeat off'
  }
})

const shuffleIndicator = computed(() => {
  switch (props.shuffleMode) {
    case 'catalog':
      return 'R'
    case 'queue':
      return 'Q'
    case 'similar':
      return 'S'
    default:
      return ''
  }
})

// Close popup menus on outside click
onMounted(() => {
  document.addEventListener('click', handleOutsideClick)
})
onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick)
})
function handleOutsideClick(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (showShuffleMenu.value && shuffleBtnRef.value && !shuffleBtnRef.value.contains(target)) {
    showShuffleMenu.value = false
  }
  if (showRepeatMenu.value && repeatBtnRef.value && !repeatBtnRef.value.contains(target)) {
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
  animation: spin-slow 1.5s linear infinite;
}

.fade-scale-enter-active,
.fade-scale-leave-active {
  transition:
    opacity 200ms cubic-bezier(0.34, 1.56, 0.64, 1),
    transform 200ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.fade-scale-enter-from {
  opacity: 0;
  transform: scale(0.95) translateY(4px);
}
.fade-scale-leave-to {
  opacity: 0;
  transform: scale(0.95);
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
}
.player-progress {
  appearance: none;
  min-height: 4px !important;
  border-radius: 999px;
  direction: rtl;
  background: linear-gradient(
    to right,
    rgba(255 255 255 / 15%) 0%,
    rgba(255 255 255 / 15%) calc(100% - var(--progress)),
    var(--progress-color) calc(100% - var(--progress)),
    var(--progress-color) 100%
  );
  cursor: pointer;
  outline: none;
}
.player-progress::-webkit-slider-thumb {
  appearance: none;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--progress-color);
  box-shadow: 0 1px 4px rgba(0 0 0 / 30%);
  opacity: 0;
  transition: opacity 150ms ease, transform 150ms ease;
}
.player-progress:hover::-webkit-slider-thumb,
.player-progress:focus-visible::-webkit-slider-thumb {
  opacity: 1;
}
.player-progress::-moz-range-thumb {
  width: 10px;
  height: 10px;
  border: 0;
  border-radius: 50%;
  background: var(--progress-color);
  box-shadow: 0 1px 4px rgba(0 0 0 / 30%);
  opacity: 0;
  transition: opacity 150ms ease, transform 150ms ease;
}
.player-progress:hover::-moz-range-thumb,
.player-progress:focus-visible::-moz-range-thumb {
  opacity: 1;
}
.player-progress:focus-visible::-webkit-slider-thumb {
  box-shadow: 0 0 0 3px rgba(255 255 255 / 20%);
}
.player-progress:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}
</style>
