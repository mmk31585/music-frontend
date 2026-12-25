<template>
  <div class="w-full shrink-0 px-4">
    <!-- Primary Transport Row (strictly LTR for universal playback semantics) -->
    <div dir="ltr" class="flex items-center justify-between gap-2 px-1">
      <button
        type="button"
        data-shuffle-btn
        class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors active:scale-95 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
        :class="shuffleMode !== 'off' ? 'text-accent' : 'text-white/60 hover:text-white'"
        :aria-label="shuffleAriaLabel"
        :aria-expanded="showShuffleMenu"
        aria-haspopup="menu"
        @click="$emit('open-shuffle', $event)"
      >
        <span class="relative inline-flex items-center justify-center">
          <Shuffle aria-hidden="true" class="h-5 w-5" />
          <span
            v-if="shuffleMode !== 'off'"
            class="bg-accent absolute -top-2 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] leading-none font-bold text-slate-950 shadow-sm ring-2 ring-[#0c0e14]"
            aria-hidden="true"
          >
            {{ shuffleIndicator }}
          </span>
        </span>
      </button>

      <button
        type="button"
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white/90 transition-transform active:scale-92 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none disabled:opacity-25"
        :disabled="!hasPrevious"
        aria-label="آهنگ قبلی"
        @click="$emit('previous')"
      >
        <SkipBack aria-hidden="true" class="h-8 w-8 fill-current/20" />
      </button>

      <button
        type="button"
        class="flex shrink-0 items-center justify-center rounded-full shadow-2xl transition-transform duration-150 hover:scale-104 active:scale-94 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none disabled:opacity-40"
        :class="compact ? 'h-14 w-14' : 'h-[72px] w-[72px]'"
        :style="playBtnStyle"
        :disabled="!hasTrack || isLoading"
        :aria-label="playAriaLabel"
        :aria-busy="isLoading || isBuffering"
        @click="$emit('toggle-play')"
      >
        <Loader2
          v-if="isLoading || isBuffering"
          aria-hidden="true"
          class="animate-spin"
          :class="compact ? 'h-6 w-6' : 'h-7 w-7'"
        />
        <Pause
          v-else-if="isPlaying"
          aria-hidden="true"
          class="fill-current"
          :class="compact ? 'h-6 w-6' : 'h-8 w-8'"
        />
        <Play
          v-else
          aria-hidden="true"
          class="translate-x-0.5 fill-current"
          :class="compact ? 'h-6 w-6' : 'h-8 w-8'"
        />
      </button>

      <button
        type="button"
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white/90 transition-transform active:scale-92 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none disabled:opacity-25"
        :disabled="!hasNext"
        aria-label="آهنگ بعدی"
        @click="$emit('next')"
      >
        <SkipForward aria-hidden="true" class="h-8 w-8 fill-current/20" />
      </button>

      <button
        type="button"
        data-repeat-btn
        class="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors active:scale-95 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
        :class="repeatMode !== 'off' ? 'text-accent' : 'text-white/60 hover:text-white'"
        :aria-label="repeatAriaLabel"
        :aria-expanded="showRepeatMenu"
        aria-haspopup="menu"
        @click="$emit('open-repeat', $event)"
      >
        <Repeat1 v-if="repeatMode === 'one'" aria-hidden="true" class="h-5 w-5" />
        <Repeat v-else aria-hidden="true" class="h-5 w-5" />
      </button>
    </div>

    <!-- Secondary Action Row (direct one-tap access to Like, Playlist, Lyrics, Queue) -->
    <div v-if="!compact" class="mt-3 flex items-center justify-around px-2">
      <button
        type="button"
        class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full transition-all duration-150 active:scale-90 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none disabled:opacity-30"
        :class="liked ? 'text-rose-400' : 'text-white/65 hover:text-white'"
        :disabled="!hasTrack"
        :aria-label="liked ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'"
        :aria-pressed="liked"
        @click="$emit('toggle-like')"
      >
        <Heart
          aria-hidden="true"
          class="h-5.5 w-5.5 transition-transform duration-200"
          :class="liked ? 'like-pop fill-current' : ''"
        />
      </button>

      <button
        type="button"
        class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-white/65 transition-colors hover:text-white active:scale-90 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none disabled:opacity-30"
        :disabled="!hasTrack"
        aria-label="افزودن به پلی‌لیست"
        title="افزودن به پلی‌لیست"
        @click="$emit('add-to-playlist')"
      >
        <ListPlus aria-hidden="true" class="h-5.5 w-5.5" />
      </button>

      <button
        type="button"
        class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none active:scale-90 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:text-white/65"
        :class="isLyricsActive && hasLyricsOrLoading ? 'bg-accent/18 text-accent' : 'text-white/65 hover:text-white'"
        :disabled="!hasLyricsOrLoading"
        aria-label="نمایش متن آهنگ"
        :aria-pressed="isLyricsActive && hasLyricsOrLoading"
        :title="hasLyricsOrLoading ? 'متن آهنگ' : 'متن این آهنگ در دسترس نیست'"
        @click="$emit('toggle-lyrics')"
      >
        <AlignLeft aria-hidden="true" class="h-5.5 w-5.5" />
      </button>

      <button
        type="button"
        class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-white/65 transition-colors hover:text-white active:scale-90 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
        :aria-label="queueCount > 0 ? `صف پخش (${queueCount} آهنگ)` : 'صف پخش'"
        title="صف پخش"
        @click="$emit('open-queue')"
      >
        <span class="relative inline-flex items-center justify-center">
          <ListMusic aria-hidden="true" class="h-5.5 w-5.5" />
          <span
            v-if="queueCount > 0"
            dir="ltr"
            aria-hidden="true"
            class="absolute -top-2 -inset-e-2.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full border border-white/25 bg-[#161a24] px-1 font-mono text-[10px] leading-none font-bold tabular-nums text-white shadow-sm"
          >
            {{ queueCount > 99 ? '99+' : queueCount }}
          </span>
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  AlignLeft,
  Heart,
  ListMusic,
  ListPlus,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
} from 'lucide-vue-next'

defineProps<{
  compact?: boolean
  hasLyricsOrLoading: boolean
  hasNext: boolean
  hasPrevious: boolean
  hasTrack: boolean
  isBuffering: boolean
  isLoading: boolean
  isLyricsActive: boolean
  isPlaying: boolean
  liked: boolean
  playAriaLabel: string
  playBtnStyle: Record<string, string>
  queueCount: number
  repeatAriaLabel: string
  repeatMode: 'all' | 'off' | 'one'
  showRepeatMenu: boolean
  showShuffleMenu: boolean
  shuffleAriaLabel: string
  shuffleIndicator: string
  shuffleMode: 'catalog' | 'off' | 'queue' | 'similar'
}>()

defineEmits<{
  'add-to-playlist': []
  next: []
  'open-queue': []
  'open-repeat': [event: MouseEvent]
  'open-shuffle': [event: MouseEvent]
  previous: []
  'toggle-like': []
  'toggle-lyrics': []
  'toggle-play': []
}>()
</script>

<style scoped>
.like-pop {
  animation: like-bounce 320ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes like-bounce {
  0% {
    transform: scale(0.8);
  }
  55% {
    transform: scale(1.22);
  }
  100% {
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .like-pop {
    animation: none !important;
  }
}
</style>
