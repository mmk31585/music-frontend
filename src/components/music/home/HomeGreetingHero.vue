<template>
  <section
    class="hero-shell relative mb-5 overflow-hidden rounded-2xl p-3.5 sm:mb-7 sm:rounded-3xl sm:p-5"
    aria-labelledby="home-greeting-heading"
  >
    <!-- Subtle ambient radial wash + spotlight cover backdrop (CSS background avoids decorative LCP img) -->
    <div
      v-if="spotlightCover && !spotlightImgFailed"
      class="hero-cover-wash pointer-events-none absolute inset-0 h-full w-full bg-cover bg-center"
      :style="{ backgroundImage: `url(${JSON.stringify(spotlightCover)})` }"
      aria-hidden="true"
    />
    <div class="hero-ambient pointer-events-none absolute inset-0" aria-hidden="true" />

    <!-- Compact Mobile Discovery Banner (< md) -->
    <div v-if="spotlightTrack" class="relative z-10 flex items-center gap-3 md:hidden" @contextmenu.prevent="openSpotlightMenu">
      <button
        type="button"
        class="spotlight-art relative h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-xl shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2"
        :aria-label="
          isSpotlightPlaying
            ? $t('home.pause_track', { title: spotlightTrack.title })
            : $t('home.play_track', { title: spotlightTrack.title })
        "
        @click="onPlayNow"
      >
        <img
          v-if="spotlightCover && !spotlightImgFailed"
          :src="spotlightCover"
          :alt="spotlightTrack.title"
          class="h-full w-full object-cover transition-opacity duration-300"
          :class="spotlightImgLoaded ? 'opacity-100' : 'opacity-0'"
          @load="onSpotlightLoad"
          @error="onSpotlightError"
        />
        <ArtworkFallback
          v-else
          :label="spotlightTrack.title || spotlightTrack.artist_name"
          variant="track"
          size="sm"
        />
      </button>

      <div class="min-w-0 flex-1 text-start">
        <span class="hero-subtitle block text-[10px] font-semibold">
          {{ spotlightTrack.featured_title || $t('home.hero_spotlight_badge') }}
        </span>
        <RouterLink
          :to="{ name: 'track.detail', params: { id: String(spotlightTrack.id) } }"
          class="hero-title block truncate text-sm leading-snug font-extrabold hover:underline"
          dir="auto"
        >
          {{ spotlightTrack.title }}
        </RouterLink>
        <p class="hero-subtitle truncate text-xs" dir="auto">
          {{ spotlightTrack.artist_name || $t('common.unknown_artist') }}
        </p>
      </div>

      <button
        type="button"
        class="spotlight-fab flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full shadow-lg transition-transform duration-150 active:scale-95"
        :aria-label="
          isSpotlightPlaying
            ? $t('home.pause_track', { title: spotlightTrack.title })
            : $t('home.play_track', { title: spotlightTrack.title })
        "
        @click="onPlayNow"
      >
        <Pause v-if="isSpotlightPlaying" class="h-5 w-5 fill-current" />
        <Play v-else class="h-5 w-5 translate-x-[1px] fill-current" />
      </button>
    </div>

    <!-- Compact Mobile Fallback when no featured track exists yet -->
    <div v-else class="relative z-10 flex items-center justify-between gap-3 md:hidden">
      <div class="flex min-w-0 flex-1 items-center gap-2.5">
        <div
          v-if="isAuthenticated"
          class="user-avatar-chip h-9 w-9 shrink-0 overflow-hidden rounded-full ring-1 ring-white/15"
        >
          <img
            v-if="userAvatarUrl && !avatarImgFailed"
            :src="userAvatarUrl"
            :alt="displayName"
            referrerpolicy="no-referrer"
            class="h-full w-full object-cover"
            @error="avatarImgFailed = true"
          />
          <ArtworkFallback
            v-else
            :label="displayName"
            variant="artist"
            size="xs"
          />
        </div>
        <h1 class="hero-title min-w-0 flex-1 truncate text-base font-black">
          <bdi>{{ greetingText }}</bdi>
        </h1>
      </div>
      <RouterLink
        :to="{ name: 'app.explore' }"
        class="hero-cta-primary inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-bold"
      >
        <Compass class="h-4 w-4" aria-hidden="true" />
        <span>{{ $t('home.hero_explore') }}</span>
      </RouterLink>
    </div>

    <!-- Desktop Balanced Hero Banner (md+) -->
    <div class="relative z-10 hidden md:flex md:flex-row md:items-center md:justify-between md:gap-6">
      <!-- Greeting & Actions -->
      <div class="min-w-0 flex-1 space-y-2.5 text-start">
        <div class="flex min-w-0 items-center gap-3">
          <div
            v-if="isAuthenticated"
            class="user-avatar-chip h-10 w-10 shrink-0 overflow-hidden rounded-full ring-1 ring-white/15 lg:h-11 lg:w-11"
          >
            <img
              v-if="userAvatarUrl && !avatarImgFailed"
              :src="userAvatarUrl"
              :alt="displayName"
              referrerpolicy="no-referrer"
              class="h-full w-full object-cover"
              @error="avatarImgFailed = true"
            />
            <ArtworkFallback
              v-else
              :label="displayName"
              variant="artist"
              size="sm"
            />
          </div>
          <h1
            id="home-greeting-heading"
            class="hero-title min-w-0 flex-1 truncate text-2xl leading-snug font-black tracking-tight lg:text-3xl"
            :title="greetingText"
          >
            <bdi>{{ greetingText }}</bdi>
          </h1>
        </div>

        <!-- Compact 1-tap actions -->
        <div class="flex flex-wrap items-center gap-2 pt-0.5">
          <button
            v-if="hasPlayableQueue"
            type="button"
            class="hero-cta-primary inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm font-bold whitespace-nowrap transition-[transform,opacity,background-color,border-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98]"
            @click="onPlayNow"
          >
            <Pause v-if="isSpotlightPlaying" class="h-4 w-4 fill-current" aria-hidden="true" />
            <Play v-else class="h-4 w-4 translate-x-[1px] fill-current" aria-hidden="true" />
            <span>{{ isSpotlightPlaying ? $t('home.pause') : $t('home.hero_play_now') }}</span>
          </button>

          <RouterLink
            v-else
            :to="{ name: 'app.explore' }"
            class="hero-cta-primary inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold whitespace-nowrap transition-[transform,opacity,background-color,border-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98]"
          >
            <Compass class="h-4 w-4" aria-hidden="true" />
            <span>{{ $t('home.hero_explore') }}</span>
          </RouterLink>

          <button
            v-if="playableQueue.length > 1"
            type="button"
            class="hero-cta-secondary inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-[transform,opacity,background-color,border-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98]"
            @click="onShufflePlay"
          >
            <Shuffle class="h-3.5 w-3.5" aria-hidden="true" />
            <span>{{ $t('home.hero_shuffle') }}</span>
          </button>

          <RouterLink
            v-else-if="hasPlayableQueue"
            :to="{ name: 'app.explore' }"
            class="hero-cta-secondary inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-[transform,opacity,background-color,border-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98]"
          >
            <Compass class="h-3.5 w-3.5" aria-hidden="true" />
            <span>{{ $t('home.hero_explore') }}</span>
          </RouterLink>
        </div>
      </div>

      <!-- Spotlight Strip -->
      <div v-if="spotlightTrack" class="shrink-0">
        <div
          class="spotlight-card group flex w-full items-center gap-3 rounded-2xl p-2.5 transition-[transform,opacity,background-color,border-color] duration-200 md:w-72 lg:w-80"
          @contextmenu.prevent="openSpotlightMenu"
        >
          <button
            type="button"
            class="spotlight-art relative h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2"
            :aria-label="
              isSpotlightPlaying
                ? $t('home.pause_track', { title: spotlightTrack.title })
                : $t('home.play_track', { title: spotlightTrack.title })
            "
            @click="onPlayNow"
          >
            <img
              v-if="spotlightCover && !spotlightImgFailed"
              :src="spotlightCover"
              :alt="spotlightTrack.title"
              class="h-full w-full object-cover transition-[transform,opacity] duration-300 group-hover:scale-105"
              :class="spotlightImgLoaded ? 'opacity-100' : 'opacity-0'"
              @load="onSpotlightLoad"
              @error="onSpotlightError"
            />
            <ArtworkFallback
              v-else
              :label="spotlightTrack.title || spotlightTrack.artist_name"
              variant="track"
              size="sm"
            />
          </button>

          <div class="min-w-0 flex-1 text-start">
            <span class="hero-subtitle block text-[10px] font-semibold">
              {{ spotlightTrack.featured_title || $t('home.hero_spotlight_badge') }}
            </span>
            <RouterLink
              :to="{ name: 'track.detail', params: { id: String(spotlightTrack.id) } }"
              class="hero-title block truncate text-sm font-bold hover:underline"
              dir="auto"
            >
              {{ spotlightTrack.title }}
            </RouterLink>
            <p class="hero-subtitle truncate text-xs" dir="auto">
              {{ spotlightTrack.artist_name || $t('common.unknown_artist') }}
            </p>
          </div>

          <button
            type="button"
            class="spotlight-fab flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full shadow transition-transform duration-150 hover:scale-105 active:scale-95"
            :aria-label="
              isSpotlightPlaying
                ? $t('home.pause_track', { title: spotlightTrack.title })
                : $t('home.play_track', { title: spotlightTrack.title })
            "
            @click="onPlayNow"
          >
            <Pause v-if="isSpotlightPlaying" class="h-4 w-4 fill-current" />
            <Play v-else class="h-4 w-4 translate-x-[1px] fill-current" />
          </button>
        </div>
      </div>
    </div>

    <ContextMenu
      v-model:visible="spotlightMenuVisible"
      :sections="spotlightSections"
      :header="spotlightHeader"
      :accent-color="spotlightAccentColor"
      :position="spotlightMenuPos"
    />
  </section>
