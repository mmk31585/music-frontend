<template>
  <button
    type="button"
    class="group w-44 shrink-0 space-y-2 text-left"
    :style="{ transitionDelay: `${delay}ms` }"
    @click="$emit('play', item)"
    @contextmenu.prevent="openMenu"
  >
    <div
      class="bg-surface-overlay ring-border-default transition: 150ms ease, box-shadow 150ms ease hover:ring-accent/40 relative aspect-square transform overflow-hidden rounded-xl ring-1 hover:-translate-y-0.5 hover:shadow-lg"
      :style="{ borderRadius: radius + 'px' }"
    >
      <img
        v-if="coverSrc"
        :src="coverSrc"
        :alt="altText"
        class="h-full w-full object-cover transition duration-500 group-hover:scale-110"
        loading="lazy"
        @error="onImgError"
      />
      <div v-else class="flex h-full items-center justify-center">
        <Music aria-hidden="true" class="text-muted text-2xl" />
      </div>
      <div
        class="bg-bg-overlay/40 absolute inset-0 flex items-center justify-center opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100"
      >
        <div
          class="bg-accent flex h-10 w-10 items-center justify-center rounded-full text-black shadow-xl transition-transform group-hover:scale-110"
        >
          <Play aria-hidden="true" class="text-sm" />
        </div>
      </div>
      <div
        v-if="isPlaying"
        class="bg-bg-overlay/60 absolute right-2 bottom-2 flex h-5 items-end gap-0.5 rounded-full px-1.5 py-1"
      >
        <span class="equalizer-bar-small bg-accent h-2 w-0.5 rounded-full" />
        <span class="equalizer-bar-small animation-delay-150 bg-accent h-3 w-0.5 rounded-full" />
        <span class="equalizer-bar-small animation-delay-300 bg-accent h-2.5 w-0.5 rounded-full" />
      </div>
      <div
        v-if="badge"
        class="bg-accent/90 absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-bold text-black"
      >
        {{ badge }}
      </div>
      <div
        v-if="reason"
        class="surface-card text-primary absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-medium"
      >
        {{ reason }}
      </div>
    </div>
    <div class="space-y-0.5 px-0.5">
      <p class="text-primary truncate text-sm font-semibold">
        {{ item.title || item.track_title || 'بدون عنوان' }}
      </p>
      <p class="text-secondary truncate text-xs">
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
import { Music, Play } from 'lucide-vue-next'
import { computed, ref } from 'vue'

import ContextMenu from '@/components/common/ContextMenu.vue'
import { type TrackContextItem, useTrackContextMenu } from '@/composables/useTrackContextMenu'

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
    isPlaying?: boolean
    item: TrackCardItem
    radius?: number
    reason?: string
  }>(),
  {
    radius: 12,
  },
)

defineEmits<{
  play: [item: TrackCardItem]
}>()

const artistName = computed(() => {
  return props.item.artist_name || props.item.artistName || ''
})

const coverSrc = computed(() => {
  const item = props.item
  if (!item) return undefined

  // Prefer the cover URL returned by the API.
  const apiCover = (item.cover_url ?? item.coverUrl) as string | undefined
  if (apiCover) return apiCover

  // No cover URL from the API; do not fall back to the public media endpoint
  // (it 404s when no media_assets row exists for the track).
  return undefined
})

const onImgError = (e: Event) => {
  const target = e.target as HTMLImageElement
  target.src =
    'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22 viewBox=%220 0 200 200%22%3E%3Crect width=%22200%22 height=%22200%22 fill=%22%231a1a1a%22/%3E%3Ccircle cx=%22100%22 cy=%22100%22 r=%2260%22 fill=%22%232a2a2a%22/%3E%3Ctext x=%22100%22 y=%22105%22 text-anchor=%22middle%22 fill=%22%23666%22 font-size=%2214%22 font-family=%22sans-serif%22%3ENo Cover%3C/text%3E%3C/svg%3E'
  target.onerror = null
}

const altText = computed(() => {
  const title = props.item.title || props.item.track_title || ''
  const artist = artistName.value
  return artist ? `${title} - ${artist}` : title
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
