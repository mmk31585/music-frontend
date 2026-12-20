<template>
  <section
    class="hero-shell relative mb-8 overflow-hidden rounded-2xl p-4 sm:mb-10 sm:rounded-3xl sm:p-7 md:mb-12 md:p-9"
    aria-labelledby="home-greeting-heading"
  >
    <!-- Ambient radial wash & faint spotlight artwork blur -->
    <div class="hero-ambient pointer-events-none absolute inset-0" aria-hidden="true" />
    <img
      v-if="spotlightCover && !spotlightImgFailed"
      :src="spotlightCover"
      alt=""
      aria-hidden="true"
      class="hero-cover-wash pointer-events-none absolute -top-12 -left-12 h-80 w-80 rounded-full object-cover md:h-96 md:w-96"
    />
    <!-- Subtle geometric vinyl arcs -->
    <div class="hero-rings pointer-events-none absolute -bottom-24 -left-24 hidden h-80 w-80 rounded-full md:block" aria-hidden="true" />

    <div class="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between md:gap-8">
      <!-- Greeting & Actions -->
      <div class="min-w-0 flex-1 space-y-4 text-start">
        <div class="flex flex-wrap items-center gap-2">
          <span class="hero-eyebrow inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold">
            <span class="hero-dot h-1.5 w-1.5 rounded-full" aria-hidden="true" />
            <span>{{ $t('home.hero_eyebrow') }}</span>
          </span>

          <RouterLink
            v-if="!isAuthenticated"
            :to="{ name: 'auth' }"
            class="hero-signin-chip inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors sm:min-h-0 sm:py-1"
          >
            <Sparkles class="h-3 w-3" aria-hidden="true" />
            <span>{{ $t('home.hero_sign_in_cta') }}</span>
          </RouterLink>
        </div>

        <div class="space-y-2">
          <h1
            id="home-greeting-heading"
            class="hero-title text-xl leading-snug font-black tracking-tight sm:text-3xl md:text-4xl"
          >
            {{ greetingText }}
          </h1>
          <p class="hero-subtitle max-w-xl text-sm leading-7 md:text-base">
            {{ isAuthenticated ? $t('home.hero_subtitle_user') : $t('home.hero_subtitle_guest') }}
          </p>
        </div>

        <!-- Primary 1-tap actions -->
        <div class="flex flex-wrap items-center gap-2 pt-1 sm:gap-2.5">
          <button
            v-if="hasPlayableQueue"
            type="button"
            class="hero-cta-primary inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-bold whitespace-nowrap transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98] sm:flex-initial sm:px-6"
            @click="onPlayNow"
          >
            <Pause v-if="isSpotlightPlaying" class="h-4 w-4 fill-current" aria-hidden="true" />
            <Play v-else class="h-4 w-4 translate-x-[1px] fill-current" aria-hidden="true" />
            <span>{{ isSpotlightPlaying ? $t('home.pause') : $t('home.hero_play_now') }}</span>
          </button>

          <RouterLink
            v-else
            :to="{ name: 'app.explore' }"
            class="hero-cta-primary inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold whitespace-nowrap transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98] sm:flex-initial sm:px-6"
          >
            <Compass class="h-4 w-4" aria-hidden="true" />
            <span>{{ $t('home.hero_explore') }}</span>
          </RouterLink>

          <button
            v-if="playableQueue.length > 1"
            type="button"
            class="hero-cta-secondary inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98] sm:flex-initial sm:px-5"
            @click="onShufflePlay"
          >
            <Shuffle class="h-4 w-4" aria-hidden="true" />
            <span>{{ $t('home.hero_shuffle') }}</span>
          </button>

          <RouterLink
            v-else-if="hasPlayableQueue"
            :to="{ name: 'app.explore' }"
            class="hero-cta-secondary inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98] sm:flex-initial sm:px-5"
          >
            <Compass class="h-4 w-4" aria-hidden="true" />
            <span>{{ $t('home.hero_explore') }}</span>
          </RouterLink>
        </div>

        <!-- Mood / Vibe Discovery Pills -->
        <div class="mood-strip no-scrollbar -mx-4 flex snap-x snap-proximity gap-2 overflow-x-auto px-4 pt-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          <RouterLink
            v-for="pill in moodPills"
            :key="pill.id"
            :to="pill.to"
            class="mood-pill inline-flex min-h-[44px] shrink-0 snap-start items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium whitespace-nowrap transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 sm:min-h-0 sm:px-3.5 sm:py-1.5"
          >
            <component :is="pill.icon" class="h-3.5 w-3.5 shrink-0 opacity-85" aria-hidden="true" />
            <span>{{ $t(pill.labelKey) }}</span>
          </RouterLink>
        </div>
      </div>

      <!-- Desktop Spotlight Card -->
      <div v-if="spotlightTrack" class="hidden shrink-0 md:block">
        <button
          type="button"
          class="spotlight-card group relative flex w-60 cursor-pointer flex-col overflow-hidden rounded-2xl p-2.5 text-start transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 lg:w-64"
          :aria-label="
            isSpotlightPlaying
              ? $t('home.pause_track', { title: spotlightTrack.title })
              : $t('home.play_track', { title: spotlightTrack.title })
          "
          @click="onPlayNow"
        >
          <div class="spotlight-art relative aspect-square w-full overflow-hidden rounded-xl">
            <img
              v-if="spotlightCover && !spotlightImgFailed"
              :src="spotlightCover"
              :alt="spotlightTrack.title"
              class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              @error="spotlightImgFailed = true"
            />
            <div v-else class="spotlight-art-fallback flex h-full w-full items-center justify-center">
              <Disc3 class="h-12 w-12 opacity-65" aria-hidden="true" />
            </div>

            <span class="spotlight-badge absolute top-2.5 start-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-md">
              {{ spotlightTrack.featured_title || $t('home.hero_spotlight_badge') }}
            </span>

            <span
              class="spotlight-fab absolute end-2.5 bottom-2.5 flex h-10 w-10 items-center justify-center rounded-full shadow-lg transition-transform duration-200 group-hover:scale-105"
              aria-hidden="true"
            >
              <Pause v-if="isSpotlightPlaying" class="h-4 w-4 fill-current" />
              <Play v-else class="h-4 w-4 translate-x-[1px] fill-current" />
            </span>
          </div>

          <div class="mt-3 flex min-w-0 items-center justify-between gap-2 px-1 pb-0.5">
            <div class="min-w-0 flex-1">
              <p class="hero-title truncate text-sm font-bold" dir="auto">
                {{ spotlightTrack.title }}
              </p>
              <p class="hero-subtitle truncate text-xs" dir="auto">
                {{ spotlightTrack.artist_name || $t('common.unknown_artist') }}
              </p>
            </div>
            <span
              v-if="spotlightDuration"
              class="spotlight-duration shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium tabular-nums"
            >
              {{ spotlightDuration }}
            </span>
          </div>
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import {
  Brain,
  Compass,
  Disc3,
  Flame,
  Moon,
  Music,
  Pause,
  Play,
  Radio,
  Shuffle,
  Sparkles,
  SunMedium,
} from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import type { HomeSectionItem } from '@/services/api/home/types'

