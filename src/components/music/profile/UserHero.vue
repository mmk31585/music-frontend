<template>
  <section
    class="user-hero relative w-full overflow-hidden rounded-2xl p-4 sm:rounded-3xl sm:p-8 md:p-10"
    :style="heroStyle"
  >
    <!-- Background ambient aurora -->
    <div
      class="user-hero-aurora pointer-events-none absolute inset-0"
      :style="auroraStyle"
      aria-hidden="true"
    />
    <div class="noise-overlay pointer-events-none absolute inset-0 opacity-[0.03]" aria-hidden="true" />

    <!-- Content -->
    <div class="relative z-10 flex flex-col items-start gap-5 sm:flex-row sm:items-end sm:gap-6 md:gap-8">
      <!-- Avatar block -->
      <div class="relative shrink-0">
        <div
          class="user-hero-avatar relative h-20 w-20 overflow-hidden rounded-full sm:h-28 sm:w-28 md:h-32 md:w-32"
          :class="effectivePlaying ? 'user-hero-avatar--playing' : ''"
        >
          <div
            v-if="effectivePlaying"
            class="pulse-ring pointer-events-none absolute -inset-1.5 rounded-full"
            aria-hidden="true"
          />
          <img
            v-if="avatarUrl && !avatarFailed"
            :src="avatarUrl"
            :alt="displayName"
            class="h-full w-full object-cover"
            loading="lazy"
            @error="avatarFailed = true"
          />
          <div
            v-else
            class="user-hero-avatar-fallback flex h-full w-full items-center justify-center"
          >
            <span class="text-3xl font-black sm:text-4xl">{{
              displayName.charAt(0).toUpperCase()
            }}</span>
          </div>
        </div>

        <!-- Creator badge -->
        <div
          v-if="isCreator"
          class="creator-badge absolute -end-0.5 -bottom-0.5 flex h-7 w-7 items-center justify-center rounded-full"
          title="تولیدکننده تأییدشده"
          aria-label="تولیدکننده تأییدشده"
        >
          <BadgeCheck aria-hidden="true" class="h-4 w-4" />
        </div>
      </div>

      <!-- Info block -->
      <div class="flex w-full min-w-0 flex-1 flex-col gap-3">
        <!-- Name + handle -->
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <p class="hero-eyebrow text-xs font-semibold">
              {{ isOwnProfile ? 'پروفایل کاربری شما' : 'پروفایل شنونده' }}
            </p>
            <span
              v-if="isProfilePublic === false"
              class="hero-privacy-badge inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
            >
              <Lock aria-hidden="true" class="h-2.5 w-2.5" />
              خصوصی
            </span>
          </div>
          <h1 class="hero-name mt-1 truncate font-black">
            <bdi>{{ displayName }}</bdi>
          </h1>
          <p v-if="handle" class="hero-handle mt-1 text-sm" dir="ltr">@{{ handle }}</p>
        </div>

        <!-- Bio -->
        <p v-if="bio" class="hero-bio line-clamp-2 max-w-2xl text-sm leading-relaxed">{{ bio }}</p>

        <!-- Now Playing Badge -->
        <div v-if="effectivePlaying && musicStatus" class="pt-0.5">
          <NowPlayingBadge
            :music-status="musicStatus"
            :show-listen-along="!isOwnProfile"
            @listen-along="$emit('listen-along', $event)"
          />
        </div>

        <!-- Stats & Meta row -->
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
          <button
            type="button"
            class="hero-stat-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-1.5 py-1 sm:min-h-0 sm:px-1 sm:py-0.5"
            @click="$emit('show-followers')"
          >
            <span class="hero-stat-value font-bold tabular-nums">{{
              formatNumber(followerCount)
            }}</span>
            <span class="hero-stat-label text-xs">دنبال‌کننده</span>
          </button>
          <span class="hero-dot" aria-hidden="true">•</span>
          <button
            type="button"
            class="hero-stat-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-1.5 py-1 sm:min-h-0 sm:px-1 sm:py-0.5"
            @click="$emit('show-following')"
          >
            <span class="hero-stat-value font-bold tabular-nums">{{
              formatNumber(followingCount)
            }}</span>
            <span class="hero-stat-label text-xs">دنبال‌شونده</span>
          </button>
          <template v-if="formatJoinDate">
            <span class="hero-dot" aria-hidden="true">•</span>
            <span class="hero-stat-label text-xs">عضو از {{ formatJoinDate }}</span>
          </template>
          <template v-if="location">
            <span class="hero-dot" aria-hidden="true">•</span>
            <span class="hero-stat-label inline-flex items-center gap-1 text-xs">
              <MapPin aria-hidden="true" class="h-3 w-3 shrink-0" />
              {{ location }}
            </span>
          </template>
          <template v-if="safeWebsiteUrl">
            <span class="hero-dot" aria-hidden="true">•</span>
            <a
              :href="safeWebsiteUrl"
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              class="hero-website-link inline-flex items-center gap-1 text-xs font-medium"
            >
              <Link2 aria-hidden="true" class="h-3 w-3 shrink-0" />
              {{ websiteLabel }}
            </a>
          </template>
        </div>

        <!-- Action buttons -->
        <div class="flex w-full flex-wrap items-center gap-2 pt-1 sm:w-auto sm:gap-2.5">
          <template v-if="isOwnProfile">
            <button
              type="button"
              class="hero-btn hero-btn--primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold sm:min-h-0 sm:w-auto"
              @click="$emit('edit-profile')"
            >
              <Sparkles aria-hidden="true" class="h-3.5 w-3.5" />
              سفارشی‌سازی پروفایل
            </button>
            <RouterLink
              :to="{ name: 'settings' }"
              class="hero-btn hero-btn--ghost inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium whitespace-nowrap sm:min-h-0 sm:flex-initial"
            >
              <Settings aria-hidden="true" class="h-3.5 w-3.5" />
              تنظیمات
            </RouterLink>
            <button
              type="button"
              class="hero-btn hero-btn--ghost inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium whitespace-nowrap sm:min-h-0 sm:flex-initial"
              @click="$emit('share')"
            >
              <Share2 aria-hidden="true" class="h-3.5 w-3.5" />
              اشتراک‌گذاری
            </button>
          </template>

          <template v-else>
            <button
              type="button"
              class="hero-btn inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full px-5 py-2.5 text-sm font-bold whitespace-nowrap sm:min-h-0 sm:flex-initial"
              :class="isFollowing ? 'hero-btn--following' : 'hero-btn--primary'"
              @click="$emit('toggle-follow')"
            >
              {{ isFollowing ? 'دنبال می‌کنی' : 'دنبال کردن' }}
            </button>
            <button
              v-if="effectivePlaying && musicStatus?.currentTrack"
              type="button"
              class="hero-btn hero-btn--ghost inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium whitespace-nowrap sm:min-h-0 sm:flex-initial"
              @click="$emit('listen-along', musicStatus.currentTrack.id)"
            >
              <Play aria-hidden="true" class="h-3.5 w-3.5" />
              هم‌گوشی
            </button>
            <button
              type="button"
              class="hero-btn hero-btn--ghost inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium whitespace-nowrap sm:min-h-0 sm:flex-initial"
              @click="$emit('share')"
            >
              <Share2 aria-hidden="true" class="h-3.5 w-3.5" />
              اشتراک‌گذاری
            </button>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { BadgeCheck, Link2, Lock, MapPin, Play, Settings, Share2, Sparkles } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'