</template>

<script setup lang="ts">
import {
  Compass,
  Pause,
  Play,
  Shuffle,
} from 'lucide-vue-next'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import type { HomeSectionItem } from '@/services/api/home/types'

import ArtworkFallback from '@/components/common/ArtworkFallback.vue'
import ContextMenu from '@/components/common/ContextMenu.vue'
import { pickSpotlightTrack, playHomeTrack } from '@/composables/home/useHome'
import { usePlayer } from '@/composables/player/usePlayer'
import { useTrackContextMenu } from '@/composables/useTrackContextMenu'
import { useUserAuthStore } from '@/stores/user-auth'
import { COVER_LOAD_TIMEOUT_MS } from '@/utils/coverFallback'
import { normalizeMediaUrl } from '@/utils/helpers'

const props = defineProps<{
  featuredItems: HomeSectionItem[]
  newReleaseItems: HomeSectionItem[]
  personalizedItems?: HomeSectionItem[]
  popularItems: HomeSectionItem[]
  spotlightTrack?: HomeSectionItem | null
}>()

const { t } = useI18n()
const auth = useUserAuthStore()
const player = usePlayer()

const spotlightImgFailed = ref(false)
const spotlightImgLoaded = ref(false)
const avatarImgFailed = ref(false)
let spotlightTimeoutId: null | ReturnType<typeof setTimeout> = null

