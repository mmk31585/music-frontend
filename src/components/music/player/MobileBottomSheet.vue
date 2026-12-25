<template>
  <Teleport to="body">
    <Transition name="sheet-slide">
      <div
        v-if="visible"
        ref="sheetEl"
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-label="در حال پخش"
        class="fixed inset-x-0 bottom-0 z-[120] touch-none select-none md:hidden"
        :style="sheetStyle"
      >
        <!-- Background with dynamic album color -->
        <div class="absolute inset-0" :style="{ background: bgGradient }" />
        <div class="bg-bg-overlay/40 absolute inset-0" />

        <!-- Drag handle (44px min touch target for WCAG 2.5.8) -->
        <div
          class="absolute top-0 left-1/2 z-20 flex min-h-11 w-full -translate-x-1/2 flex-col items-center justify-center gap-1"
          @touchstart.prevent="onDragStart"
          @mousedown.prevent="onDragStart"
        >
          <div class="bg-surface-active h-1 w-10 rounded-full" />
          <div class="bg-surface-active h-0.5 w-6 rounded-full" />
        </div>

        <div
          ref="sheetRef"
          class="relative z-10 flex h-full flex-col px-5 pt-12"
          :style="{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.5rem)' }"
        >
          <!-- Track info + art -->
          <div class="flex items-start gap-4">
            <div
              class="ring-border-default h-20 w-20 shrink-0 overflow-hidden rounded-2xl shadow-xl ring-1 transition-transform duration-300"
              :class="{ 'scale-105': isPlaying }"
            >
              <img
                v-if="coverUrl"
                :src="coverUrl"
                :alt="title"
                class="h-full w-full object-cover"
                :class="{ 'vinyl-spin': isPlaying }"
                loading="lazy"
                @error="onImgError"
              />
              <div v-else class="bg-surface-active flex h-full items-center justify-center">
                <Music aria-hidden="true" class="text-primary/30" />
              </div>
            </div>

            <div class="min-w-0 flex-1">
              <p class="text-secondary text-[11px] font-medium">در حال پخش</p>
              <p class="text-primary truncate text-base font-bold">
                <bdi>{{ title }}</bdi>
              </p>
              <p class="text-secondary truncate text-sm">
                <bdi>{{ artistName }}</bdi>
              </p>
            </div>

            <button
              type="button"
              class="text-secondary hover:bg-surface-active hover:text-primary flex h-10 w-10 items-center justify-center rounded-full transition-transform"
              aria-label="بستن"
              title="بستن"
              @click="close"
            >
              <ChevronDown aria-hidden="true" class="text-lg" />
            </button>
          </div>

          <!-- Like button -->
          <div class="mt-3 flex items-center gap-3">
            <button
              type="button"
              class="spring flex min-h-11 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition-transform active:scale-95 disabled:opacity-40"
              :class="liked ? '' : 'text-tertiary hover:bg-surface-overlay'"
              :style="liked ? { color: accentColor, backgroundColor: `${accentColor}15` } : {}"
              :disabled="!currentTrack || likeLoading"
              :aria-pressed="liked"
              :aria-label="liked ? 'پسندیده شد — حذف از پسندیده‌ها' : 'پسندیدن'"
              @click="toggleLike"
            >
              <Heart
                :class="liked ? 'heart-pulse fill-current' : ''"
                class="h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{{ liked ? 'پسندیده شد' : 'پسندیدن' }}</span>
            </button>
          </div>

          <!-- Seekbar -->
          <div dir="ltr" class="mt-4">
            <input
              type="range"
              min="0"
              max="100"
              step="0.1"
              aria-label="موقعیت پخش"
              :aria-valuetext="`${currentTimeLabel} از ${durationLabel}`"
              class="sheet-range w-full"
              :style="progressStyle"
              :value="progressPercent"
              @input="onSeek"
            />
            <div class="text-tertiary mt-1 flex justify-between text-[10px] tabular-nums">
              <span>{{ currentTimeLabel }}</span>
              <span>{{ durationLabel }}</span>
            </div>
          </div>

          <!-- Main controls -->
          <div
            dir="ltr"
            class="mt-5 flex items-center justify-center gap-7"
            :style="{ '--accent': accentColor }"
          >
            <button
              type="button"
              class="hover:text-primary relative flex flex-col items-center gap-1 transition-transform active:scale-90"
              :class="shuffleMode !== 'off' ? '' : 'text-tertiary'"
              :style="shuffleMode !== 'off' ? { color: accentColor } : {}"
              :aria-label="shuffleTitle"
              :aria-pressed="shuffleMode !== 'off'"
              :title="shuffleTitle"
              @click="toggleShuffle"
            >
              <ArrowUpDown aria-hidden="true" class="text-lg" />
              <span class="text-[8px] font-medium">پخش تصادفی</span>
              <span
                v-if="shuffleMode !== 'off'"
                class="bg-aurora-purple text-primary absolute -top-0.5 -inset-e-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8px] font-bold"
                >{{ shuffleMode === 'queue' ? 'ص' : shuffleMode === 'catalog' ? 'ک' : 'م' }}</span
              >
            </button>

            <button
              type="button"
              class="text-secondary hover:text-primary transition-transform active:scale-90 disabled:opacity-30"
              :disabled="!hasPrevious"
              aria-label="آهنگ قبلی"
              @click="playPrevious"
            >
              <SkipBack aria-hidden="true" class="text-2xl" />
            </button>

            <button
              type="button"
              class="spring hover:text-primary relative flex h-16 w-16 items-center justify-center rounded-full bg-white text-black shadow-xl transition-transform hover:scale-110 active:scale-95"
              :style="
                isPlaying
                  ? {
                      backgroundColor: accentColor,
                      color: 'white',
                      boxShadow: `0 0 30px ${accentColor}66`,
                    }
                  : { '--accent-hover': accentColor }
              "
              :class="isPlaying ? 'hover:bg-[var(--accent-hover)]' : ''"
              :disabled="!currentTrack"
              :aria-label="isPlaying ? 'توقف' : 'پخش'"
              @click="togglePlayPause"
            >
              <Loader2 v-if="isBuffering" aria-hidden="true" class="text-xl motion-safe:animate-spin" />
              <component :is="isPlaying ? Pause : Play" v-else aria-hidden="true" class="text-xl" />
              <span
                v-if="isPlaying"
                class="absolute -inset-1.5 rounded-full motion-safe:animate-ping"
                :style="{ border: `1px solid ${accentColor}40` }"
              />
            </button>

            <button
              type="button"
              class="text-secondary hover:text-primary transition-transform active:scale-90 disabled:opacity-30"
              :disabled="!hasNext"
              aria-label="آهنگ بعدی"
              @click="playNext"
            >
              <SkipForward aria-hidden="true" class="text-2xl" />
            </button>

            <button
              type="button"
              class="hover:text-primary flex flex-col items-center gap-1 transition-transform active:scale-90"
              :class="repeatMode !== 'off' ? '' : 'text-tertiary'"
              :style="repeatMode !== 'off' ? { color: accentColor } : {}"
              :aria-label="repeatTitle"
              :aria-pressed="repeatMode !== 'off'"
              :title="repeatTitle"
              @click="toggleRepeat"
            >
              <RefreshCw aria-hidden="true" class="text-lg" />
              <span class="text-[8px] font-medium">
                {{ repeatLabel }}
              </span>
            </button>
          </div>

          <!-- Bottom row -->
          <div class="mt-5 flex items-center justify-between">
            <div dir="ltr" class="flex items-center gap-3">
              <button
                type="button"
                class="text-tertiary hover:bg-surface-active hover:text-primary flex h-10 w-10 items-center justify-center rounded-full transition-transform"
                :aria-label="muted ? 'وصل صدا' : 'بی‌صدا'"
                :title="muted ? 'وصل صدا' : 'بی‌صدا'"
                @click="toggleMute"
              >
                <i aria-hidden="true" :class="volumeIcon" class="text-base" />
              </button>
              <Slider
                :model-value="muted ? 0 : Number(volume || 0)"
                @update:model-value="onVolume"
                :min="0"
                :max="1"
                :step="0.01"
                class="w-20"
                aria-label="صدا"
              />
            </div>

            <button
              type="button"
              class="spring flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-transform"
              :class="playbackRate !== 1 ? '' : 'text-tertiary'"
              :style="
                playbackRate !== 1
                  ? { color: accentColor, backgroundColor: `${accentColor}18` }
                  : {}
              "
              aria-label="تغییر سرعت پخش"
              :title="`سرعت پخش: ${localizedSpeedLabel}`"
              @click="cycleSpeed"
            >
              <Forward aria-hidden="true" class="text-[10px]" />
              {{ localizedSpeedLabel }}
            </button>

            <button
              type="button"
              class="text-tertiary hover:bg-surface-active hover:text-primary flex h-10 w-10 items-center justify-center rounded-full transition-transform"
              aria-label="تمام‌صفحه"
              title="تمام‌صفحه"
              @click="$emit('open-fullscreen')"
            >
              <Maximize2 aria-hidden="true" class="text-base" />
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import {
  ArrowUpDown,
  ChevronDown,
  Forward,
  Heart,
  Loader2,
  Maximize2,
  Music,
  Pause,
  Play,
  RefreshCw,
  SkipBack,
  SkipForward,
} from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

