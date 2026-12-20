<template>
  <Transition name="bar-slide">
    <div
      v-if="currentTrack"
      key="mobile-bar"
      role="region"
      aria-label="پخش‌کننده کوچک موسیقی"
      class="fixed inset-x-2.5 z-45 select-none lg:hidden"
      style="
        bottom: calc(4rem + max(0.5rem, env(safe-area-inset-bottom, 0px)));
        padding-left: env(safe-area-inset-left, 0px);
        padding-right: env(safe-area-inset-right, 0px);
      "
    >
      <div
        class="relative flex items-center gap-2 overflow-hidden rounded-2xl border border-white/12 bg-[#0d0f16]/88 p-1.5 ps-2 pe-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_14px_38px_rgba(0,0,0,0.55)] backdrop-blur-xl"
      >
        <!-- Artwork background blur -->
        <img
          v-if="coverUrl && !imgFailed"
          :src="coverUrl"
          alt=""
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-25 blur-2xl"
          @error="imgFailed = true"
        />
        <div
          class="pointer-events-none absolute inset-0 bg-linear-to-r from-[#08090c]/85 via-[#08090c]/65 to-[#08090c]/85"
          aria-hidden="true"
        />

        <!-- Track button (artwork + metadata, no nested buttons!) -->
        <button
          type="button"
          class="focus-visible:ring-emerald-400/70 relative flex min-h-[44px] min-w-0 flex-1 items-center gap-2.5 rounded-xl text-start focus-visible:ring-2 focus-visible:outline-none"
          aria-label="باز کردن پخش‌کننده تمام‌صفحه"
          @click="$emit('open-fullscreen')"
        >
          <div class="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/10 shadow-md">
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
              class="flex h-full w-full items-center justify-center bg-linear-to-br from-emerald-500/25 via-emerald-500/10 to-white/5"
            >
              <Music class="h-5 w-5 text-white/50" aria-hidden="true" />
            </div>
          </div>

          <div class="min-w-0 flex-1">
            <p class="mobile-track-title truncate text-sm font-semibold text-white">
              <bdi>{{ title }}</bdi>
            </p>
            <p class="mobile-track-artist truncate text-xs text-white/65">
              <bdi>{{ artistName }}</bdi>
            </p>
          </div>
        </button>

        <!-- Transport controls (sibling of track button, kept LTR for icon semantics) -->
        <div dir="ltr" class="relative flex shrink-0 items-center gap-0.5">
          <GuestPlayGate action="play" @proceed="props.togglePlayPause" #default="{ proceed }">
            <button
              type="button"
              class="flex h-11 w-11 items-center justify-center rounded-full shadow-lg transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none disabled:opacity-40"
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
            class="flex h-11 w-11 items-center justify-center rounded-full text-white/75 transition-transform hover:bg-white/10 hover:text-white active:scale-95 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none disabled:opacity-30"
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
          class="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-white/8"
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
import { getTextColor } from '@/utils/helpers'

interface Props {
  artistName: string
  coverUrl: null | string
  currentTrack: null | PlaybackTrack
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

defineEmits<{
  'open-fullscreen': []
  'play-next': []
}>()

const imgFailed = ref(false)

watch(
  () => props.coverUrl,
  () => {
    imgFailed.value = false
  },
)

const accentColor = computed(() => props.progressColor || 'var(--c-primary, var(--p-500, #10b981))')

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
