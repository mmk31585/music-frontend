<template>
  <article
    class="track-card group relative flex w-full min-w-0 flex-col rounded-2xl p-2.5 transition-[transform,opacity,background-color,border-color] duration-300"
    :class="{ 'is-playing': isPlaying, 'is-unavailable': unavailable }"
    :style="cardStyle"
    @contextmenu.prevent="openMenu"
  >
    <!-- Interactive cover trigger (1-tap play/pause) -->
    <button
      type="button"
      class="cover-trigger relative aspect-square w-full overflow-hidden rounded-xl text-start transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98]"
      :class="unavailable ? 'cursor-not-allowed' : 'cursor-pointer'"
      :disabled="unavailable"
      :aria-label="ariaLabel"
      @click="onPlayClick"
    >
      <!-- Subtle shimmer skeleton while external cover is loading -->
      <div
        v-if="showSkeleton"
        class="cover-skeleton absolute inset-0"
        aria-hidden="true"
      />

      <img
        v-if="coverSrc && !imageFailed"
        :src="coverSrc"
        :alt="altText"
        class="cover-img h-full w-full object-cover transition-[transform,opacity] duration-500"
        :class="imageLoaded ? 'opacity-100' : 'opacity-0'"
        loading="lazy"
        decoding="async"
        @load="onImgLoad"
        @error="onImgError"
      />
      <!-- Instant stylized Persian monogram / gradient fallback -->
      <ArtworkFallback
        v-else
        :label="displayTitle || displayArtist"
        variant="track"
        size="lg"
      />

      <!-- Subtle bottom gradient scrim on hover / playing -->
      <div
        v-if="!unavailable"
        class="cover-scrim pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100"
        :class="{ 'opacity-100': isPlaying }"
        aria-hidden="true"
      />

      <!-- Top start badge (Featured / New / Starter Pick) -->
      <span
        v-if="badge && !unavailable"
        class="card-badge absolute top-2 inset-s-2 z-10 rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-sm backdrop-blur-md"
      >
        {{ badge }}
      </span>

      <!-- Optional rank indicator (Popular shelf) -->
      <span
        v-if="rank && !badge && !unavailable"
        class="rank-badge absolute top-2 inset-s-2 z-10 flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold tabular-nums backdrop-blur-md"
      >
        {{ rank }}
      </span>

      <!-- Duration pill -->
      <span
        v-if="formattedDuration && !unavailable"
        class="duration-pill absolute inset-s-2 bottom-2 z-10 rounded-full px-2 py-0.5 text-[10px] font-medium tabular-nums backdrop-blur-md"
      >
        {{ formattedDuration }}
      </span>

      <!-- Floating Play / Pause pill -->
      <span
        v-if="!unavailable"
        class="play-fab absolute inset-e-2.5 bottom-2.5 z-10 flex h-10 w-10 items-center justify-center rounded-full shadow-xl transition-[transform,opacity,background-color,border-color] duration-300"
        :class="
          isPlaying
            ? 'translate-y-0 scale-100 opacity-100'
            : 'translate-y-2 scale-90 opacity-0 group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:scale-100 group-focus-within:opacity-100'
        "
        aria-hidden="true"
      >
        <Pause v-if="isPlaying && isAudioPlaying" class="h-4 w-4 fill-current" />
        <Play v-else class="h-4 w-4 translate-x-[1px] fill-current" />
      </span>

      <!-- Playing equalizer overlay on mobile/corner when active -->
      <div
        v-if="isPlaying"
        class="eq-badge absolute top-2 inset-e-2 z-10 flex h-5 items-end gap-0.5 rounded-full px-1.5 py-1 backdrop-blur-md"
        aria-hidden="true"
      >
        <span class="animate-eq eq-bar-el h-1.5 w-0.5 rounded-full" style="animation-delay: 0ms" />
        <span class="animate-eq eq-bar-el h-3 w-0.5 rounded-full" style="animation-delay: 140ms" />
        <span class="animate-eq eq-bar-el h-2 w-0.5 rounded-full" style="animation-delay: 280ms" />
      </div>

      <!-- Unavailable overlay -->
      <div
        v-if="unavailable"
        class="absolute inset-0 z-10 flex items-center justify-center bg-black/65 p-2 text-center backdrop-blur-[2px]"
      >
        <span class="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/85">
          {{ $t('home.unavailable_track') }}
        </span>
      </div>
    </button>

    <!-- Track metadata (right-click opens context menu) -->
    <div class="mt-2.5 flex min-w-0 items-start gap-1.5 px-0.5">
      <div class="flex min-w-0 flex-1 flex-col gap-0.5">
        <RouterLink
          v-if="!unavailable && item.id"
          :to="{ name: 'track.detail', params: { id: String(item.id) } }"
          class="track-title truncate text-start text-sm leading-snug font-semibold transition-colors hover:underline"
          :class="{ 'is-active-title': isPlaying }"
          dir="auto"
          :title="displayTitle"
        >
          {{ displayTitle }}
        </RouterLink>
        <span
          v-else
          class="track-title truncate text-start text-sm leading-snug font-semibold opacity-60"
          dir="auto"
          :title="displayTitle"
        >
          {{ displayTitle }}
        </span>

        <div class="flex min-w-0 items-center gap-1.5">
          <span
            v-if="item.explicit"
            class="explicit-chip inline-flex h-4 shrink-0 items-center justify-center rounded px-1 text-[9px] font-bold uppercase"
            aria-label="Explicit"
          >
            E
          </span>
          <RouterLink
            v-if="item.artist_id"
            :to="{ name: 'artist.detail', params: { id: String(item.artist_id) } }"
            class="track-artist min-w-0 flex-1 truncate text-xs transition-colors hover:underline"
            dir="auto"
            :title="displayArtist"
          >
            {{ displayArtist }}
          </RouterLink>
          <p
            v-else
            class="track-artist min-w-0 flex-1 truncate text-xs"
            dir="auto"
            :title="displayArtist"
          >
            {{ displayArtist }}
          </p>
        </div>

        <!-- Minimal localized recommendation reason pill -->
        <div v-if="reason" class="mt-1 flex min-w-0">
          <span
            class="reason-pill inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
            :title="reason"
          >
            <span class="reason-dot h-1.5 w-1.5 shrink-0 rounded-full" aria-hidden="true" />
            <span class="truncate">{{ reason }}</span>
          </span>
        </div>
      </div>
    </div>

    <ContextMenu
      v-model:visible="menuVisible"
      :sections="sections"
      :header="header"
      :accent-color="accentColor"
      :position="menuPosition"
    />
  </article>