import { useSwipe } from '@/composables'
import { usePlayerControls, useTrackLike } from '@/composables/player'
import { useAlbumColors } from '@/composables/useAlbumColors'
import { onImgError } from '@/utils/helpers'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

const props = defineProps<{ visible: boolean }>()

const emit = defineEmits<{
  'open-fullscreen': []
  'update:visible': [value: boolean]
}>()

const pc = usePlayerControls()

const currentTrack = pc.currentTrack
const trackId = computed(() => currentTrack.value?.id)
const { liked, loading: likeLoading, toggleLike } = useTrackLike(trackId)

const isPlaying = pc.isPlaying
const isBuffering = pc.isBuffering
const currentTime = pc.currentTime
const duration = pc.duration
const progressPercent = pc.progressPercent
const volume = pc.volume
const muted = pc.muted
const hasNext = pc.hasNext
const hasPrevious = pc.hasPrevious
const shuffleMode = pc.shuffleMode
const repeatMode = pc.repeatMode
const playbackRate = pc.playbackRate
const volumeIcon = pc.volumeIcon

const togglePlayPause = pc.togglePlayPause
const toggleMute = pc.toggleMute
const playNext = pc.playNext
const playPrevious = pc.playPrevious
const toggleShuffle = pc.toggleShuffle
const toggleRepeat = pc.toggleRepeat
const seekPercent = pc.seekPercent
const setVolume = pc.setVolume
const setPlaybackRate = pc.setPlaybackRate