import { toPersianDigits } from '@/utils/persian'

import NowPlayingBadge from './NowPlayingBadge.vue'
import { resolveProfileTheme } from './profileThemes'

const props = withDefaults(
  defineProps<{
    avatarUrl?: null | string
    bannerTheme?: null | string
    bio?: null | string
    displayName: string
    followerCount: number
    followingCount: number
    handle?: null | string
    isCreator?: boolean
    isFollowing: boolean
    isOwnProfile: boolean
    isProfilePublic?: boolean
    joinDate?: null | string
    location?: null | string
    musicStatus?: null | {
      current_track_id?: null | string
      currentTrack?: null | {
        artist: string
        coverUrl: string
        id: string
        title: string
      }
      playing: boolean
    }
    showNowPlaying?: boolean
    website?: null | string
  }>(),
  {
    avatarUrl: null,
    bannerTheme: 'emerald',
    bio: null,
    handle: null,
    isCreator: false,
    isProfilePublic: true,
    joinDate: null,
    location: null,
    musicStatus: null,
    showNowPlaying: true,
    website: null,
  },
)

defineEmits<{
  'edit-profile': []
  'listen-along': [trackId: string]
  share: []
  'show-followers': []
  'show-following': []
  'toggle-follow': []
}>()

const avatarFailed = ref(false)
watch(
  () => props.avatarUrl,
  () => {
    avatarFailed.value = false
  },
)

