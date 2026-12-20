<template>
  <div v-if="items.length > 0" class="rounded-2xl border border-border-subtle bg-surface-2/50 p-3">
    <h3 class="text-secondary flex items-center gap-2 px-1 pb-2.5 text-xs font-bold">
      <Star :size="13" aria-hidden="true" class="text-accent" />
      پیشنهادهای بعدی
    </h3>

    <div class="space-y-0.5">
      <div
        v-for="track in items"
        :key="track.id"
        class="group/track hover:bg-surface-3/70 flex w-full items-center gap-3 rounded-xl px-2.5 py-2 transition-colors duration-150 motion-reduce:transition-none"
        @contextmenu.prevent="openContextMenu($event, track)"
      >
        <div class="bg-surface-4 relative h-9 w-9 shrink-0 overflow-hidden rounded-lg">
          <img
            v-if="track.coverUrl"
            :src="track.coverUrl"
            :alt="track.title"
            loading="lazy"
            class="h-full w-full object-cover"
            @error="onImgError"
          />
          <div v-else class="flex h-full items-center justify-center">
            <Music :size="14" aria-hidden="true" class="text-tertiary" />
          </div>
        </div>
        <button type="button" class="min-w-0 flex-1 text-start" @click="$emit('play', track.id)">
          <p class="text-primary truncate text-sm font-medium">{{ track.title }}</p>
          <p class="text-tertiary truncate text-xs">{{ track.artistName }}</p>
        </button>
        <button
          type="button"
          :aria-label="`پخش ${track.title}`"
          class="text-tertiary hover:bg-surface-4 hover:text-accent flex h-7 w-7 shrink-0 items-center justify-center rounded-full opacity-0 transition-transform duration-150 group-hover/track:opacity-100 focus-visible:opacity-100 active:scale-90 motion-reduce:transform-none motion-reduce:transition-none"
          @click="$emit('play', track.id)"
        >
          <Play :size="12" aria-hidden="true" />
        </button>
      </div>
    </div>
    <ContextMenu
      v-model:visible="menuVisible"
      :sections="sections"
      :header="header"
      :accent-color="accentColor"
      :position="{ x: menuX, y: menuY }"
    />
  </div>
</template>

<script setup lang="ts">
import { Music, Play, Star } from 'lucide-vue-next'
import { computed, ref } from 'vue'

import type { TrackContextItem } from '@/composables/useTrackContextMenu'

import ContextMenu from '@/components/common/ContextMenu.vue'
import { useTrackContextMenu } from '@/composables/useTrackContextMenu'
import { onImgError } from '@/utils/helpers'

export interface SuggestionItem {
  artistName: string
  coverUrl?: null | string
  durationSeconds?: null | number
  id: string
  title: string
}

defineProps<{
  items: SuggestionItem[]
}>()

defineEmits<{
  play: [id: string]
}>()

// ── Context menu ──────────────────────────────────────────────────
const menuVisible = ref(false)
const menuX = ref(0)
const menuY = ref(0)
const contextTrack = ref<null | TrackContextItem>(null)

function openContextMenu(e: MouseEvent, track: SuggestionItem) {
  menuX.value = e.clientX
  menuY.value = e.clientY
  contextTrack.value = {
    artist_name: track.artistName,
    cover_url: track.coverUrl,
    duration_seconds: track.durationSeconds,
    id: track.id,
    title: track.title,
  }
  menuVisible.value = true
}

const { accentColor, header, sections } = useTrackContextMenu(computed(() => contextTrack.value))
</script>