</template>

<script setup lang="ts">
import { Pause, Play } from 'lucide-vue-next'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import ArtworkFallback from '@/components/common/ArtworkFallback.vue'
import ContextMenu from '@/components/common/ContextMenu.vue'
import { formatDuration } from '@/composables/home/useHome'
import { type TrackContextItem, useTrackContextMenu } from '@/composables/useTrackContextMenu'
import { COVER_LOAD_TIMEOUT_MS } from '@/utils/coverFallback'
import { normalizeMediaUrl } from '@/utils/helpers'

interface CardTrackItem extends TrackContextItem {
  [key: string]: unknown
  album_title?: null | string
  artist_id?: null | number | string
  artist_name?: null | string
  cover_large?: null | string
  cover_medium?: null | string
  cover_small?: null | string
  cover_url?: null | string
  coverUrl?: null | string
  duration_ms?: null | number
  duration_seconds?: null | number
  explicit?: boolean
  id: number | string
  title?: null | string
  track_title?: null | string
}

const props = withDefaults(
  defineProps<{
    badge?: string
    delay?: number
    isAudioPlaying?: boolean
    isPlaying?: boolean
    item: CardTrackItem
    rank?: number
    reason?: string
    unavailable?: boolean
  }>(),
  {
    badge: undefined,
    delay: 0,
    isAudioPlaying: true,
    isPlaying: false,
    rank: undefined,
    reason: undefined,
    unavailable: false,
  },
)

