<template>
  <Transition name="queue-sheet">
    <div
      v-if="visible"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="صف پخش"
      class="fixed inset-0 z-10001 flex flex-col justify-end md:hidden"
    >
      <div
        class="absolute inset-0 bg-black/65 backdrop-blur-sm"
        aria-hidden="true"
        @click="$emit('update:visible', false)"
      />

      <div
        class="sheet-panel relative z-10 flex max-h-[78dvh] flex-col overflow-hidden rounded-t-3xl border-t border-white/12 bg-[#111319]/96 shadow-2xl backdrop-blur-2xl"
        style="padding-bottom: max(1rem, env(safe-area-inset-bottom, 1rem))"
      >
        <!-- Drag handle -->
        <div class="flex shrink-0 justify-center pt-2.5 pb-1" aria-hidden="true">
          <span class="h-1 w-10 rounded-full bg-white/25" />
        </div>

        <!-- Header -->
        <div class="flex shrink-0 items-center justify-between border-b border-white/8 px-4 pb-3">
          <div class="flex items-center gap-2">
            <h3 class="text-sm font-bold text-white">صف پخش</h3>
            <span
              dir="ltr"
              class="rounded-full bg-white/12 px-2 py-0.5 font-mono text-[10px] leading-none font-bold tabular-nums text-white/85"
            >
              {{ items.length }}
            </span>
            <Shuffle
              v-if="shuffleMode !== 'off'"
              aria-hidden="true"
              class="text-accent h-3.5 w-3.5"
            />
            <button
              type="button"
              class="ms-1 flex h-6 items-center gap-1 rounded-full border px-2 text-[10px] font-medium transition active:scale-95"
              :class="
                playerStore.autoplayEnabled
                  ? 'border-accent/40 bg-accent/15 text-accent'
                  : 'border-white/12 bg-white/6 text-white/55 hover:text-white/85'
              "
              :aria-pressed="playerStore.autoplayEnabled"
              aria-label="پخش خودکار مشابه"
              @click="playerStore.setAutoplayEnabled(!playerStore.autoplayEnabled)"
            >
              <span
                class="h-1.5 w-1.5 rounded-full"
                :class="playerStore.autoplayEnabled ? 'bg-accent' : 'bg-white/35'"
                aria-hidden="true"
              />
              <span>پخش خودکار مشابه</span>
            </button>
          </div>

          <button
            type="button"
            class="flex h-9 w-9 items-center justify-center rounded-full text-white/65 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="بستن صف پخش"
            @click="$emit('update:visible', false)"
          >
            <X aria-hidden="true" class="h-5 w-5" />
          </button>
        </div>

        <!-- Queue items -->
        <div v-if="items.length > 0" class="scroll-thin flex-1 overflow-y-auto px-3 py-2">
          <draggable
            :list="items"
            item-key="key"
            handle=".drag-handle"
            :animation="180"
            ghost-class="opacity-35"
            class="space-y-1"
            @end="$emit('reorder', $event)"
          >
            <template #item="{ element: { track }, index }">
              <div
                role="button"
                tabindex="0"
                class="flex items-center gap-2.5 rounded-2xl px-2 py-2 transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
                :class="
                  track.id === currentTrackId
                    ? 'bg-accent/12 ring-accent/25 ring-1'
                    : 'hover:bg-white/6'
                "
                @click="$emit('play-item', index)"
                @keydown.enter="$emit('play-item', index)"
                @keydown.space.prevent="$emit('play-item', index)"
              >
                <span
                  class="drag-handle flex h-9 w-6 shrink-0 cursor-grab items-center justify-center text-white/35 active:cursor-grabbing"
                  aria-hidden="true"
                >
                  <GripVertical class="h-4 w-4" />
                </span>

                <div class="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-white/6">
                  <img
                    v-if="track.coverUrl"
                    :src="track.coverUrl"
                    :alt="track.title"
                    class="h-full w-full object-cover"
                    loading="lazy"
                    @error="onImgError"
                  />
                  <div v-else class="flex h-full w-full items-center justify-center">
                    <Music aria-hidden="true" class="h-4 w-4 text-white/40" />
                  </div>
                </div>

                <div class="min-w-0 flex-1 text-start">
                  <div class="flex items-center gap-1.5">
                    <p
                      class="truncate text-sm font-medium"
                      :class="track.id === currentTrackId ? 'text-accent' : 'text-white/90'"
                    >
                      <bdi>{{ track.title }}</bdi>
                    </p>
                    <span
                      v-if="playerStore.autoplayTrackIds.has(track.id)"
                      class="bg-accent/15 text-accent shrink-0 rounded-full px-1.5 py-0.5 text-[9px] leading-none font-semibold"
                    >
                      پیشنهاد خودکار
                    </span>
                  </div>
                  <p class="truncate text-xs text-white/55">
                    <bdi>{{ track.artistName }}</bdi>
                  </p>
                </div>

                <span
                  v-if="track.id === currentTrackId && isPlaying"
                  class="bg-accent h-2 w-2 shrink-0 animate-pulse rounded-full"
                  aria-hidden="true"
                />
                <span v-else class="shrink-0 font-mono text-[10px] tabular-nums text-white/40">
                  {{ formatDuration(track.durationSeconds ?? 0) }}
                </span>

                <button
                  type="button"
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/45 hover:bg-white/10 hover:text-white"
                  aria-label="حذف از صف"
                  @click.stop="$emit('remove-item', index)"
                >
                  <X aria-hidden="true" class="h-4 w-4" />
                </button>
              </div>
            </template>
          </draggable>
        </div>

        <div v-else class="flex flex-1 flex-col items-center justify-center gap-2 py-14 text-center">
          <ListMusic aria-hidden="true" class="h-9 w-9 text-white/25" />
          <p class="text-sm text-white/50">صف پخش خالی است</p>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { GripVertical, ListMusic, Music, Shuffle, X } from 'lucide-vue-next'
import draggable from 'vuedraggable'

import type { PlaybackTrack } from '@/services/api/player'

import { usePlayerStore } from '@/stores/player'
import { onImgError } from '@/utils/helpers'

const playerStore = usePlayerStore()

defineProps<{
  currentTrackId?: string
  isPlaying: boolean
  items: { key: string; track: PlaybackTrack }[]
  shuffleMode: 'catalog' | 'off' | 'queue' | 'similar'
  visible: boolean
}>()

defineEmits<{
  'play-item': [index: number]
  'remove-item': [index: number]
  reorder: [event: { newIndex: number; oldIndex: number }]
  'update:visible': [value: boolean]
}>()

function formatDuration(s: number) {
  if (!Number.isFinite(s) || s < 0) return '0:00'
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${m}:${sec.toString().padStart(2, '0')}`
}
</script>

<style scoped>
.queue-sheet-enter-active,
.queue-sheet-leave-active {
  transition: opacity 220ms ease;
}
.queue-sheet-enter-active .sheet-panel,
.queue-sheet-leave-active .sheet-panel {
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
}
.queue-sheet-enter-from,
.queue-sheet-leave-to {
  opacity: 0;
}
.queue-sheet-enter-from .sheet-panel,
.queue-sheet-leave-to .sheet-panel {
  transform: translateY(100%);
}

@media (prefers-reduced-motion: reduce) {
  .queue-sheet-enter-active,
  .queue-sheet-leave-active,
  .queue-sheet-enter-active .sheet-panel,
  .queue-sheet-leave-active .sheet-panel {
    transition: none !important;
  }
}
</style>
