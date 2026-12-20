<template>
  <div v-if="items.length > 0" class="rounded-2xl border border-border-subtle bg-surface-2/50 p-3">
    <div class="flex items-center justify-between px-1 pb-2.5">
      <h3 class="text-secondary flex items-center gap-2 text-xs font-bold">
        <List :size="13" aria-hidden="true" class="text-accent" />
        صف پخش
        <span
          class="bg-surface-4 text-primary flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold"
          >{{ items.length }}</span
        >
      </h3>
      <button
        type="button"
        class="text-tertiary hover:text-primary text-[11px] font-medium transition-colors duration-150 motion-reduce:transition-none"
        @click="$emit('clear')"
      >
        پاک کردن
      </button>
    </div>

    <div class="space-y-0.5">
      <button
        v-for="(track, idx) in visibleItems"
        :key="track.id"
        type="button"
        class="hover:bg-surface-hover flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-start transition-transform duration-150 active:scale-[0.99] motion-reduce:transform-none motion-reduce:transition-none"
        :class="
          track.id === currentTrackId
            ? 'border-accent/25 bg-accent/10'
            : 'border-transparent'
        "
        @click="$emit('play', idx)"
        @contextmenu.prevent="openContextMenu($event, track)"
      >
        <div class="bg-surface-active relative h-9 w-9 shrink-0 overflow-hidden rounded-lg">
          <img
            v-if="track.coverUrl"
            :src="track.coverUrl"
            :alt="track.title"
            loading="lazy"
            class="h-full w-full object-cover"
            @error="onImgError"
          />
          <div v-else class="flex h-full items-center justify-center">
            <Music :size="14" class="text-tertiary" />
          </div>
        </div>
        <div class="min-w-0 flex-1">
          <p
            class="truncate text-sm font-medium"
            :class="track.id === currentTrackId ? 'text-accent font-semibold' : 'text-primary'"
          >
            {{ track.title }}
          </p>
          <p class="text-tertiary truncate text-xs">{{ track.artistName }}</p>
        </div>
        <span dir="ltr" class="text-tertiary shrink-0 font-mono text-[10px] tabular-nums">{{
          formatTime(track.durationSeconds)
        }}</span>
      </button>
    </div>

    <button
      v-if="items.length > maxVisible"
      type="button"
      class="text-tertiary hover:bg-surface-hover hover:text-primary mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-bold transition-colors duration-150 motion-reduce:transition-none"
      @click="showAll = !showAll"
    >
      <ChevronUp v-if="showAll" :size="12" aria-hidden="true" />
      <ChevronDown v-else :size="12" aria-hidden="true" />
      {{ showAll ? 'نمایش کمتر' : `نمایش همه (${items.length})` }}
    </button>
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
import { ChevronDown, ChevronUp, List, Music } from 'lucide-vue-next'
import { computed, ref } from 'vue'

import type { TrackContextItem } from '@/composables/useTrackContextMenu'
import type { PlaybackTrack } from '@/services/api/player/types'

import ContextMenu from '@/components/common/ContextMenu.vue'
import { useTrackContextMenu } from '@/composables/useTrackContextMenu'
import { onImgError } from '@/utils/helpers'
import { formatTimePersian } from '@/utils/persian'

const props = defineProps<{
  currentTrackId?: null | string
  items: PlaybackTrack[]
}>()

defineEmits<{
  clear: []
  play: [index: number]
}>()

const showAll = ref(false)
const maxVisible = 5

const visibleItems = computed(() => {
  if (showAll.value) return props.items
  return props.items.slice(0, maxVisible)
})

function formatTime(seconds?: null | number) {
  if (typeof seconds !== 'number' || !isFinite(seconds)) return '۰:۰۰'
  return formatTimePersian(seconds)
}

// ── Context menu ──────────────────────────────────────────────────
const menuVisible = ref(false)
const menuX = ref(0)
const menuY = ref(0)
const contextTrack = ref<null | TrackContextItem>(null)

function openContextMenu(e: MouseEvent, track: PlaybackTrack) {
  menuX.value = e.clientX
  menuY.value = e.clientY
  contextTrack.value = track as unknown as TrackContextItem
  menuVisible.value = true
}

const { accentColor, header, sections } = useTrackContextMenu(computed(() => contextTrack.value))
</script>
