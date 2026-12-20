<template>
  <div ref="rootRef" class="relative">
    <button
      ref="queueBtnRef"
      type="button"
      class="relative flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-emerald-400/70 focus-visible:outline-none active:scale-95 disabled:pointer-events-none disabled:opacity-30"
      :class="
        upcomingCount > 0 || showQueuePreview
          ? 'text-white hover:bg-white/10'
          : 'text-white/55 hover:bg-white/10 hover:text-white'
      "
      :disabled="!currentTrack"
      :aria-label="`صف پخش — ${upcomingCount} آهنگ در ادامه`"
      :aria-expanded="showQueuePreview"
      aria-haspopup="dialog"
      title="صف پخش"
      @click="showQueuePreview = !showQueuePreview"
      @keydown.escape="closePreview"
    >
      <ListMusic class="h-4 w-4" aria-hidden="true" />
      <span
        v-if="upcomingCount > 0"
        class="absolute -top-0.5 -end-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[9px] font-bold text-slate-950"
        aria-hidden="true"
      >
        {{ upcomingCount > 9 ? '9+' : upcomingCount }}
      </span>
    </button>

    <!-- Up Next mini-preview popup (anchored to inline-end so it opens inward in RTL and LTR) -->
    <Transition name="fade-scale">
      <div
        v-if="showQueuePreview"
        role="dialog"
        aria-label="پیش‌نمایش صف پخش"
        class="absolute end-0 bottom-full z-9999 mb-2 w-72 rounded-2xl border border-white/10 bg-[#14151c] p-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.65)]"
      >
        <!-- Now Playing -->
        <div class="mb-2 px-1.5 pt-0.5">
          <p class="text-[10px] font-semibold tracking-wider text-white/45 uppercase">
            {{ $t('player.now_playing') }}
          </p>
          <div class="mt-1.5 flex items-center gap-2.5">
            <div class="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/6">
              <img
                v-if="currentTrack?.coverUrl && !currentImgFailed"
                :src="currentTrack.coverUrl"
                :alt="currentTrack.title"
                class="h-full w-full object-cover"
                loading="lazy"
                @error="currentImgFailed = true"
              />
              <div v-else class="flex h-full w-full items-center justify-center">
                <Music class="h-4 w-4 text-white/40" aria-hidden="true" />
              </div>
            </div>
            <div class="min-w-0 flex-1 text-start">
              <p class="truncate text-sm font-semibold text-white">
                <bdi>{{ currentTrack?.title }}</bdi>
              </p>
              <p class="truncate text-xs text-white/55">
                <bdi>{{ currentTrack?.artistName }}</bdi>
              </p>
            </div>
            <div v-if="isPlaying" class="flex shrink-0 items-end gap-0.5" aria-hidden="true">
              <span class="animate-equalizer equalizer-bar-1 h-2.5 w-0.5 rounded-full bg-emerald-400" />
              <span class="animate-equalizer equalizer-bar-2 h-3 w-0.5 rounded-full bg-emerald-400" />
              <span class="animate-equalizer equalizer-bar-3 h-2 w-0.5 rounded-full bg-emerald-400" />
            </div>
          </div>
        </div>

        <div class="mx-1.5 my-2 border-t border-white/8" />

        <!-- Next Up -->
        <div v-if="nextTrack" class="px-1 pb-1.5">
          <div class="mb-2 flex items-center gap-1.5 px-0.5 text-[10px] font-semibold tracking-wider text-white/45 uppercase">
            <ChevronDown class="h-3 w-3" aria-hidden="true" />
            <span>{{ $t('player.up_next') }}</span>
            <span
              v-if="upcomingCount > 1"
              class="flex h-4 min-w-4 items-center justify-center rounded-full bg-white/10 px-1 text-[9px] font-bold text-white/75"
            >
              {{ upcomingCount }}
            </span>
            <Shuffle
              v-if="shuffleMode !== 'off'"
              class="ms-auto h-3 w-3 text-emerald-400"
              aria-label="پخش تصادفی فعال است"
              title="پخش تصادفی فعال است — ترتیب بر اساس تصادفی است"
            />
          </div>
          <button
            type="button"
            class="group flex w-full items-center gap-2.5 rounded-xl border border-white/8 bg-white/4 px-2.5 py-2 text-start transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-emerald-400/70 focus-visible:outline-none"
            @click="playNextTrack"
          >
            <div class="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/6">
              <img
                v-if="nextTrack.coverUrl && !nextImgFailed"
                :src="nextTrack.coverUrl"
                :alt="nextTrack.title"
                class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
                @error="nextImgFailed = true"
              />
              <div v-else class="flex h-full w-full items-center justify-center">
                <Music class="h-4 w-4 text-white/40" aria-hidden="true" />
              </div>
              <div
                class="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/45"
                aria-hidden="true"
              >
                <Play class="h-4 w-4 text-white opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
            </div>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium text-white">
                <bdi>{{ nextTrack.title }}</bdi>
              </p>
              <p class="truncate text-xs text-white/55">
                <bdi>{{ nextTrack.artistName }}</bdi>
              </p>
            </div>
            <span class="shrink-0 font-mono text-[10px] tabular-nums text-white/45 group-hover:text-white/70">
              {{ formatTime(nextTrack.durationSeconds ?? 0) }}
            </span>
          </button>
        </div>

        <!-- Shuffle catalog/similar -->
        <div v-else-if="shuffleMode === 'catalog' || shuffleMode === 'similar'" class="px-1 pb-1.5">
          <div class="mb-2 flex items-center gap-1.5 px-0.5 text-[10px] font-semibold tracking-wider text-white/45">
            <Shuffle class="h-3 w-3 text-emerald-400" aria-hidden="true" />
            <span>{{ $t('player.up_next') }}</span>
            <span class="font-normal text-emerald-400/80">— آهنگ تصادفی</span>
          </div>
          <button
            type="button"
            class="group flex w-full items-center gap-2.5 rounded-xl border border-white/8 bg-white/4 px-2.5 py-2 text-start transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-emerald-400/70 focus-visible:outline-none"
            @click="playNextTrack"
          >
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/12">
              <Shuffle class="h-4 w-4 text-emerald-400" aria-hidden="true" />
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-sm font-medium text-white">پرش به آهنگ تصادفی</p>
              <p class="text-xs text-white/50">
                {{ shuffleMode === 'catalog' ? 'انتخاب از کل کاتالوگ' : 'انتخاب از آهنگ‌های مشابه' }}
              </p>
            </div>
          </button>
        </div>

        <div v-else class="flex flex-col items-center gap-1.5 px-2 pt-2 pb-3 text-center">
          <ListMusic class="h-6 w-6 text-white/35" aria-hidden="true" />
          <p class="text-xs text-white/50">{{ $t('player.queue_empty') }}</p>
        </div>

        <!-- View full queue -->
        <button
          type="button"
          class="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-white/70 transition-colors hover:bg-white/8 hover:text-white focus-visible:ring-2 focus-visible:ring-emerald-400/70 focus-visible:outline-none"
          @click="openFullQueue"
        >
          <span>{{ $t('player.view_full_queue') }}</span>
          <ChevronLeft class="h-3.5 w-3.5 ltr:rotate-180" aria-hidden="true" />
        </button>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ChevronDown, ChevronLeft, ListMusic, Music, Play, Shuffle } from 'lucide-vue-next'
