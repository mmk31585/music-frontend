<template>
  <button
    type="button"
    class="group focus-visible:ring-spotify relative flex h-16 w-full cursor-pointer items-center gap-3 overflow-hidden rounded-xl border border-white/6 bg-white/4 p-2 text-right transition-transform duration-200 hover:bg-white/8 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden"
    :class="{ 'border-l-[3px] border-l-[var(--accent)]': isPlaying }"
    :style="{ transitionDelay: `${delay}ms` }"
    @click="$emit('play', item)"
  >
    <div class="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white/10">
      <CoverImage
        :src="coverSrc"
        :track-id="trackId"
        :alt="item.title || item.track_title || ''"
        :label="item.title || item.track_title || item.artist_name || item.artistName || ''"
        container-class="h-full w-full"
        img-class="h-full w-full object-cover"
        variant="track"
        fallback-size="sm"
      />
    </div>
    <div class="min-w-0 flex-1">
      <p class="truncate text-sm font-semibold" :class="isPlaying ? 'text-accent' : 'text-primary'">
        {{ item.title || item.track_title || 'بدون عنوان' }}
      </p>
      <p class="text-secondary truncate text-xs">
        {{ item.artist_name || item.artistName || '' }}
      </p>
    </div>
    <div
      class="bg-accent text-accent-text flex h-8 w-8 shrink-0 items-center justify-center rounded-full opacity-0 transition-transform duration-200 group-focus-within:opacity-100 group-hover:opacity-100"
    >
      <Play aria-hidden="true" class="text-sm" />
    </div>
  </button>
</template>

<script setup lang="ts">
import { Play } from 'lucide-vue-next'
import { computed } from 'vue'

import CoverImage from '@/components/common/CoverImage.vue'
import { resolveCoverField } from '@/utils/coverFallback'

interface QuickPlayItem {
  [key: string]: unknown
  artist_name?: null | string
  artistName?: null | string
  cover_large?: null | string
  cover_medium?: null | string
  cover_small?: null | string
  cover_url?: null | string
  coverUrl?: null | string
  id?: null | number | string
  image_url?: null | string
  imageUrl?: null | string
  thumbnail?: null | string
  title?: null | string
  track_cover_url?: null | string
  track_id?: null | number | string
  track_title?: null | string
}

const props = defineProps<{
  delay?: number
  isPlaying?: boolean
  item: QuickPlayItem
}>()

defineEmits<{
  play: [item: QuickPlayItem]
}>()

const coverSrc = computed(() => resolveCoverField(props.item))
const trackId = computed(() => props.item?.id ?? props.item?.track_id ?? null)
</script>