const isAuthenticated = computed(() => auth.isAuthenticated && !auth.isGuest)

const displayName = computed(() => {
  const user = auth.user as null | {
    display_name?: null | string
    displayName?: null | string
    name?: null | string
    username?: null | string
  }
  if (!user) return ''
  return (user.displayName || user.display_name || user.name || user.username || '').trim()
})

const userAvatarUrl = computed(() => {
  const user = auth.user as null | {
    avatar_url?: null | string
    avatarUrl?: null | string
  }
  const raw = user?.avatarUrl || user?.avatar_url || null
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : null
})

watch(userAvatarUrl, () => {
  avatarImgFailed.value = false
})

const greetingKey = computed(() => {
  const hour = new Date().getHours()
  if (hour >= 5 && hour < 12) return 'home.greeting_morning'
  if (hour >= 12 && hour < 17) return 'home.greeting_noon'
  if (hour >= 17 && hour < 21) return 'home.greeting_evening'
  return 'home.greeting_night'
})

const greetingText = computed(() => {
  const base = t(greetingKey.value)
  if (isAuthenticated.value && displayName.value) {
    return t('home.greeting_with_name', { greeting: base, name: displayName.value })
  }
  return t('home.greeting_guest', { greeting: base })
})

const playableQueue = computed<HomeSectionItem[]>(() => {
  if (props.personalizedItems && props.personalizedItems.length > 0) return props.personalizedItems
  if (props.featuredItems.length > 0) return props.featuredItems
  if (props.popularItems.length > 0) return props.popularItems
  return props.newReleaseItems
})

const hasPlayableQueue = computed(() => playableQueue.value.length > 0)

const spotlightTrack = computed<HomeSectionItem | null>(() => {
  if (props.spotlightTrack !== undefined) return props.spotlightTrack
  return pickSpotlightTrack(playableQueue.value)
})