import { formatDuration, playHomeTrack } from '@/composables/home/useHome'
import { usePlayer } from '@/composables/player/usePlayer'
import { useUserAuthStore } from '@/stores/user-auth'

const props = defineProps<{
  featuredItems: HomeSectionItem[]
  newReleaseItems: HomeSectionItem[]
  popularItems: HomeSectionItem[]
}>()

const { t } = useI18n()
const auth = useUserAuthStore()
const player = usePlayer()

const spotlightImgFailed = ref(false)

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
    return `${base}، ${displayName.value}`
  }
  return `${base}، ${t('home.greeting_guest_suffix')}`
})

const playableQueue = computed<HomeSectionItem[]>(() => {
  if (props.featuredItems.length > 0) return props.featuredItems
  if (props.popularItems.length > 0) return props.popularItems
  return props.newReleaseItems
})

const hasPlayableQueue = computed(() => playableQueue.value.length > 0)

const spotlightTrack = computed<HomeSectionItem | null>(() => playableQueue.value[0] ?? null)

const spotlightCover = computed(() => {
  const track = spotlightTrack.value
  if (!track) return undefined
  return track.cover_url || track.cover_large || track.cover_medium || track.cover_small || undefined
})

watch(spotlightCover, () => {
  spotlightImgFailed.value = false
})

const spotlightDuration = computed(() => formatDuration(spotlightTrack.value?.duration_seconds))

const isSpotlightPlaying = computed(() => {
  if (!spotlightTrack.value) return false
  return (
    player.currentTrack.value?.id === String(spotlightTrack.value.id) &&
    Boolean(player.isPlaying.value)
  )
})

const moodPills = [
  { icon: Moon, id: 'calm', labelKey: 'home.mood_calm', to: { name: 'ai.mood-explorer', query: { mood: 'calm' } } },
  { icon: Flame, id: 'energetic', labelKey: 'home.mood_energetic', to: { name: 'ai.mood-explorer', query: { mood: 'energetic' } } },
  { icon: Brain, id: 'focus', labelKey: 'home.mood_focus', to: { name: 'ai.mood-explorer', query: { mood: 'focus' } } },
  { icon: SunMedium, id: 'nostalgia', labelKey: 'home.mood_nostalgia', to: { name: 'search', query: { q: 'نوستالژی' } } },
  { icon: Music, id: 'pop', labelKey: 'home.mood_pop', to: { name: 'search', query: { q: 'پاپ' } } },
  { icon: Radio, id: 'traditional', labelKey: 'home.mood_traditional', to: { name: 'search', query: { q: 'سنتی' } } },
] as const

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
</script>

<style scoped>
.hero-shell {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 14%, var(--c-surface, var(--surface-1, #0e0f14))) 0%,
    var(--c-surface, var(--surface-1, #0e0f14)) 52%,
    color-mix(in srgb, var(--c-surface-container, var(--surface-2, #14151c)) 95%, #000) 100%
  );
  border: 1px solid var(--c-border, var(--border-default, rgba(255, 255, 255, 0.09)));
  box-shadow: var(--shadow-card, 0 18px 48px rgba(0, 0, 0, 0.28));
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