const sheetRef = ref<HTMLElement | null>(null)

const speedOptions = [0.5, 0.75, 1, 1.25, 1.5, 2]
function cycleSpeed() {
  const idx = speedOptions.indexOf(playbackRate.value)
  const nextIdx = (idx + 1) % speedOptions.length
  setPlaybackRate(speedOptions[nextIdx]!)
}

useSwipe({
  element: sheetRef,
  onSwipeLeft: () => playNext(),
  onSwipeRight: () => playPrevious(),
  threshold: 80,
})

const title = computed(() => currentTrack.value?.title || '')
const artistName = computed(() => currentTrack.value?.artistName || '')
const coverUrl = computed(() => currentTrack.value?.coverUrl || '')

const { palette } = useAlbumColors(coverUrl, computed(() => currentTrack.value?.id))
const accentColor = computed(() => palette.value.vibrant || 'var(--accent)')

const bgGradient = computed(() => {
  const p = palette.value
  if (!coverUrl.value) return 'var(--bg-gradient)'
  return `linear-gradient(180deg, ${p.dark} 0%, ${p.dominant}88 40%, ${p.muted} 100%)`
})

const sheetEl = ref<HTMLElement | null>(null)
const isDragging = ref(false)

const sheetHeight = ref(0)

function recalcHeight() {
  const vh = window.innerHeight
  const bottomNavH = 64
  const minH = 420
  const maxH = vh - bottomNavH - 16
  sheetHeight.value = Math.max(minH, Math.min(maxH, vh * 0.72))
}

const sheetStyle = computed(() => ({
  bottom: '0',
  height: `${sheetHeight.value}px`,
  transform: `translateY(0px)`,
  transition: 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
}))

let cleanupListeners: (() => void) | null = null

function onDragStart(e: MouseEvent | TouchEvent) {
  cleanupListeners?.()
  isDragging.value = true
  const startY = 'touches' in e ? e.touches[0]!.clientY : e.clientY
  const el = sheetEl.value
  if (!el) return

  el.style.transition = 'none'

  const onMove = (ev: MouseEvent | TouchEvent) => {
    const y = 'touches' in ev ? ev.touches[0]!.clientY : ev.clientY
    const delta = Math.max(0, y - startY)
    el.style.transform = `translateY(${delta}px)`
  }

  const onEnd = () => {
    isDragging.value = false
    const match = el.style.transform.match(/translateY\((\d+(?:\.\d+)?)px\)/)
    el.style.transition = ''
    el.style.transform = ''
    if (match && parseFloat(match[1]!) > sheetHeight.value * 0.35) {
      emit('update:visible', false)
    }
    cleanupListeners?.()
    cleanupListeners = null
  }

  document.addEventListener('mousemove', onMove, { passive: true })
  document.addEventListener('mouseup', onEnd)
  document.addEventListener('touchmove', onMove, { passive: true })
  document.addEventListener('touchend', onEnd)

  cleanupListeners = () => {
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onEnd)
    document.removeEventListener('touchmove', onMove)
    document.removeEventListener('touchend', onEnd)
  }
}

