<template>
  <div v-if="loading || items.length > 0" class="rounded-2xl border border-border-subtle bg-surface-2/50 p-3">
    <h3 class="text-secondary flex items-center gap-2 px-1 pb-2.5 text-xs font-bold">
      <Star :size="13" aria-hidden="true" class="text-accent" />
      پیشنهادهای بعدی
    </h3>

    <div v-if="loading" class="space-y-2 py-1" aria-busy="true">
      <div v-for="i in 3" :key="i" class="flex items-center gap-3 px-2.5 py-1.5">
        <div class="shimmer-skeleton h-9 w-9 shrink-0 rounded-lg" />
        <div class="min-w-0 flex-1 space-y-1.5">
          <div class="shimmer-skeleton h-3.5 w-2/3 rounded" />
          <div class="shimmer-skeleton h-2.5 w-1/2 rounded" />
        </div>
      </div>
    </div>

    <div v-else class="space-y-0.5">
      <div
        v-for="track in items"
        :key="track.id"
        class="group/track hover:bg-surface-3/70 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 transition-colors duration-150 motion-reduce:transition-none"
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
        <div class="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover/track:opacity-100 focus-within:opacity-100">
          <button
            v-if="openRadio"
            type="button"
            :aria-label="`شروع رادیو ${track.title}`"
            title="رادیو آهنگ مشابه"
            class="text-tertiary hover:bg-surface-4 hover:text-accent flex h-7 w-7 items-center justify-center rounded-full transition-transform duration-150 active:scale-90 motion-reduce:transform-none motion-reduce:transition-none"
            @click="openRadio(track.id, `${track.title} • ${track.artistName}`)"
          >
            <Radio :size="13" aria-hidden="true" />
          </button>
          <button
            type="button"
            :aria-label="`افزودن ${track.title} به صف`"
            title="افزودن به صف"
            class="text-tertiary hover:bg-surface-4 hover:text-primary flex h-7 w-7 items-center justify-center rounded-full transition-transform duration-150 active:scale-90 motion-reduce:transform-none motion-reduce:transition-none"
            @click="$emit('add-to-queue', track)"
          >
            <Plus :size="13" aria-hidden="true" />
          </button>
          <button
            type="button"
            :aria-label="`پخش ${track.title}`"
            title="پخش"
            class="text-tertiary hover:bg-surface-4 hover:text-accent flex h-7 w-7 items-center justify-center rounded-full transition-transform duration-150 active:scale-90 motion-reduce:transform-none motion-reduce:transition-none"
            @click="$emit('play', track.id)"
          >
            <Play :size="12" aria-hidden="true" />
          </button>
        </div>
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
import { Music, Play, Plus, Radio, Star } from 'lucide-vue-next'
import { computed, inject, ref } from 'vue'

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
  loading?: boolean
}>()

defineEmits<{
  'add-to-queue': [track: SuggestionItem]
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

const openRadio = inject<((trackId: string, seedLabel?: string) => void) | null>('openRadio', null)

const { accentColor, header, sections } = useTrackContextMenu(
  computed(() => contextTrack.value),
  {
    openRadio: openRadio ?? undefined,
  },
)
</script>
