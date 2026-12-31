<template>
  <Transition name="slide-end">
    <div
      v-if="visible"
      :dir="dir"
      role="dialog"
      aria-modal="true"
      aria-label="صف پخش"
      class="border-border-default shadow-floating surface-card fixed inset-y-0 inset-e-0 z-50 flex w-full max-w-md flex-col border-s"
    >
      <div class="border-border-default flex items-center justify-between gap-2 border-b px-5 py-4">
        <div class="flex min-w-0 items-center gap-2.5">
          <h2 class="text-primary shrink-0 text-lg font-bold">صف پخش</h2>
          <button
            type="button"
            class="flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition active:scale-95 motion-reduce:transform-none motion-reduce:transition-none"
            :class="
              playerStore.autoplayEnabled
                ? 'border-accent/40 bg-accent/15 text-accent'
                : 'border-border-subtle bg-surface-active text-tertiary hover:text-secondary'
            "
            :aria-pressed="playerStore.autoplayEnabled"
            aria-label="پخش خودکار مشابه"
            title="پخش خودکار مشابه"
            @click="playerStore.setAutoplayEnabled(!playerStore.autoplayEnabled)"
          >
            <span
              class="h-1.5 w-1.5 rounded-full transition-colors"
              :class="playerStore.autoplayEnabled ? 'bg-accent' : 'bg-muted'"
              aria-hidden="true"
            />
            <span>پخش خودکار مشابه</span>
          </button>
        </div>
        <div class="flex shrink-0 items-center gap-1">
          <span
            v-if="isRemoteMode && remoteDeviceName"
            class="border-accent/30 bg-accent/10 text-accent flex h-7 items-center rounded-full border px-2.5 text-[11px] font-medium"
          >
            {{ remoteDeviceName }}
          </span>
          <button
            v-if="!isRemoteMode && queue.length > 0"
            type="button"
            class="bg-surface-active flex h-7 items-center gap-1.5 rounded-full px-3 text-[11px] font-medium text-red-400/70 transition hover:text-red-400 active:scale-90 motion-reduce:transform-none motion-reduce:transition-none"
            aria-label="پاک کردن صف پخش"
            @click="clearQueue"
          >
            <Trash2 aria-hidden="true" class="text-[10px]" />
            پاک کردن
          </button>
          <button
            type="button"
            class="text-secondary bg-surface-active hover:text-primary flex h-9 w-9 items-center justify-center rounded-full transition active:scale-90 motion-reduce:transform-none motion-reduce:transition-none"
            aria-label="بستن صف پخش"
            @click="visible = false"
          >
            <X aria-hidden="true" />
          </button>
        </div>
      </div>

      <div class="flex-1 overflow-y-auto p-4" aria-live="polite">
        <!-- Now Playing -->
        <div v-if="currentTrack" class="mb-6">
          <p class="text-muted mb-3 text-[10px] font-semibold">در حال پخش</p>
          <div
            class="bg-surface-overlay ring-border-subtle flex items-center gap-3 rounded-xl px-4 py-3 ring-1"
          >
            <div
              class="bg-surface-active ring-border-subtle h-12 w-12 shrink-0 overflow-hidden rounded-lg ring-1"
            >
              <img
                v-if="currentTrack.coverUrl"
                :src="currentTrack.coverUrl"
                :alt="currentTrack.title"
                loading="lazy"
                class="h-full w-full object-cover"
                @error="onImgError"
              />
              <div v-else class="flex h-full items-center justify-center">
                <Music aria-hidden="true" class="text-muted" />
              </div>
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-primary truncate text-sm font-bold">{{ currentTrack.title }}</p>
              <p class="text-secondary truncate text-xs">{{ currentTrack.artistName }}</p>
            </div>
            <AudioLines aria-hidden="true" class="text-accent text-lg" />
          </div>
        </div>

        <!-- Next Up -->
        <div v-if="displayQueue.length > 0" class="mb-6">
          <div class="text-muted mb-3 flex items-center gap-2 text-[10px] font-semibold">
            <ArrowDown aria-hidden="true" class="text-[9px]" />
            در ادامه
            <span
              class="bg-surface-active text-tertiary flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[8px] font-bold"
              >{{ displayQueue.length }}</span
            >
            <ArrowUpDown
              v-if="shuffleMode === 'queue'"
              aria-hidden="true"
              class="text-accent ms-auto text-[9px]"
              title="پخش تصادفی فعال است — نمایش بر اساس ترتیب پخش"
            />
          </div>
          <draggable
            :list="displayQueue"
            :item-key="'id'"
            :handle="canReorder ? '.drag-handle' : undefined"
            :animation="200"
            :disabled="!canReorder"
            ghost-class="opacity-30"
            class="space-y-1"
            @end="onReorder"
          >
            <template #item="{ element: track, index }">
              <button
                :id="'queue-item-' + index"
                type="button"
                class="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition-transform duration-200 motion-reduce:transition-none"
                :class="canReorder ? 'cursor-pointer' : ''"
                :aria-label="`${track.title} اثر ${track.artistName}. برای پخش اینتر بزنید، برای جابه‌جایی کلیدهای جهت بالا یا پایین را بزنید.`"
                @click="onClickQueueItem(index, track)"
                @contextmenu.prevent="openContextMenu($event, track)"
                @keydown.up.prevent="moveItem(index, -1)"
                @keydown.down.prevent="moveItem(index, 1)"
              >
                <span
                  v-if="canReorder"
                  class="drag-handle text-secondary hover:text-secondary me-3 flex w-5 cursor-grab items-center justify-center transition-colors active:cursor-grabbing motion-reduce:transition-none"
                  aria-label="برای تغییر ترتیب بکشید یا از کلیدهای جهت بالا و پایین استفاده کنید"
                >
                  <GripVertical class="text-xs" aria-hidden="true" />
                </span>
                <span
                  v-else
                  class="text-secondary me-3 flex w-5 items-center justify-center opacity-30"
                >
                  <GripVertical class="text-xs" aria-hidden="true" />
                </span>
                <div
                  class="bg-surface-active ring-border-subtle h-10 w-10 shrink-0 overflow-hidden rounded-lg ring-1"
                >
                  <img
                    v-if="track.coverUrl"
                    :src="track.coverUrl"
                    :alt="track.title"
                    loading="lazy"
                    class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                    @error="onImgError"
                  />
                  <div v-else class="flex h-full items-center justify-center">
                    <Music aria-hidden="true" class="text-muted text-xs" />
                  </div>
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5">
                    <p
                      class="text-secondary group-hover:text-primary truncate text-sm font-medium transition-colors"
                    >
                      {{ track.title }}
                    </p>
                    <span
                      v-if="playerStore.autoplayTrackIds.has(track.id)"
                      class="bg-accent/12 text-accent shrink-0 rounded-full px-1.5 py-0.5 text-[9px] leading-none font-semibold"
                    >
                      پیشنهاد خودکار
                    </span>
                  </div>
                  <p class="text-tertiary truncate text-xs">{{ track.artistName }}</p>
                </div>
                <span
                  dir="ltr"
                  class="text-secondary group-hover:text-secondary font-mono text-[10px] tabular-nums transition-colors motion-reduce:transition-none"
                  >{{ formatTime(track.durationSeconds) }}</span
                >
              </button>
            </template>
          </draggable>
        </div>

        <!-- Empty state -->
        <div
          v-if="!currentTrack && queue.length === 0"
          class="flex flex-col items-center gap-3 pt-16 text-center"
        >
          <List aria-hidden="true" class="text-secondary text-3xl" />
          <p class="text-tertiary text-sm">صف پخش خالی است — برای شروع چند آهنگ اضافه کنید</p>
        </div>

        <div
          v-if="currentTrack && queue.length === 0"
          class="flex flex-col items-center gap-3 pt-16 text-center"
        >
          <List aria-hidden="true" class="text-secondary text-3xl" />
          <p class="text-tertiary text-sm">آهنگی در صف نیست — با ادامه پخش، صف تکمیل می‌شود</p>
        </div>
      </div>
    </div>
  </Transition>

  <Transition name="fade">
    <div v-if="visible" class="bg-bg-overlay/60 fixed inset-0 z-40" @click="visible = false" />
  </Transition>
  <ContextMenu
    v-model:visible="menuVisible"
    :sections="sections"
    :header="header"
    :accent-color="accentColor"
    :position="{ x: menuX, y: menuY }"
  />
