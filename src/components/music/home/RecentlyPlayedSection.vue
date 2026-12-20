<template>
  <SectionShell
    section-id="home-recently-played"
    :title="$t('home.recently_played')"
    :subtitle="$t('home.recently_played_subtitle')"
    :state="effectiveState"
    :error-message="section.error"
    :is-refreshing="section.isRefreshing"
    :has-content="displayItems.length > 0"
    :hide-when-empty="guestMode"
    :empty-message="$t('home.recent_empty')"
    :see-all-route="guestMode ? undefined : '/library'"
    @retry="onRetry"
  >
    <HomeTrackShelf>
      <TrackCard
        v-for="(item, index) in displayItems"
        :key="item.id"
        :item="item"
        :is-playing="isCurrent(item.id)"
        :is-audio-playing="isAudioPlaying"
        :unavailable="guestMode && unavailableTracks.has(String(item.id))"
        :delay="index * 55"
        @play="onPlay(item)"
      />
    </HomeTrackShelf>

    <template #empty>
      <div class="flex flex-col items-center gap-3">
        <div class="recent-empty-icon flex h-11 w-11 items-center justify-center rounded-2xl">
          <History class="h-5 w-5" aria-hidden="true" />
        </div>
        <p class="recent-empty-text text-sm font-medium">
          {{ $t('home.recent_empty') }}
        </p>
        <a
          href="#home-new-releases"
          class="recent-empty-cta inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors"
        >
          <Sparkles class="h-3.5 w-3.5" aria-hidden="true" />
          <span>{{ $t('home.recent_empty_cta') }}</span>
        </a>
      </div>
    </template>
  </SectionShell>
</template>

<script setup lang="ts">
import { History, Sparkles } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'

import type { HomeSectionItem } from '@/services/api/home/types'
import type { HomeSectionState } from '@/stores/home'

import { playHomeTrack, useHome } from '@/composables/home/useHome'
import { usePlayer } from '@/composables/player/usePlayer'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { normalizeTrackCard } from '@/services/api/home/types'
import { useGuestHistoryStore } from '@/stores/guest-history'
import { useUserAuthStore } from '@/stores/user-auth'

import HomeTrackShelf from './HomeTrackShelf.vue'
import SectionShell from './SectionShell.vue'
import TrackCard from './TrackCard.vue'

const { sections } = useHome()
const player = usePlayer()
const auth = useUserAuthStore()
const guestHistory = useGuestHistoryStore()
const tracksApi = useTracksApi()

const section = computed(() => sections.value.recently_played!)
const guestMode = computed(() => !auth.isAuthenticated || auth.isGuest)
const isAudioPlaying = computed(() => Boolean(player.isPlaying.value))

const guestLoading = ref(false)
const unavailableTracks = ref<Set<string>>(new Set())
const resolvedTracks = ref<HomeSectionItem[]>([])

let lookupSeq = 0

async function loadGuestHistory(): Promise<void> {
  if (!guestMode.value) {
    resolvedTracks.value = []
    unavailableTracks.value = new Set()
    return
  }

  const ids = guestHistory.sortedIds.slice(0, 50)
  if (ids.length === 0) {
    resolvedTracks.value = []
    unavailableTracks.value = new Set()
    return
  }

  const seq = ++lookupSeq
  guestLoading.value = true

  try {
    const response = await tracksApi.lookupTracks({ ids })
    if (seq !== lookupSeq) return

    const results = response?.results ?? []
    const byId = new Map<string, HomeSectionItem>()
    const nextUnavailable = new Set<string>()

    for (const entry of results) {
      if (entry.status === 'ok' && entry.card) {
        const card = normalizeTrackCard(
          entry.card as Parameters<typeof normalizeTrackCard>[0],
          { assumePlayable: true, sourceSection: 'recently_played' },
        )
        if (card.id && card.title) {
          byId.set(String(card.id), card)
        }
      } else if (entry.status === 'unavailable' && entry.card) {
        const card = normalizeTrackCard(
          entry.card as Parameters<typeof normalizeTrackCard>[0],
          { assumePlayable: false, sourceSection: 'recently_played' },
        )
        if (card.id && card.title) {
          byId.set(String(card.id), card)
          nextUnavailable.add(String(card.id))
        }
      }
    }

    const ordered: HomeSectionItem[] = []
    for (const id of ids) {
      const card = byId.get(id)
      if (card) ordered.push(card)
    }

    resolvedTracks.value = ordered
    unavailableTracks.value = nextUnavailable
  } catch {
    if (seq !== lookupSeq) return
    // Silent best-effort lookup for guests
    resolvedTracks.value = []
  } finally {
    if (seq === lookupSeq) {
      guestLoading.value = false
    }
  }
}

watch(
  [guestMode, () => guestHistory.sortedIds.join(',')],
  () => {
    if (guestMode.value) {
      void loadGuestHistory()
    }
  },
  { immediate: true },
)

const effectiveState = computed<HomeSectionState>(() => {
  if (guestMode.value) {
    if (guestLoading.value && resolvedTracks.value.length === 0) return 'loading'
    return resolvedTracks.value.length > 0 ? 'success' : 'empty'
  }
  return section.value.state
})

const displayItems = computed<HomeSectionItem[]>(() => {
  const list = guestMode.value ? resolvedTracks.value : section.value.items
  return list.slice(0, 10)
})

const isCurrent = (id: number | string) => {
  return player.currentTrack.value?.id === String(id)
}

function onPlay(item: HomeSectionItem) {
  if (guestMode.value && unavailableTracks.value.has(String(item.id))) return
  const queue = guestMode.value ? resolvedTracks.value : section.value.items
  playHomeTrack(player, item, queue)
}

function onRetry() {
  if (guestMode.value) {
    void loadGuestHistory()
    return
  }
  void section.value.retry()
}
</script>

<style scoped>
.recent-empty-icon {
  background: color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 12%, transparent);
  color: var(--c-primary, var(--accent, #10b981));
}

.recent-empty-text {
  color: var(--c-text-muted, var(--text-secondary, rgba(255, 255, 255, 0.65)));
}

.recent-empty-cta {
  background: color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 32%, transparent);
  color: var(--c-primary, var(--accent, #10b981));
}

.recent-empty-cta:hover {
  background: color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 24%, transparent);
}

@media (prefers-reduced-motion: reduce) {
  .recent-empty-cta {
    transition: none;
  }
}
</style>
