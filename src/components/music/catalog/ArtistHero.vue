<template>
  <div dir="rtl" class="artist-hero relative">
    <div
      class="flex flex-col items-center gap-6 px-1 pt-8 pb-8 text-center sm:px-2 sm:pt-12 sm:pb-10 md:flex-row md:items-end md:gap-9 md:text-start"
    >
      <!-- Artist portrait (high-res, borderless soft shadow) -->
      <div
        class="bg-surface-2 relative h-36 w-36 shrink-0 overflow-hidden rounded-full shadow-[0_24px_60px_-16px_rgba(0,0,0,0.65)] sm:h-44 sm:w-44 md:h-52 md:w-52 lg:h-56 lg:w-56"
      >
        <img
          v-if="resolvedImageUrl && !imgFailed"
          :src="resolvedImageUrl"
          :alt="artist?.name || 'تصویر هنرمند'"
          loading="eager"
          decoding="async"
          class="h-full w-full object-cover"
          @error="imgFailed = true"
        />
        <div
          v-else
          class="from-accent/20 via-surface-2 to-surface-1 flex h-full w-full items-center justify-center bg-linear-to-br"
        >
          <User aria-hidden="true" class="text-tertiary h-14 w-14 sm:h-16 sm:w-16" />
        </div>
      </div>

      <!-- Identity & clean actions -->
      <div class="min-w-0 flex-1">
        <div
          v-if="artist?.is_verified || artist?.country"
          class="mb-2 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-semibold md:justify-start"
        >
          <span
            v-if="artist?.is_verified"
            class="text-accent inline-flex items-center gap-1"
          >
            <BadgeCheck aria-hidden="true" class="h-4 w-4 shrink-0" />
            <span>هنرمند تأییدشده</span>
          </span>
          <span
            v-if="artist?.is_verified && artist?.country"
            aria-hidden="true"
            class="text-tertiary"
          >
            •
          </span>
          <span v-if="artist?.country" class="text-secondary">
            <bdi>{{ artist.country }}</bdi>
          </span>
        </div>

        <h1
          class="text-primary text-3xl leading-[1.08] font-black tracking-tight break-words sm:text-5xl md:text-6xl lg:text-7xl"
        >
          <bdi>{{ artist?.name || 'هنرمند' }}</bdi>
        </h1>

        <p
          v-if="monthlyListeners > 0 || followerCount > 0"
          class="text-secondary mt-3.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm md:justify-start"
        >
          <span v-if="monthlyListeners > 0" class="inline-flex items-center gap-1.5">
            <span class="text-primary font-bold tabular-nums">
              {{ formatListeners(monthlyListeners) }}
            </span>
            <span>شنونده ماهانه</span>
          </span>
          <span
            v-if="monthlyListeners > 0 && followerCount > 0"
            aria-hidden="true"
            class="text-tertiary"
          >
            •
          </span>
          <span v-if="followerCount > 0" class="inline-flex items-center gap-1.5">
            <span class="text-primary font-bold tabular-nums">
              {{ formatListeners(followerCount) }}
            </span>
            <span>دنبال‌کننده</span>
          </span>
        </p>

        <div
          class="mt-7 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 md:justify-start"
        >
          <button
            type="button"
            :disabled="!hasTracks"
            class="artist-action bg-accent text-accent-text focus-visible:outline-accent inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-7 py-2.5 text-sm font-bold shadow-[0_10px_30px_-8px_color-mix(in_oklch,var(--accent)_55%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 enabled:hover:scale-[1.02] enabled:hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-45 sm:px-8"
            @click="$emit('playAll')"
          >
            <Play aria-hidden="true" class="h-4 w-4 shrink-0 fill-current" />
            <span>پخش</span>
          </button>

          <button
            type="button"
            :disabled="!hasTracks"
            aria-label="پخش تصادفی"
            class="artist-action text-primary hover:bg-white/10 focus-visible:outline-accent inline-flex min-h-[46px] min-w-[46px] items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-45"
            @click="$emit('shuffle')"
          >
            <Shuffle aria-hidden="true" class="h-4.5 w-4.5 shrink-0" />
            <span class="hidden sm:inline">تصادفی</span>
          </button>

          <button
            type="button"
            :aria-pressed="isFollowing"
            :class="[
              'artist-action focus-visible:outline-accent inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2',
              isFollowing
                ? 'bg-accent/15 text-accent hover:bg-accent/22'
                : 'bg-white/8 text-primary hover:bg-white/14',
            ]"
            @click="$emit('toggleFollow')"
          >
            <component
              :is="isFollowing ? Check : Plus"
              aria-hidden="true"
              class="h-4 w-4 shrink-0"
            />
            <span>{{ isFollowing ? 'دنبال‌شده' : 'دنبال کردن' }}</span>
          </button>

          <button
            type="button"
            aria-label="اشتراک‌گذاری هنرمند"
            class="artist-action text-secondary hover:bg-white/10 hover:text-primary focus-visible:outline-accent inline-flex min-h-[46px] min-w-[46px] items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2"
            @click="$emit('share')"
          >
            <Share2 aria-hidden="true" class="h-4.5 w-4.5 shrink-0" />
          </button>

          <button
            type="button"
            aria-label="گزارش مشکل صفحه هنرمند"
            class="artist-action text-tertiary hover:bg-white/10 hover:text-primary focus-visible:outline-accent inline-flex min-h-[46px] min-w-[46px] items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2"
            @click="$emit('report')"
          >
            <Flag aria-hidden="true" class="h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BadgeCheck, Check, Flag, Play, Plus, Share2, Shuffle, User } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'

import type { Artist } from '@/services/api/catalog/artists'

import { normalizeMediaUrl } from '@/utils/helpers'
import { toPersianDigits } from '@/utils/persian'

const props = withDefaults(
  defineProps<{
    artist: Artist | null
    followerCount?: number
    hasTracks?: boolean
    isFollowing: boolean
    monthlyListeners: number
  }>(),
  {
    followerCount: 0,
    hasTracks: true,
  },
)

defineEmits<{
  playAll: []
  report: []
  share: []
  shuffle: []
  toggleFollow: []
}>()

const imgFailed = ref(false)

function upgradeHighResArtistUrl(url: null | string): null | string {
  if (!url) return null
  // Upgrade cached low-res Deezer CDN portraits (250x250 / 500x500) to 1000x1000.
  return url
    .replace(/\/(?:250x250|500x500)-/g, '/1000x1000-')
    .replace('picture_medium', 'picture_xl')
}

const resolvedImageUrl = computed(() =>
  upgradeHighResArtistUrl(normalizeMediaUrl(props.artist?.image_url)),
)

watch(
  () => props.artist?.image_url,
  () => {
    imgFailed.value = false
  },
)

function formatListeners(n: number): string {
  const safe = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
  if (safe >= 1_000_000) {
    const val = (safe / 1_000_000).toFixed(1).replace(/\.0$/, '')
    return `${toPersianDigits(val)} میلیون`
  }
  if (safe >= 1_000) {
    const val = (safe / 1_000).toFixed(1).replace(/\.0$/, '')
    return `${toPersianDigits(val)} هزار`
  }
  return toPersianDigits(safe)
}
</script>

<style scoped>
.artist-action {
  transition:
    background-color var(--motion-normal) var(--ease-smooth),
    color var(--motion-normal) var(--ease-smooth),
    transform var(--motion-normal) var(--ease-out-expo);
}

@media (prefers-reduced-motion: reduce) {
  .artist-action {
    transition: none !important;
    transform: none !important;
  }
}
</style>