</template>

<script setup lang="ts">
import {
  ArrowDown,
  ArrowUpDown,
  AudioLines,
  GripVertical,
  List,
  Music,
  Trash2,
  X,
} from 'lucide-vue-next'
import { useToast } from 'primevue/usetoast'
import { computed, nextTick, ref, watch } from 'vue'
import draggable from 'vuedraggable'

import type { TrackContextItem } from '@/composables/useTrackContextMenu'
import type { PlaybackTrack } from '@/services/api/player'

import ContextMenu from '@/components/common/ContextMenu.vue'
import { useRTL } from '@/composables'
import { usePlayer } from '@/composables/player'
import { useTrackContextMenu } from '@/composables/useTrackContextMenu'
import { queueManager } from '@/services/player/queue-manager'
import { useDeviceStore } from '@/stores/device'
import { usePlayerStore } from '@/stores/player'
import { onImgError } from '@/utils/helpers'

const visible = defineModel<boolean>('visible', { default: false })

const emit = defineEmits<{
  playFromQueue: [index: number]
}>()

const { dir } = useRTL()
const player = usePlayer()
const playerStore = usePlayerStore()
const deviceStore = useDeviceStore()

const remoteSnap = computed(() => deviceStore.remotePlaybackState)
const isRemoteMode = computed(
  () =>
    Boolean(remoteSnap.value?.trackId) &&
    Boolean(deviceStore.remoteActiveDevice) &&
    remoteSnap.value?.activeDeviceId !== deviceStore.currentDeviceId &&
    (Boolean(remoteSnap.value?.isPlaying) || !player.currentTrack.value) &&
    !player.isPlaying.value,
)
const remoteDeviceName = computed(
  () => deviceStore.remoteActiveDevice?.name || deviceStore.remoteActiveDevice?.deviceName || '',
)