const localizedSpeedLabel = computed(() => {
  const rate = playbackRate.value
  if (rate === 1) return 'عادی'
  return `${toPersianDigits(rate)}×`
})

const repeatLabel = computed(() => {
  if (repeatMode.value === 'one') return '۱'
  if (repeatMode.value === 'all') return 'همه'
  return 'تکرار'
})

const repeatTitle = computed(() => {
  if (repeatMode.value === 'one') return 'تکرار این آهنگ'
  if (repeatMode.value === 'all') return 'تکرار همه'
  return 'تکرار خاموش'
})

const shuffleTitle = computed(() => {
  if (shuffleMode.value === 'off') return 'پخش تصادفی خاموش'
  if (shuffleMode.value === 'queue') return 'پخش تصادفی صف'
  if (shuffleMode.value === 'catalog') return 'پخش تصادفی از کاتالوگ'
  return 'آهنگ‌های مشابه'
})

const currentTimeLabel = computed(() => formatTimePersian(currentTime.value))
const durationLabel = computed(() =>
  formatTimePersian(duration.value || currentTrack.value?.durationSeconds || 0),
)
const progressStyle = computed(() => ({
  '--accent-color': accentColor.value,
  '--range-progress': `${progressPercent.value}%`,
}))

function close() {
  emit('update:visible', false)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') close()
}

function onSeek(e: Event) {
  seekPercent(Number((e.target as HTMLInputElement).value))
}

function onVolume(val: number | number[]) {
  setVolume(typeof val === 'number' ? val : (val[0] ?? 0))
}

watch(
  () => props.visible,
  (val) => {
    if (val) window.history.pushState(null, '')
  },
)

onMounted(() => {
  recalcHeight()
  window.addEventListener('popstate', close)
  window.addEventListener('resize', recalcHeight)
  document.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  window.removeEventListener('popstate', close)
  window.removeEventListener('resize', recalcHeight)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<style scoped>
/* WCAG 2.5.8: minimum target 24×24 CSS px.
   We keep the visual track thin but make the hit area 44px tall for touch. */
.sheet-range {
  --range-progress: 0%;
  --accent-color: var(--accent);
  width: 100%;
  height: 44px;
  cursor: pointer;
  appearance: none;
  background: transparent;
  padding: 14px 0; /* vertically center the 3px track inside 44px */
  box-sizing: border-box;
}
.sheet-range::-webkit-slider-runnable-track {
  height: 3px;
  border-radius: 999px;
  background: linear-gradient(
    to right,
    var(--accent-color) 0%,
    var(--accent-color) var(--range-progress),
    rgba(255, 255, 255, 0.12) var(--range-progress),
    rgba(255, 255, 255, 0.12) 100%
  );
}
.sheet-range::-webkit-slider-thumb {
  width: 24px;
  height: 24px;
  margin-top: -10.5px; /* (track 3px - thumb 24px) / 2 = -10.5px */
  border-radius: 999px;
  appearance: none;
  background: #fff;
  box-shadow: 0 0 16px color-mix(in srgb, var(--accent-color) 50%, transparent);
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease;
}
.sheet-range::-webkit-slider-thumb:hover,
.sheet-range::-webkit-slider-thumb:focus-visible {
  transform: scale(1.2);
  box-shadow: 0 0 24px color-mix(in srgb, var(--accent-color) 70%, transparent);
}
/* Firefox thumb */
.sheet-range::-moz-range-thumb {
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 999px;
  background: #fff;
  box-shadow: 0 0 16px color-mix(in srgb, var(--accent-color) 50%, transparent);
  cursor: pointer;
}
.sheet-slide-enter-active {
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.sheet-slide-leave-active {
  transition: transform 0.2s ease-in;
}
.sheet-slide-enter-from {
  transform: translateY(100%);
}
.sheet-slide-leave-to {
  transform: translateY(100%);
}
.spring {
  transition:
    transform 0.3s cubic-bezier(0.34, 1, 0.22, 1),
    background-color 0.3s cubic-bezier(0.34, 1, 0.22, 1);
}
@keyframes heart-pop {
  0% {
    transform: scale(1);
  }
  30% {
    transform: scale(1.3);
  }
  60% {
    transform: scale(0.9);
  }
  100% {
    transform: scale(1);
  }
}
.heart-pulse {
  animation: heart-pop 400ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
@media (prefers-reduced-motion: reduce) {
  .sheet-slide-enter-active,
  .sheet-slide-leave-active,
  .sheet-range::-webkit-slider-thumb,
  .spring {
    transition: none;
  }
  .heart-pulse {
    animation: none;
  }
}
</style>
