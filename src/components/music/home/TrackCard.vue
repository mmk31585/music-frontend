<template>
  <article
    class="group relative flex flex-col shrink-0 w-44 space-y-2.5"
    :style="{ transitionDelay: `${delay}ms` }"
  >
    <!-- Cover container -->
    <div
      class="relative aspect-square overflow-hidden rounded-xl ring-1 ring-transparent transition-all duration-200 hover:ring-accent/40 hover:-translate-y-1 hover:shadow-lg"
    >
      <CoverImage
        :src="coverSrc"
        :alt="altText"
        :width="null"
        :height="null"
        class="h-full w-full object-cover"
        lazy
        @error="onImgError"
      />

      <!-- Play overlay -->
      <div
        v-if="!unavailable"
        class="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100"
      >
        <button
          type="button"
          class="w-10 h-10 rounded-full bg-accent text-black flex items-center justify-center transform group-hover:scale-110 transition-transform"
          @click.stop="onPlayClick"
          :aria-label="$t('player.play')"
        >
          <Play class="w-5 h-5 text-black" />
        </button>
      </div>

      <!-- Unavailable badge -->
      <div v-if="unavailable" class="absolute inset-0 bg-black/60 flex items-center justify-center">
        <span class="text-xs text-white/70 bg-red-500/60 px-2 py-1 rounded">
          {{ $t('home.unavailable_track') }}
        </span>
      </div>

      <!-- Playing indicator -->
      <div v-if="isPlaying" class="absolute right-2 bottom-2 flex h-5 items-end gap-0.5 rounded-full px-1.5 py-1 bg-black/60">
        <span class="bg-accent h-1.5 w-0.5 rounded-full animate-eq" style="animation-delay: 0ms" />
        <span class="bg-accent h-2.5 w-0.5 rounded-full animate-eq" style="animation-delay: 150ms" />
        <span class="bg-accent h-2 w-0.5 rounded-full animate-eq" style="animation-delay: 300ms" />
      </div>

      <!-- Badge -->
      <div v-if="badge" class="absolute top-2 start-2 z-10 bg-accent/90 rounded-full px-2 py-0.5 text-[10px] font-bold text-black">
        {{ badge }}
      </div>
    </div>

    <!-- Track info -->
    <div class="space-y-1">
      <h3 class="text-primary font-semibold text-sm leading-tight truncate dir-auto" :title="item.title || ''">
        {{ item.title || item.track_title || $t('common.no_title') }}
      </h3>
      <p class="text-secondary text-xs truncate dir-auto" :title="item.artist_name || ''">
        {{ item.artist_name || '' }}
      </p>
    </div>
  </article>
</template>

<script setup lang="ts">
import { Play } from 'lucide-vue-next'
import { computed } from 'vue'

import CoverImage from '@/components/common/CoverImage.vue'

interface Props {
  badge?: string
  delay?: number
  isPlaying?: boolean
  item: {
    [key: string]: unknown
    artist_name?: null | string
    cover_url?: null | string
    coverUrl?: null | string
    duration_seconds?: null | number
    id: number | string
    title?: null | string
    track_title?: null | string
  }
  unavailable?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  delay: 0,
  isPlaying: false,
  unavailable: false,
})

const emit = defineEmits<{
  open: [item: Props['item']]
  play: [item: Props['item']]
}>()

const coverSrc = computed(() => {
  const item = props.item
  if (!item) return undefined
  return (item.cover_url ?? item.coverUrl) as string | undefined
})

const altText = computed(() => {
  const title = props.item.title || props.item.track_title || ''
  const artist = props.item.artist_name || ''
  return artist ? `${title} - ${artist}` : title
})

function onImgError(event: Event) {
  const target = event.target as HTMLImageElement
  target.src =
    'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22 viewBox=%220 0 200 200%22%3E%3Crect width=%22200%22 height=%22200%22 fill=%22%231a1a1a%22/%3E%3Ccircle cx=%22100%22 cy=%22100%22 r=%2260%22 fill=%22%232a2a2a%22/%3E%3Ctext x=%22100%22 y=%22105%22 text-anchor=%22middle%22 fill=%22%23666%22 font-size=%2214%22 font-family=%22sans-serif%22%3ENo Cover%3C/text%3E%3C/svg%3E'
  target.onerror = null
}

function onPlayClick() {
  if (props.unavailable) return
  emit('play', props.item)
}
</script>

<style scoped>
.animate-eq {
  animation: eqBeat 600ms ease-in-out infinite alternate;
  transform-origin: bottom;
}
.animate-eq:nth-child(2) { animation-delay: 150ms; }
.animate-eq:nth-child(3) { animation-delay: 300ms; }

@keyframes eqBeat {
  from { transform: scaleY(0.4); opacity: 0.5; }
  to { transform: scaleY(1); opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .animate-eq { animation: none !important; }
}
</style>
