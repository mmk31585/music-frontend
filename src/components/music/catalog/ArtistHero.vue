<template>
  <div dir="rtl" class="artist-hero relative overflow-hidden">
    <!-- Atmospheric scrim adapted to current theme -->
    <div
      aria-hidden="true"
      class="from-surface-1/85 via-surface-1/35 pointer-events-none absolute inset-0 bg-linear-to-t to-transparent"
    />
    <div
      aria-hidden="true"
      class="from-accent/10 pointer-events-none absolute inset-0 bg-linear-to-bl via-transparent to-transparent"
    />

    <div
      class="relative z-10 flex flex-col items-center gap-6 px-4 pt-10 pb-7 text-center sm:px-6 sm:pt-12 sm:pb-8 md:flex-row md:items-end md:gap-8 md:px-8 md:pt-10 md:text-start lg:px-10 lg:py-10"
    >
      <!-- Artist portrait -->
      <div
        class="ring-border-strong bg-surface-2 relative h-36 w-36 shrink-0 overflow-hidden rounded-full shadow-2xl ring-2 sm:h-44 sm:w-44 md:h-52 md:w-52 lg:h-56 lg:w-56"
      >
        <img
          v-if="resolvedImageUrl && !imgFailed"
          :src="resolvedImageUrl"
          :alt="artist?.name || 'تصویر هنرمند'"
          loading="eager"
          class="h-full w-full object-cover"
          @error="imgFailed = true"
        />
        <div
          v-else
          class="from-accent/25 via-surface-2 to-surface-1 flex h-full w-full items-center justify-center bg-linear-to-br"
        >
          <User aria-hidden="true" class="text-tertiary h-14 w-14 sm:h-16 sm:w-16" />
        </div>
      </div>

      <!-- Artist identity & actions -->
      <div class="min-w-0 flex-1">
        <div
          v-if="artist?.is_verified || artist?.country"
          class="mb-2.5 flex flex-wrap items-center justify-center gap-2 md:justify-start"
        >
          <span
            v-if="artist?.is_verified"
            class="border-accent/25 bg-accent-subtle text-accent inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
          >
            <BadgeCheck aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
            <span>هنرمند تأییدشده</span>
          </span>

          <span
            v-if="artist?.country"
            class="border-border-subtle bg-surface-2/70 text-secondary inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium"
          >
            <MapPin aria-hidden="true" class="text-tertiary h-3.5 w-3.5 shrink-0" />
            <bdi>{{ artist.country }}</bdi>
          </span>
        </div>

        <h1
          class="text-primary text-2xl leading-tight font-black tracking-tight break-words sm:text-4xl md:text-5xl lg:text-6xl"
        >
          <bdi>{{ artist?.name || 'هنرمند' }}</bdi>
        </h1>

        <p
          v-if="monthlyListeners > 0 || followerCount > 0"
          class="text-secondary mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm md:justify-start"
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
          class="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 md:justify-start"
        >
          <button
            type="button"
            :disabled="!hasTracks"
            class="artist-action-primary bg-accent text-accent-text focus-visible:outline-accent inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 enabled:hover:bg-accent-hover enabled:hover-lift disabled:cursor-not-allowed disabled:opacity-50 sm:px-8"
            @click="$emit('playAll')"
          >
            <Play aria-hidden="true" class="h-4 w-4 shrink-0 fill-current" />
            <span>پخش</span>
          </button>

          <button
            type="button"
            :disabled="!hasTracks"
            class="artist-action-secondary border-border-default bg-surface-2/70 text-primary focus-visible:outline-accent inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm font-bold backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 enabled:hover:border-border-strong enabled:hover:bg-surface-3/80 enabled:hover-lift disabled:cursor-not-allowed disabled:opacity-50 sm:px-7"
            @click="$emit('shuffle')"
          >
            <Shuffle aria-hidden="true" class="h-4 w-4 shrink-0" />
            <span>پخش تصادفی</span>
          </button>

          <button
            type="button"
            :aria-pressed="isFollowing"
            :class="[
              'artist-action-secondary hover-lift focus-visible:outline-accent inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm font-bold backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-6',
              isFollowing
                ? 'border-accent/45 bg-accent-subtle text-accent hover:bg-accent/20'
                : 'border-border-default bg-surface-2/70 text-primary hover:border-border-strong hover:bg-surface-3/80',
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
            class="artist-action-secondary border-border-default bg-surface-2/70 text-primary hover:border-border-strong hover:bg-surface-3/80 hover-lift focus-visible:outline-accent inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm font-bold backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-6"
            @click="$emit('share')"
          >
            <Share2 aria-hidden="true" class="h-4 w-4 shrink-0" />
            <span>اشتراک‌گذاری</span>
          </button>

          <button
            type="button"
            aria-label="گزارش مشکل صفحه هنرمند"
            class="artist-action-secondary text-tertiary hover:border-border-subtle hover:bg-surface-2/70 hover:text-primary focus-visible:outline-accent inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-transparent px-3.5 py-2.5 text-xs font-semibold backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2"
            @click="$emit('report')"
          >
            <Flag aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
            <span>گزارش مشکل</span>
          </button>
        </div>

        <p
          v-if="artist?.bio"
          class="text-secondary mx-auto mt-5 line-clamp-2 max-w-xl text-sm leading-relaxed md:mx-0"
        >
          <bdi>{{ truncateBio(artist.bio) }}</bdi>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BadgeCheck, Check, Flag, MapPin, Play, Plus, Share2, Shuffle, User } from 'lucide-vue-next'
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
const resolvedImageUrl = computed(() => normalizeMediaUrl(props.artist?.image_url))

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

function truncateBio(bio: string): string {
  return bio.length > 200 ? `${bio.slice(0, 200)}…` : bio
}
</script>

<style scoped>
.artist-action-primary,
.artist-action-secondary {
  transition:
    background-color var(--motion-normal) var(--ease-smooth),
    border-color var(--motion-normal) var(--ease-smooth),
    color var(--motion-normal) var(--ease-smooth),
    transform var(--motion-normal) var(--ease-out-expo),
    box-shadow var(--motion-normal) var(--ease-smooth);
}

@media (prefers-reduced-motion: reduce) {
  .artist-action-primary,
  .artist-action-secondary {
    transition: none !important;
    transform: none !important;
  }
}
</style>