const activeTheme = computed(() => resolveProfileTheme(props.bannerTheme))

const heroStyle = computed(() => ({
  '--hero-accent': activeTheme.value.accent,
  '--hero-secondary': activeTheme.value.secondary,
}))

const auroraStyle = computed(() => ({
  background: activeTheme.value.aurora,
}))

const effectivePlaying = computed(() => Boolean(props.showNowPlaying && props.musicStatus?.playing))

const safeWebsiteUrl = computed(() => {
  const raw = props.website?.trim()
  if (!raw) return ''
  try {
    const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
    const parsed = new URL(candidate)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return ''
    return parsed.href
  } catch {
    return ''
  }
})

const websiteLabel = computed(() => {
  if (!safeWebsiteUrl.value) return ''
  try {
    const parsed = new URL(safeWebsiteUrl.value)
    return parsed.hostname.replace(/^www\./i, '')
  } catch {
    return ''
  }
})

const formatJoinDate = computed(() => {
  if (!props.joinDate) return ''
  const d = new Date(props.joinDate)
  if (Number.isNaN(d.getTime())) return ''
  try {
    return d.toLocaleDateString('fa-IR', { month: 'long', year: 'numeric' })
  } catch {
    return ''
  }
})

function formatNumber(n: number) {
  if (n >= 1_000_000) return `${toPersianDigits((n / 1_000_000).toFixed(1))} میلیون`
  if (n >= 1_000) return `${toPersianDigits((n / 1_000).toFixed(1))} هزار`
  return toPersianDigits(n)
}
</script>

