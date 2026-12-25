<template>
  <aside
    class="right-pane border-border-subtle bg-surface-raised/40 z-30 hidden shrink-0 overflow-hidden backdrop-blur-xl xl:flex xl:h-full xl:flex-col xl:rounded-2xl xl:border xl:border-white/[0.06]"
    :class="collapsed ? 'w-14 items-center' : 'w-88'"
  >
    <div class="flex h-full flex-col overflow-hidden" :class="collapsed ? 'items-center' : ''">
      <div
        class="right-pane-header flex shrink-0 items-center px-5 py-4"
        :class="collapsed ? 'flex-col gap-4' : 'w-full gap-3 border-b'"
      >
        <button
          type="button"
          class="right-pane-toggle flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
          :class="currentTrack ? 'right-pane-toggle--active' : ''"
          :aria-expanded="!collapsed"
          :aria-label="collapsed ? 'نمایش پنل پخش' : 'بستن پنل پخش'"
          :title="collapsed ? 'نمایش پنل پخش' : 'بستن پنل پخش'"
          @click="toggleCollapsed"
        >
          <ChevronRight
            v-if="collapsed"
            :size="14"
            aria-hidden="true"
            :class="[currentTrack ? 'text-accent' : 'text-tertiary', { 'rotate-180': !isRTL }]"
          />
          <ChevronLeft
            v-else
            :size="14"
            aria-hidden="true"
            :class="[currentTrack ? 'text-accent' : 'text-tertiary', { 'rotate-180': !isRTL }]"
          />
        </button>
        <template v-if="!collapsed">
          <div class="right-pane-badge flex h-7 w-7 items-center justify-center rounded-lg">
            <Music :size="13" aria-hidden="true" class="text-accent" />
          </div>
          <div class="flex min-w-0 flex-1 items-center gap-2">
            <h2 class="text-primary text-xs font-bold">در حال پخش</h2>
            <span
              v-if="isPlaying"
              class="bg-accent h-1.5 w-1.5 animate-pulse rounded-full motion-reduce:animate-none"
              aria-hidden="true"
            />
          </div>
          <button
            v-if="currentTrack"
            type="button"
            class="text-tertiary hover:bg-surface-hover hover:text-primary flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors"
            aria-label="باز کردن پخش‌کننده تمام‌صفحه"
            title="تمام‌صفحه"
            @click="$emit('toggle-fullscreen')"
          >
            <Maximize2 :size="13" aria-hidden="true" />
          </button>
        </template>
        <template v-else>
          <div v-if="currentTrack" class="flex flex-col items-center gap-2.5">
            <button
              type="button"
              class="ring-border-default hover:ring-accent/60 h-10 w-10 overflow-hidden rounded-xl ring-1 transition-all"
              aria-label="باز کردن پخش‌کننده تمام‌صفحه"
              title="تمام‌صفحه"
              @click="$emit('toggle-fullscreen')"
            >
              <CoverImage
                v-if="currentTrack.coverUrl"
                :src="currentTrack.coverUrl"
                :alt="currentTrack.title"
                container-class="h-full w-full"
                img-class="object-cover"
              />
              <div
                v-else
                class="from-accent/30 to-accent-hover/30 flex h-full w-full items-center justify-center bg-linear-to-br"
              >
                <Headphones :size="16" class="text-tertiary" />
              </div>
            </button>
            <button
              type="button"
              class="bg-surface-2 hover:bg-surface-active text-primary flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle transition-colors"
              :aria-label="isPlaying ? 'توقف' : 'پخش'"
              @click="togglePlayPause"
            >
              <Pause v-if="isPlaying" :size="12" aria-hidden="true" />
              <Play v-else :size="12" aria-hidden="true" />
            </button>
          </div>
        </template>
      </div>

      <template v-if="!collapsed">
        <div
          class="scroll-bar flex-1 space-y-4 overflow-y-auto scroll-smooth p-4"
          :class="currentTrack ? 'pb-28' : 'pb-6'"
        >
          <RightPaneNowPlaying
            v-if="currentTrack"
            :track="currentTrack"
            :is-playing="isPlaying"
            :is-loading="isLoadingTrack"
            :is-buffering="isBuffering"
            :liked="liked"
            :current-time="currentTime"
            :duration="duration"
            :progress-percent="progressPercent"
            :shuffle-mode="shuffleMode"
            :repeat-mode="repeatMode"
            :has-next="hasNext"
            :has-previous="hasPrevious"
            :album-cover="albumCover"
            :accent-color="accentColor"
            @toggle-like="toggleLike"
            @toggle-fullscreen="$emit('toggle-fullscreen')"
            @toggle-play="togglePlayPause"
            @toggle-shuffle="toggleShuffle"
            @toggle-repeat="toggleRepeat"
            @prev="playPrevious"
            @next="playNext"
            @seek="onSeek"
          />
          <RightPaneNowPlayingEmpty v-else />

          <RightPaneQueue
            :items="queue"
            :current-track-id="currentTrack?.id"
            @play="playFromQueue"
            @clear="clearQueue"
          />

          <RightPaneSuggestions
            :items="suggestions"
            :loading="suggestionsLoading"
            @play="playSuggestion"
            @add-to-queue="addSuggestionToQueue"
          />

          <div v-if="currentTrack || queue.length > 0" class="flex items-center justify-center pt-1">
            <button
              type="button"
              class="right-pane-queue-btn flex items-center gap-2 rounded-xl px-4 py-2 text-[11px] font-bold"
              @click="$emit('toggle-queue-overlay')"
            >
              <MoreHorizontal :size="12" aria-hidden="true" />
              <span>مشاهده کامل صف</span>
              <ChevronLeft :size="12" aria-hidden="true" :class="{ 'rotate-180': !isRTL }" />
            </button>
          </div>

          <div class="h-2" />
        </div>
      </template>
    </div>
  </aside>