const emit = defineEmits<{
  open: [item: CardTrackItem]
  play: [item: CardTrackItem]
}>()

const { t } = useI18n()
const imageFailed = ref(false)
const imageLoaded = ref(false)
let coverTimeoutId: null | ReturnType<typeof setTimeout> = null

const coverSrc = computed(() => {
  const item = props.item
  if (!item) return undefined
  const src =
    item.cover_url ?? item.coverUrl ?? item.cover_medium ?? item.cover_large ?? item.cover_small
  return typeof src === 'string' && src.trim().length > 0
    ? (normalizeMediaUrl(src) ?? undefined)
    : undefined
})

const showSkeleton = computed(() => Boolean(coverSrc.value && !imageFailed.value && !imageLoaded.value))

function clearCoverTimeout() {
  if (coverTimeoutId !== null) {
    clearTimeout(coverTimeoutId)
    coverTimeoutId = null
  }
}

watch(
  coverSrc,
  (next) => {
    clearCoverTimeout()
    imageFailed.value = false
    imageLoaded.value = false
    if (next) {
      coverTimeoutId = setTimeout(() => {
        if (!imageLoaded.value) {
          imageFailed.value = true
        }
      }, COVER_LOAD_TIMEOUT_MS)
    }
  },
  { immediate: true },
)

onBeforeUnmount(clearCoverTimeout)

const displayTitle = computed(() => {
  return String(props.item.title || props.item.track_title || t('common.no_title'))
})

const displayArtist = computed(() => {
  return String(props.item.artist_name || props.item.album_title || t('common.unknown_artist'))
})

const formattedDuration = computed(() => {
  if (props.item.duration_seconds && props.item.duration_seconds > 0) {
    return formatDuration(props.item.duration_seconds)
  }
  if (props.item.duration_ms && props.item.duration_ms > 0) {
    return formatDuration(props.item.duration_ms / 1000)
  }
  return ''
})

const altText = computed(() => {
  return props.item.artist_name ? `${displayTitle.value} - ${displayArtist.value}` : displayTitle.value
})

const ariaLabel = computed(() => {
  if (props.unavailable) return t('home.unavailable_track')
  return props.isPlaying && props.isAudioPlaying
    ? t('home.pause_track', { title: displayTitle.value })
    : t('home.play_track', { title: displayTitle.value })
})

const cardStyle = computed(() => {
  const cappedDelay = Math.min(Math.max(props.delay, 0), 480)
  return {
    animationDelay: `${cappedDelay}ms`,
  }
})

function onImgLoad() {
  clearCoverTimeout()
  imageLoaded.value = true
}

function onImgError() {
  clearCoverTimeout()
  imageFailed.value = true
}

function onPlayClick() {
  if (props.unavailable) return
  emit('play', props.item)
}

// ── Context Menu ──────────────────────────────────────────────
const trackContextItem = computed(() => props.item)
const { accentColor, header, sections } = useTrackContextMenu(trackContextItem)
const menuVisible = ref(false)
const menuPosition = ref({ x: 0, y: 0 })

function openMenu(e: MouseEvent) {
  if (props.unavailable) return
  menuPosition.value = { x: e.clientX, y: e.clientY }
  menuVisible.value = true
}
</script>

<style scoped>
.track-card {
  background: transparent;
  border: 1px solid transparent;
  animation: card-enter 420ms cubic-bezier(0.16, 1, 0.3, 1) backwards;
}

