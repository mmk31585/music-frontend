<template>
  <button
    type="button"
    class="group w-full min-w-0 shrink-0 cursor-pointer space-y-2 text-start sm:w-44"
    :style="{ transitionDelay: `${delay}ms` }"
    @click="$emit('play', item)"
    @contextmenu.prevent="openMenu"
  >
    <div
      class="bg-surface-overlay ring-border-default hover:ring-accent/40 relative aspect-square transform overflow-hidden rounded-xl ring-1 transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-lg"
      :style="{ borderRadius: radius + 'px' }"
    >
      <div
        v-if="showSkeleton"
        class="home-card-skeleton absolute inset-0"
        aria-hidden="true"
      />
      <img
        v-if="coverSrc && !imageFailed"
        :src="coverSrc"
        :alt="altText"
        class="h-full w-full object-cover transition-[transform,opacity] duration-500 group-hover:scale-110"
        :class="imageLoaded ? 'opacity-100' : 'opacity-0'"
        loading="lazy"
        @load="onImgLoad"
        @error="onImgError"
      />
      <ArtworkFallback
        v-else
        :label="displayTitle || artistName"
        variant="track"
        size="lg"
      />
      <div
        class="bg-bg-overlay/40 absolute inset-0 flex items-center justify-center opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100"
      >
        <div
          class="bg-accent text-accent-text flex h-10 w-10 items-center justify-center rounded-full shadow-xl transition-transform group-hover:scale-110"
        >
          <Pause v-if="isPlaying && isAudioPlaying" aria-hidden="true" class="h-4 w-4 fill-current" />
          <Play v-else aria-hidden="true" class="h-4 w-4 translate-x-[1px] fill-current" />
        </div>
      </div>
      <div
        v-if="isPlaying"
        class="bg-bg-overlay/60 absolute inset-e-2 bottom-2 flex h-5 items-end gap-0.5 rounded-full px-1.5 py-1"
      >
        <span class="equalizer-bar-small bg-accent h-2 w-0.5 rounded-full" />
        <span class="equalizer-bar-small animation-delay-150 bg-accent h-3 w-0.5 rounded-full" />
        <span class="equalizer-bar-small animation-delay-300 bg-accent h-2.5 w-0.5 rounded-full" />
      </div>
      <div
        v-if="badge"
        class="bg-accent/90 text-accent-text absolute top-2 inset-s-2 rounded-full px-2 py-0.5 text-[10px] font-bold"
      >
        {{ badge }}
      </div>
      <div
        v-else-if="reason"
        class="reason-pill-overlay absolute top-2 inset-s-2 max-w-[calc(100%-1rem)] truncate rounded-full px-2 py-0.5 text-[10px] font-medium backdrop-blur-md"
      >
        {{ reason }}
      </div>
    </div>
    <div class="space-y-0.5 px-0.5 text-start">
      <p class="text-primary truncate text-sm font-semibold" dir="auto">
        {{ displayTitle }}
      </p>
      <p class="text-secondary truncate text-xs" dir="auto">
        {{ artistName }}
      </p>
    </div>
  </button>

  <ContextMenu
    v-model:visible="menuVisible"
    :sections="sections"
    :header="header"
    :accent-color="accentColor"
    :position="menuPosition"
  />
</template>

<script setup lang="ts">
import { Pause, Play } from 'lucide-vue-next'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import ArtworkFallback from '@/components/common/ArtworkFallback.vue'
import ContextMenu from '@/components/common/ContextMenu.vue'
import { type TrackContextItem, useTrackContextMenu } from '@/composables/useTrackContextMenu'
import { COVER_LOAD_TIMEOUT_MS } from '@/utils/coverFallback'
import { normalizeMediaUrl } from '@/utils/helpers'

interface TrackCardItem extends TrackContextItem {
  [key: string]: unknown
  artist_name?: null | string
  artistName?: null | string
  cover_url?: null | string
  coverUrl?: null | string
  title?: null | string
  track_cover_url?: null | string
  track_title?: null | string
}

const props = withDefaults(
  defineProps<{
    badge?: string
    delay?: number
    isAudioPlaying?: boolean
    isPlaying?: boolean
    item: TrackCardItem
    radius?: number
    reason?: string
  }>(),
  {
    badge: undefined,
    delay: 0,
    isAudioPlaying: true,
    isPlaying: false,
    radius: 12,
    reason: undefined,
  },
)

defineEmits<{
  play: [item: TrackCardItem]
}>()

const { t } = useI18n()
const imageFailed = ref(false)
const imageLoaded = ref(false)
let coverTimeoutId: null | ReturnType<typeof setTimeout> = null

const displayTitle = computed(() => {
  return props.item.title || props.item.track_title || t('common.no_title')
})

const artistName = computed(() => {
  return props.item.artist_name || props.item.artistName || ''
})

const coverSrc = computed(() => {
  const item = props.item
  if (!item) return undefined

  const apiCover = (item.cover_url ?? item.coverUrl ?? item.track_cover_url) as string | undefined
  if (!apiCover) return undefined
  return normalizeMediaUrl(apiCover) ?? undefined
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

function onImgLoad() {
  clearCoverTimeout()
  imageLoaded.value = true
}

function onImgError() {
  clearCoverTimeout()
  imageFailed.value = true
}

const altText = computed(() => {
  const artist = artistName.value
  return artist ? `${displayTitle.value} - ${artist}` : displayTitle.value
})

// ── Context menu ──────────────────────────────────────────────────
const trackRef = computed(() => props.item)
const { accentColor, header, sections } = useTrackContextMenu(trackRef)

const menuVisible = ref(false)
const menuPosition = ref<{ x: number; y: number }>({ x: 0, y: 0 })

function openMenu(e: MouseEvent) {
  menuPosition.value = { x: e.clientX, y: e.clientY }
  menuVisible.value = true
}
</script>

<style scoped>
.home-card-skeleton {
  background: linear-gradient(
    90deg,
    var(--c-surface-container, var(--surface-2, #14151c)) 0%,
    var(--surface-3, #1e202b) 50%,
    var(--c-surface-container, var(--surface-2, #14151c)) 100%
  );
  background-size: 200% 100%;
  animation: home-card-shimmer 1.4s ease-in-out infinite;
}

.reason-pill-overlay {
  background: rgba(13, 15, 20, 0.78);
  border: 1px solid color-mix(in srgb, var(--c-primary, var(--accent, #2dd4bf)) 32%, transparent);
  color: var(--c-primary, var(--accent, #2dd4bf));
}

.equalizer-bar-small {
  animation: eqBeat 600ms ease-in-out infinite alternate;
  transform-origin: bottom;
}
.animation-delay-150 {
  animation-delay: 150ms;
}
.animation-delay-300 {
  animation-delay: 300ms;
}

@keyframes home-card-shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

@keyframes eqBeat {
  from {
    transform: scaleY(0.4);
    opacity: 0.5;
  }
  to {
    transform: scaleY(1);
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .equalizer-bar-small,
  .home-card-skeleton {
    animation: none !important;
  }
}
</style>