import { onMounted, onUnmounted, ref, watch } from 'vue'

import type { PlaybackTrack } from '@/services/api/player'

const props = defineProps<{
  currentTrack: null | PlaybackTrack
  isPlaying: boolean
  nextTrack: null | PlaybackTrack
  shuffleMode: 'catalog' | 'off' | 'queue' | 'similar'
  upcomingCount: number
}>()

const emit = defineEmits<{
  'open-queue': []
  'play-next': []
}>()

const showQueuePreview = ref(false)
const rootRef = ref<HTMLElement | null>(null)
const queueBtnRef = ref<HTMLElement | null>(null)
const currentImgFailed = ref(false)
const nextImgFailed = ref(false)

watch(
  () => props.currentTrack?.coverUrl,
  () => {
    currentImgFailed.value = false
  },
)
watch(
  () => props.nextTrack?.coverUrl,
  () => {
    nextImgFailed.value = false
  },
)

function closePreview() {
  showQueuePreview.value = false
  queueBtnRef.value?.focus()
}

function handleEscapeKey(e: KeyboardEvent) {
  if (showQueuePreview.value && e.key === 'Escape') {
    e.preventDefault()
    closePreview()
  }
}

function openFullQueue() {
  showQueuePreview.value = false
  emit('open-queue')
}

function playNextTrack() {
  emit('play-next')
  showQueuePreview.value = false
}

onMounted(() => {
  document.addEventListener('click', handleOutsideClick)
  document.addEventListener('keydown', handleEscapeKey)
})
onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick)
  document.removeEventListener('keydown', handleEscapeKey)
})

function formatTime(s: number) {
  if (!Number.isFinite(s) || s < 0) return '0:00'
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${m}:${sec.toString().padStart(2, '0')}`
}

function handleOutsideClick(e: MouseEvent) {
  const target = e.target as Node | null
  if (showQueuePreview.value && rootRef.value && target && !rootRef.value.contains(target)) {
    showQueuePreview.value = false
  }
}
</script>

<style scoped>
.fade-scale-enter-active {
  transition:
    opacity 180ms cubic-bezier(0.34, 1.56, 0.64, 1),
    transform 180ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.fade-scale-leave-active {
  transition:
    opacity 110ms ease,
    transform 110ms ease;
}
.fade-scale-enter-from {
  opacity: 0;
  transform: scale(0.95) translateY(4px);
}
.fade-scale-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

.animate-equalizer {
  animation: eq-wave 600ms ease-in-out infinite alternate;
  transform-origin: bottom;
}
.equalizer-bar-1 {
  animation-delay: 0ms;
}
.equalizer-bar-2 {
  animation-delay: 150ms;
}
.equalizer-bar-3 {
  animation-delay: 300ms;
}

@keyframes eq-wave {
  0% {
    transform: scaleY(0.35);
    opacity: 0.6;
  }
  100% {
    transform: scaleY(1);
    opacity: 1;
  }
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
  .animate-equalizer {
    animation: none !important;
    transform: scaleY(0.75);
  }
}
</style>