.track-card:hover:not(.is-unavailable) {
  background: color-mix(in srgb, var(--c-surface-container, var(--surface-2, #14151c)) 72%, transparent);
  border-color: transparent;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.24);
  transform: translateY(-2px);
}

.track-card.is-playing {
  border-color: transparent;
  background: color-mix(
    in srgb,
    var(--c-primary, var(--accent, #10b981)) 10%,
    var(--c-surface, var(--surface-1, #0e0f14))
  );
}

.cover-trigger {
  background: var(--c-surface-container, var(--surface-2, #14151c));
}

.cover-trigger:focus-visible {
  outline-color: var(--c-primary, var(--accent, #10b981));
}

.track-card:hover:not(.is-unavailable) .cover-img {
  transform: scale(1.06);
}

.cover-skeleton {
  background: linear-gradient(
    90deg,
    var(--c-surface-container, var(--surface-2, #14151c)) 0%,
    var(--surface-3, #1e202b) 50%,
    var(--c-surface-container, var(--surface-2, #14151c)) 100%
  );
  background-size: 200% 100%;
  animation: cover-shimmer 1.4s ease-in-out infinite;
}

.reason-pill {
  background: color-mix(in srgb, var(--c-primary, var(--accent, #2dd4bf)) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--c-primary, var(--accent, #2dd4bf)) 22%, transparent);
  color: color-mix(in srgb, var(--c-primary, var(--accent, #2dd4bf)) 88%, #fff);
  line-height: 1.3;
}

.reason-dot {
  background: var(--c-primary, var(--accent, #2dd4bf));
}

@keyframes cover-shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

.cover-scrim {
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.04) 35%, rgba(0, 0, 0, 0.64) 100%);
}

.card-badge {
  background: color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 92%, #000 0%);
  color: var(--accent-text, #050608);
}

.rank-badge {
  background: rgba(8, 9, 12, 0.72);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.16);
}

.duration-pill {
  background: rgba(8, 9, 12, 0.72);
  color: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.play-fab {
  background: var(--c-primary, var(--accent, #10b981));
  color: var(--accent-text, #050608);
  transition-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1);
}

.play-fab:hover {
  background: var(--accent-hover, var(--c-primary, #34d399));
}

.eq-badge {
  background: rgba(8, 9, 12, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.eq-bar-el {
  background: var(--c-primary, var(--accent, #10b981));
}

.track-title {
  color: var(--c-on-surface, var(--text-primary, rgba(255, 255, 255, 0.94)));
}

.track-title:hover:not(:disabled),
.track-title.is-active-title {
  color: var(--c-primary, var(--accent, #10b981));
}

.track-artist {
  color: var(--c-text-muted, var(--text-secondary, rgba(255, 255, 255, 0.6)));
}

.track-artist:hover {
  color: var(--c-on-surface, var(--text-primary, rgba(255, 255, 255, 0.92)));
}

.card-menu-btn {
  color: var(--c-text-muted, var(--text-secondary, rgba(255, 255, 255, 0.6)));
}

.card-menu-btn:hover {
  background: color-mix(in srgb, var(--c-on-surface, #fff) 10%, transparent);
  color: var(--c-on-surface, var(--text-primary, #fff));
}

.card-menu-btn:focus-visible {
  outline-color: var(--c-primary, var(--accent, #10b981));
}

.explicit-chip {
  background: color-mix(in srgb, var(--c-on-surface, #fff) 12%, transparent);
  color: var(--c-text-muted, var(--text-secondary, rgba(255, 255, 255, 0.75)));
}

.animate-eq {
  animation: eqBeat 600ms ease-in-out infinite alternate;
  transform-origin: bottom;
}

@keyframes card-enter {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes eqBeat {
  from {
    transform: scaleY(0.35);
    opacity: 0.55;
  }
  to {
    transform: scaleY(1);
    opacity: 1;
  }
}

@media (hover: none) {
  .play-fab {
    opacity: 0.94;
    transform: translateY(0) scale(0.92);
  }
}

@media (prefers-reduced-motion: reduce) {
  .track-card,
  .animate-eq,
  .cover-skeleton {
    animation: none !important;
  }
  .track-card,
  .cover-img,
  .cover-scrim,
  .play-fab,
  .track-title {
    transition: none !important;
  }
  .track-card:hover:not(.is-unavailable),
  .track-card:hover:not(.is-unavailable) .cover-img {
    transform: none !important;
  }
}
</style>