const spotlightCover = computed(() => {
  const track = spotlightTrack.value
  if (!track) return undefined
  const raw = track.cover_url || track.cover_large || track.cover_medium || track.cover_small || undefined
  return raw ? (normalizeMediaUrl(raw) ?? undefined) : undefined
})

function clearSpotlightTimeout() {
  if (spotlightTimeoutId !== null) {
    clearTimeout(spotlightTimeoutId)
    spotlightTimeoutId = null
  }
}

watch(
  spotlightCover,
  (next) => {
    clearSpotlightTimeout()
    spotlightImgFailed.value = false
    spotlightImgLoaded.value = false
    if (next) {
      spotlightTimeoutId = setTimeout(() => {
        if (!spotlightImgLoaded.value) {
          spotlightImgFailed.value = true
        }
      }, COVER_LOAD_TIMEOUT_MS)
    }
  },
  { immediate: true },
)

onBeforeUnmount(clearSpotlightTimeout)

function onSpotlightLoad() {
  clearSpotlightTimeout()
  spotlightImgLoaded.value = true
}

function onSpotlightError() {
  clearSpotlightTimeout()
  spotlightImgFailed.value = true
}

const isSpotlightPlaying = computed(() => {
  if (!spotlightTrack.value) return false
  return (
    player.currentTrack.value?.id === String(spotlightTrack.value.id) &&
    Boolean(player.isPlaying.value)
  )
})

const spotlightContextItem = computed(() => spotlightTrack.value)
const {
  accentColor: spotlightAccentColor,
  header: spotlightHeader,
  sections: spotlightSections,
} = useTrackContextMenu(spotlightContextItem)
const spotlightMenuVisible = ref(false)
const spotlightMenuPos = ref({ x: 0, y: 0 })

function onPlayNow() {
  if (!spotlightTrack.value) return
  playHomeTrack(player, spotlightTrack.value, playableQueue.value)
}

function onShufflePlay() {
  const list = playableQueue.value
  if (list.length === 0) return
  const shuffled = [...list]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = shuffled[i]!
    shuffled[i] = shuffled[j]!
    shuffled[j] = tmp
  }
  const first = shuffled[0]
  if (!first) return
  playHomeTrack(player, first, shuffled)
}

function openSpotlightMenu(e: MouseEvent) {
  if (!spotlightTrack.value) return
  spotlightMenuPos.value = { x: e.clientX, y: e.clientY }
  spotlightMenuVisible.value = true
}
</script>