<style scoped>
.user-hero {
  background: color-mix(in srgb, var(--surface-1, var(--c-surface, #0e0f14)) 82%, transparent);
  backdrop-filter: blur(18px);
  border: 1px solid color-mix(in srgb, var(--hero-accent, #10b981) 16%, var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06))));
  box-shadow: var(--shadow-card, 0 24px 64px rgb(0 0 0 / 28%));
  transition: border-color 280ms ease;
}

.user-hero-aurora {
  transition: background 320ms ease;
}

.user-hero-avatar {
  background: var(--surface-2, var(--c-surface-container, #14151c));
  border: 3px solid var(--border-default, rgba(255, 255, 255, 0.1));
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.4);
}

.user-hero-avatar--playing {
  border-color: color-mix(in srgb, var(--hero-accent, var(--accent, var(--c-primary, #10b981))) 70%, transparent);
}

.user-hero-avatar-fallback {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--hero-accent, var(--accent, var(--c-primary, #10b981))) 34%, transparent),
    color-mix(in srgb, var(--surface-3, #1a1c24) 90%, transparent)
  );
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.creator-badge {
  background: var(--hero-accent, var(--accent, var(--c-primary, #10b981)));
  color: var(--accent-text, #050608);
  border: 2px solid var(--surface-1, #0e0f14);
}

.hero-eyebrow {
  color: var(--hero-accent, var(--accent, var(--c-primary, #10b981)));
}

.hero-privacy-badge {
  background: color-mix(in srgb, var(--warning, #f59e0b) 14%, transparent);
  border: 1px solid color-mix(in srgb, var(--warning, #f59e0b) 28%, transparent);
  color: var(--warning-hover, #fbbf24);
}

.hero-name {
  font-size: clamp(1.75rem, 4.2vw, 3rem);
  line-height: 1.2;
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.95)));
}

.hero-handle {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.45)));
  text-align: start;
}

.hero-bio {
  color: var(--text-secondary, rgba(255, 255, 255, 0.65));
}

.hero-stat-btn {
  transition: background-color 150ms ease;
}

.hero-stat-btn:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.05));
}

.hero-stat-btn:focus-visible,
.hero-website-link:focus-visible {
  outline: 2px solid var(--hero-accent, var(--accent, var(--c-primary, #10b981)));
  outline-offset: 2px;
}

.hero-stat-value {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.hero-stat-label {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.48)));
}

.hero-website-link {
  color: var(--hero-accent, var(--accent, var(--c-primary, #10b981)));
  transition: opacity 150ms ease;
}

.hero-website-link:hover {
  opacity: 0.85;
  text-decoration: underline;
}

.hero-dot {
  color: var(--text-muted, rgba(255, 255, 255, 0.24));
}

.hero-btn {
  transition:
    background-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 120ms cubic-bezier(0.22, 1, 0.36, 1),
    filter 160ms ease;
}

.hero-btn:active {
  transform: scale(0.97);
}

.hero-btn:focus-visible {
  outline: 2px solid var(--hero-accent, var(--accent, var(--c-primary, #10b981)));
  outline-offset: 2px;
}

.hero-btn--primary {
  background: var(--hero-accent, var(--accent, var(--c-primary, #10b981)));
  color: var(--accent-text, #050608);
  border: 1px solid transparent;
}

.hero-btn--primary:hover {
  filter: brightness(1.08);
}

.hero-btn--ghost {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 78%, transparent);
  border: 1px solid var(--border-default, var(--c-border, rgba(255, 255, 255, 0.1)));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.9)));
}

.hero-btn--ghost:hover {
  background: color-mix(in srgb, var(--surface-3, #1a1c24) 90%, transparent);
  border-color: var(--border-strong, rgba(255, 255, 255, 0.18));
}

.hero-btn--following {
  background: transparent;
  border: 1px solid var(--border-strong, rgba(255, 255, 255, 0.16));
  color: var(--text-secondary, rgba(255, 255, 255, 0.72));
}

.hero-btn--following:hover {
  border-color: color-mix(in srgb, var(--danger, #ef4444) 45%, transparent);
  color: var(--danger, #ef4444);
  background: var(--danger-subtle, rgba(239, 68, 68, 0.08));
}

.pulse-ring {
  border: 2px solid color-mix(in srgb, var(--hero-accent, var(--accent, var(--c-primary, #10b981))) 55%, transparent);
  animation: hero-pulse-ring 2.2s ease-in-out infinite;
}

@keyframes hero-pulse-ring {
  0%,
  100% {
    opacity: 0.95;
  }
  50% {
    opacity: 0.3;
  }
}

.noise-overlay {
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
  background-size: 256px 256px;
}

@media (prefers-reduced-motion: reduce) {
  .pulse-ring {
    animation: none;
  }
  .user-hero,
  .user-hero-aurora,
  .hero-btn,
  .hero-stat-btn,
  .hero-website-link {
    transition: none;
  }
  .hero-btn:active {
    transform: none;
  }
}
</style>
