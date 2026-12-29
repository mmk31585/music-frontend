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
      <CoverImage
        :src="coverSrc"
        :track-id="trackId"
        :alt="altText"
        :label="displayTitle || artistName"
        :lazy="!eager"
        :fetchpriority="fetchpriority"
        container-class="h-full w-full"
        img-class="h-full w-full object-cover transition-[transform,opacity] duration-500 group-hover:scale-110"
        variant="track"
        fallback-size="lg"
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
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import ContextMenu from '@/components/common/ContextMenu.vue'
import CoverImage from '@/components/common/CoverImage.vue'
import { type TrackContextItem, useTrackContextMenu } from '@/composables/useTrackContextMenu'
import { resolveCoverField } from '@/utils/coverFallback'

interface TrackCardItem extends TrackContextItem {
  [key: string]: unknown
  artist_name?: null | string
  artistName?: null | string
  cover_large?: null | string
  cover_medium?: null | string
  cover_small?: null | string
  cover_url?: null | string
  coverUrl?: null | string
  image_url?: null | string
  imageUrl?: null | string
  thumbnail?: null | string
  title?: null | string
  track_cover_url?: null | string
  track_id?: null | number | string
  track_title?: null | string
}

const props = withDefaults(
  defineProps<{
    badge?: string
    delay?: number
    eager?: boolean
    fetchpriority?: 'auto' | 'high' | 'low'
    isAudioPlaying?: boolean
    isPlaying?: boolean
    item: TrackCardItem
    radius?: number
    reason?: string
  }>(),
  {
    badge: undefined,
    delay: 0,
    eager: false,
    fetchpriority: undefined,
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

const displayTitle = computed(() => {
  return props.item.title || props.item.track_title || t('common.no_title')
})

const artistName = computed(() => {
  return props.item.artist_name || props.item.artistName || ''
})

const coverSrc = computed(() => resolveCoverField(props.item))
const trackId = computed(() => props.item?.id ?? props.item?.track_id ?? null)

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
  .equalizer-bar-small {
    animation: none !important;
  }
}
</style>