<style scoped>
.hero-shell {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 14%, var(--c-surface, var(--surface-1, #0e0f14))) 0%,
    var(--c-surface, var(--surface-1, #0e0f14)) 52%,
    color-mix(in srgb, var(--c-surface-container, var(--surface-2, #14151c)) 95%, #000) 100%
  );
  border: none;
  box-shadow: var(--shadow-card, 0 14px 36px rgba(0, 0, 0, 0.22));
}

.hero-ambient {
  background:
    radial-gradient(
      circle at 82% 18%,
      color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 20%, transparent),
      transparent 48%
    ),
    radial-gradient(
      circle at 12% 85%,
      color-mix(in srgb, var(--c-primary-container, var(--p-400, #34d399)) 12%, transparent),
      transparent 52%
    );
  animation: hero-breathe 10s ease-in-out infinite;
}

.hero-cover-wash {
  opacity: 0.2;
  filter: blur(56px) saturate(1.3);
}

.hero-rings {
  border: 1px solid color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 18%, transparent);
  box-shadow:
    inset 0 0 0 28px color-mix(in srgb, var(--c-on-surface, #fff) 3%, transparent),
    inset 0 0 0 60px color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 5%, transparent);
}

.hero-eyebrow {
  background: color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 14%, transparent);
  border: 1px solid color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 28%, transparent);
  color: var(--c-primary, var(--accent, #10b981));
}

.hero-dot {
  background: var(--c-primary, var(--accent, #10b981));
  box-shadow: 0 0 8px var(--c-primary, var(--accent, #10b981));
}

.hero-signin-chip {
  background: color-mix(in srgb, var(--c-surface-container, var(--surface-2, #14151c)) 70%, transparent);
  border: 1px solid var(--c-border, var(--border-default, rgba(255, 255, 255, 0.1)));
  color: var(--c-text-muted, var(--text-secondary, rgba(255, 255, 255, 0.72)));
}

.hero-signin-chip:hover {
  border-color: var(--c-primary, var(--accent, #10b981));
  color: var(--c-on-surface, var(--text-primary, #fff));
}

.hero-title {
  color: var(--c-on-surface, var(--text-primary, rgba(255, 255, 255, 0.96)));
}

.hero-subtitle {
  color: var(--c-text-muted, var(--text-secondary, rgba(255, 255, 255, 0.65)));
}

.hero-cta-primary {
  background: var(--c-primary, var(--accent, #10b981));
  color: var(--accent-text, #050608);
  box-shadow: 0 8px 24px color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 28%, transparent);
}

.hero-cta-primary:hover {
  background: var(--accent-hover, var(--c-primary, #34d399));
  transform: translateY(-1px);
}

.hero-cta-primary:focus-visible {
  outline-color: var(--c-primary, var(--accent, #10b981));
}

.hero-cta-secondary {
  background: color-mix(in srgb, var(--c-surface-container, var(--surface-2, #14151c)) 78%, transparent);
  border: 1px solid var(--c-border, var(--border-strong, rgba(255, 255, 255, 0.14)));
  color: var(--c-on-surface, var(--text-primary, rgba(255, 255, 255, 0.92)));
  backdrop-filter: blur(12px);
}

.hero-cta-secondary:hover {
  background: color-mix(in srgb, var(--c-surface-container, var(--surface-3, #1a1c24)) 95%, transparent);
  border-color: color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 40%, transparent);
}

.hero-cta-secondary:focus-visible {
  outline-color: var(--c-primary, var(--accent, #10b981));
}

.mood-strip {
  scrollbar-width: none;
  -ms-overflow-style: none;
  -webkit-overflow-scrolling: touch;
}

.mood-strip::-webkit-scrollbar {
  display: none;
}

.mood-pill {
  background: color-mix(in srgb, var(--c-surface, var(--surface-0, #08090c)) 45%, transparent);
  border: 1px solid var(--c-border, var(--border-default, rgba(255, 255, 255, 0.1)));
  color: var(--c-on-surface, var(--text-primary, rgba(255, 255, 255, 0.84)));
  backdrop-filter: blur(10px);
}

.mood-pill:hover {
  background: color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 14%, transparent);
  border-color: color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 38%, transparent);
  color: var(--c-on-surface, var(--text-primary, #fff));
  transform: translateY(-1px);
}

.mood-pill:focus-visible {
  outline-color: var(--c-primary, var(--accent, #10b981));
}

.spotlight-card {
  background: color-mix(in srgb, var(--c-surface-container, var(--surface-2, #14151c)) 78%, transparent);
  border: 1px solid var(--c-border, var(--border-default, rgba(255, 255, 255, 0.12)));
  box-shadow: var(--shadow-elevated, 0 20px 48px rgba(0, 0, 0, 0.36));
  backdrop-filter: blur(16px);
}

.spotlight-card:hover {
  border-color: color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 45%, transparent);
  transform: translateY(-3px);
}

.spotlight-card:focus-visible {
  outline-color: var(--c-primary, var(--accent, #10b981));
}

.spotlight-art {
  background: var(--c-surface, var(--surface-1, #0e0f14));
}

.spotlight-art-fallback {
  background: radial-gradient(
    circle at 35% 30%,
    color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 24%, var(--surface-2, #14151c)),
    var(--c-surface, var(--surface-1, #0e0f14)) 72%
  );
  color: var(--c-primary, var(--accent, #10b981));
}

.spotlight-badge {
  background: rgba(8, 9, 12, 0.72);
  color: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.spotlight-fab {
  background: var(--c-primary, var(--accent, #10b981));
  color: var(--accent-text, #050608);
}

.spotlight-duration {
  background: color-mix(in srgb, var(--c-on-surface, #fff) 8%, transparent);
  color: var(--c-text-muted, var(--text-secondary, rgba(255, 255, 255, 0.68)));
}

@keyframes hero-breathe {
  0%,
  100% {
    opacity: 0.78;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.04);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-ambient {
    animation: none !important;
  }
  .hero-cta-primary,
  .hero-cta-secondary,
  .mood-pill,
  .spotlight-card,
  .spotlight-fab,
  .spotlight-art img {
    transition: none !important;
  }
  .hero-cta-primary:hover,
  .mood-pill:hover,
  .spotlight-card:hover {
    transform: none !important;
  }
}
</style>