</template>

<script setup lang="ts">
import {
  ChevronLeft,
  ChevronRight,
  Headphones,
  Maximize2,
  MoreHorizontal,
  Music,
  Pause,
  Play,
} from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'

import type { RecommendationTrack } from '@/services/api/recommendation/types'

import CoverImage from '@/components/common/CoverImage.vue'
import { useRTL } from '@/composables'
import { usePlayerControls, useTrackLike } from '@/composables/player'
import { useAlbumColors } from '@/composables/useAlbumColors'
import { useAppToast } from '@/composables/useAppToast'
import { usePlayerApi } from '@/services/api/player/routes'
import { useRecommendationsApi } from '@/services/api/recommendation'
import { queueManager } from '@/services/player/queue-manager'
import { usePlayerStore } from '@/stores/player'

import type { SuggestionItem } from './RightPaneSuggestions.vue'

import RightPaneNowPlaying from './RightPaneNowPlaying.vue'
import RightPaneNowPlayingEmpty from './RightPaneNowPlayingEmpty.vue'
import RightPaneQueue from './RightPaneQueue.vue'
import RightPaneSuggestions from './RightPaneSuggestions.vue'

defineEmits<{
  'toggle-fullscreen': []
  'toggle-queue-overlay': []
}>()

const { isRTL } = useRTL()
const playerStore = usePlayerStore()
const pc = usePlayerControls()
const playerApi = usePlayerApi()
const recsApi = useRecommendationsApi()
const toast = useAppToast()

function readCollapsedState(): boolean {
  try {
    return localStorage.getItem('rightpane-collapsed') === 'true'
  } catch {
    return false
  }
}

const collapsed = ref(readCollapsedState())
function toggleCollapsed() {
  collapsed.value = !collapsed.value
  try {
    localStorage.setItem('rightpane-collapsed', String(collapsed.value))
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent('rightpane-collapse', { detail: collapsed.value }))
}