const toast = useToast()

function clearQueue() {
  if (isRemoteMode.value) return
  queueManager.clear()
  player.queue.value = []
  toast.add({ life: 2000, severity: 'info', summary: 'صف پخش پاک شد' })
}
const currentTrack = computed<null | PlaybackTrack>(() => {
  if (isRemoteMode.value && remoteSnap.value?.trackId) {
    return {
      artistName: remoteSnap.value.artist || 'هنرمند ناشناس',
      coverUrl: remoteSnap.value.coverUrl || undefined,
      durationSeconds: Math.round((remoteSnap.value.durationMs || 0) / 1000),
      id: remoteSnap.value.trackId,
      streamUrl: '',
      title: remoteSnap.value.title || 'در حال پخش',
    }
  }
  return player.currentTrack.value
})
const queue = computed<PlaybackTrack[]>(() =>
  isRemoteMode.value ? deviceStore.remoteQueue : player.queue.value,
)
const shuffleMode = player.shuffleMode

const localQueue = ref<PlaybackTrack[]>([])

/**
 * B3: When shuffle mode is 'queue', show tracks in the order they'll actually play.
 * For other shuffle modes or when shuffle is off, show the raw queue order.
 */
const displayQueue = computed<PlaybackTrack[]>(() => {
  if (isRemoteMode.value) {
    return deviceStore.remoteQueue
  }
  if (shuffleMode.value === 'queue') {
    return player.remainingShuffledQueue.length > 0
      ? player.remainingShuffledQueue
      : localQueue.value
  }
  return localQueue.value
})

/** Is drag-to-reorder possible? Disabled in remote mode or when shuffle/catalog/similar modes are active. */
const canReorder = computed(() => !isRemoteMode.value && shuffleMode.value === 'off')

function onClickQueueItem(index: number, track: PlaybackTrack) {
  if (isRemoteMode.value) {
    const targetId = deviceStore.remoteActiveDevice?.deviceId
    if (targetId && track?.id) {
      deviceStore.sendRemoteCommand('PLAY', { trackId: track.id }, targetId)
    }
    return
  }
  emit('playFromQueue', index)
}

/**
 * B2: Watch the full queue array reference (not just length) so that
 * drag-and-drop reorder and external queue changes both trigger reactively.
 */
watch(
  () => player.queue.value,
  (newQueue) => {
    localQueue.value = [...(newQueue || [])]
  },
  { immediate: true },
)

/**
 * B3: When shuffle mode changes, rebuild localQueue from the store.
 * For 'queue' mode this uses the shuffled order; for 'off' mode it falls
 * back to the raw queue.
 */
watch(
  () => player.shuffleMode.value,
  () => {
    if (player.shuffleMode.value === 'queue') {
      localQueue.value = [...(player.remainingShuffledQueue || [])]
    } else {
      localQueue.value = [...(player.queue.value || [])]
    }
  },
)

function formatTime(seconds?: null | number) {
  if (!seconds) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

/**
 * Keyboard alternative for drag-to-reorder.
 * Arrow Up moves the item up (earlier in queue), Arrow Down moves it down.
 */
function moveItem(currentIndex: number, direction: -1 | 1) {
  const newIndex = currentIndex + direction
  if (newIndex < 0 || newIndex >= localQueue.value.length) return

  queueManager.reorderQueue(currentIndex, newIndex)
  const reordered = queueManager.all()
  player.queue.value = [...reordered]
  localQueue.value = reordered

  // Move focus to the item at its new position
  nextTick(() => {
    const el = document.getElementById('queue-item-' + newIndex)
    el?.focus()
  })
}

function onReorder(event: { newIndex: number; oldIndex: number }) {
  // Apply the drag reorder to the shared QueueManager singleton
  queueManager.reorderQueue(event.oldIndex, event.newIndex)
  // Update store with a new array reference to guarantee reactivity
  const reordered = queueManager.all()
  player.queue.value = [...reordered]
  localQueue.value = reordered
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

<style scoped>
.slide-end-enter-active,
.slide-end-leave-active {
  transition:
    transform 0.25s ease,
    opacity 0.25s ease;
}
.slide-end-enter-from,
.slide-end-leave-to {
  opacity: 0;
  transform: translateX(100%);
}
[dir='rtl'].slide-end-enter-from,
[dir='rtl'].slide-end-leave-to {
  transform: translateX(-100%);
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .slide-end-enter-active,
  .slide-end-leave-active,
  .fade-enter-active,
  .fade-leave-active {
    animation: none !important;
    transition: none !important;
  }
}
</style>