const {
  currentTime,
  currentTrack,
  duration,
  hasNext,
  hasPrevious,
  isBuffering,
  isLoadingTrack,
  isPlaying,
  playNext,
  playPrevious,
  progressPercent,
  repeatMode,
  seekPercent,
  shuffleMode,
  togglePlayPause,
  toggleRepeat,
  toggleShuffle,
} = pc

const queue = computed(() => playerStore.queue)
const trackId = computed(() => currentTrack.value?.id)
const { liked, toggleLike } = useTrackLike(trackId)

const albumCover = computed(() => currentTrack.value?.coverUrl || null)
const { palette } = useAlbumColors(albumCover)

const accentColor = computed(() => {
  return albumCover.value && palette.value.vibrant ? palette.value.vibrant : null
})

const suggestions = ref<SuggestionItem[]>([])
const suggestionsLoading = ref(false)
let suggestionsGen = 0

watch(
  () => currentTrack.value?.id,
  async (id) => {
    const gen = ++suggestionsGen
    suggestions.value = []
    if (!id) {
      suggestionsLoading.value = false
      return
    }
    suggestionsLoading.value = true
    try {
      const result = await recsApi.getSimilar(id, { limit: 4 })
      if (gen !== suggestionsGen) return
      const items = result?.items ?? []
      suggestions.value = items.map((item: RecommendationTrack) => ({
        artistName: item.artist_name || 'ناشناس',
        coverUrl: item.cover_url,
        durationSeconds: item.duration_seconds,
        id: item.id,
        title: item.title,
      }))
    } catch {
      if (gen === suggestionsGen) suggestions.value = []
    } finally {
      if (gen === suggestionsGen) suggestionsLoading.value = false
    }
  },
  { immediate: true },
)

async function addSuggestionToQueue(item: SuggestionItem) {
  try {
    const track = await playerApi.getPlaybackTrack(item.id)
    playerStore.addToQueue(track)
    toast.success(`«${item.title}» به صف پخش اضافه شد`)
  } catch {
    toast.error('افزودن به صف پخش انجام نشد')
  }
}

function clearQueue() {
  queueManager.clear()
  playerStore.updateQueue([])
}

function onSeek(pct: number) {
  seekPercent(pct)
}

function playFromQueue(index: number) {
  const track = queue.value[index]
  if (track) {
    playerStore.playTrack(track)
  }
}

function playSuggestion(id: string) {
  playerStore.playTrackById(id)
}
</script>

<style scoped>
.right-pane {
  background: color-mix(in srgb, var(--surface-sidebar, var(--c-surface, #0c0d12)) 74%, transparent);
  border-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  box-shadow: var(--shadow-card, 0 8px 32px rgba(0, 0, 0, 0.36));
  transition: width 240ms cubic-bezier(0.22, 1, 0.36, 1);
}

.right-pane-header {
  border-bottom-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.05)));
}

.right-pane-toggle {
  background: var(--surface-2, var(--c-surface-container, #14151c));
  transition:
    background-color 160ms ease,
    transform 150ms ease;
}

.right-pane-toggle:hover {
  background: var(--surface-active, rgba(255, 255, 255, 0.09));
}

.right-pane-toggle:active {
  transform: scale(0.92);
}

.right-pane-toggle--active,
.right-pane-badge {
  background: var(--accent-subtle, color-mix(in srgb, var(--c-primary, #10b981) 14%, transparent));
}

.right-pane-queue-btn {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.5)));
  transition:
    background-color 160ms ease,
    color 160ms ease,
    transform 150ms ease;
}

.right-pane-queue-btn:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.05));
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.right-pane-queue-btn:active {
  transform: scale(0.96);
}

@media (prefers-reduced-motion: reduce) {
  .right-pane,
  .right-pane-toggle,
  .right-pane-queue-btn {
    animation: none !important;
    transition: none !important;
  }
}
</style>
