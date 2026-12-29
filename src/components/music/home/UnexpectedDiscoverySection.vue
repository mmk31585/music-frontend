<template>
  <SectionShell
    section-id="home-unexpected"
    title="خارج از سلیقه معمول"
    subtitle="موسیقی‌های تصادفی و متفاوت برای کشف تجربه‌های تازه"
    :state="state"
    :error-message="errorMessage"
    :is-refreshing="isRefreshing"
    :has-content="displayItems.length > 0"
    :hide-when-empty="true"
    @retry="() => fetchRandom(true)"
  >
    <template #leading>
      <div class="unexpected-badge flex h-8 w-8 shrink-0 items-center justify-center rounded-xl">
        <Shuffle class="h-4 w-4" aria-hidden="true" />
      </div>
    </template>

    <template #actions>
      <button
        type="button"
        class="shuffle-refresh-btn inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-all duration-200 disabled:opacity-50"
        :disabled="isRefreshing"
        aria-label="دریافت پیشنهادهای تصادفی جدید"
        @click="() => fetchRandom(true)"
      >
        <RefreshCw
          class="h-3.5 w-3.5 shrink-0"
          :class="{ 'animate-spin': isRefreshing }"
          aria-hidden="true"
        />
        <span>تغییر</span>
      </button>
    </template>

    <HomeTrackShelf>
      <TrackCard
        v-for="(item, index) in displayItems"
        :key="item.id"
        :item="item"
        :is-playing="isCurrent(item.id)"
        :is-audio-playing="isAudioPlaying"
        :delay="index * 45"
        @play="onPlay(item)"
      />
    </HomeTrackShelf>
  </SectionShell>
</template>

<script setup lang="ts">
import { RefreshCw, Shuffle } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'

import type { HomeSectionItem } from '@/services/api/home/types'
import type { HomeSectionState } from '@/stores/home'

import { playHomeTrack, useHome } from '@/composables/home/useHome'
import { usePlayer } from '@/composables/player/usePlayer'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { normalizeTrackCard } from '@/services/api/home/types'

import HomeTrackShelf from './HomeTrackShelf.vue'
import SectionShell from './SectionShell.vue'
import TrackCard from './TrackCard.vue'

const { personalizedSections, sections } = useHome()
const player = usePlayer()
const tracksApi = useTracksApi()

const items = ref<HomeSectionItem[]>([])
const state = ref<HomeSectionState>('loading')
const errorMessage = ref<null | string>(null)
const isRefreshing = ref(false)

const displayItems = computed(() => items.value.slice(0, 10))
const isAudioPlaying = computed(() => Boolean(player.isPlaying.value))

const isCurrent = (id: number | string) => player.currentTrack.value?.id === String(id)

function collectKnownIds(): Set<string> {
  const known = new Set<string>()
  const recent = sections.value.recently_played?.items ?? []
  const featured = sections.value.featured?.items ?? []
  const popular = sections.value.popular?.items ?? []
  const newReleases = sections.value.new_releases?.items ?? []

  for (const list of [recent, featured, popular, newReleases]) {
    for (const item of list) {
      if (item?.id != null) known.add(String(item.id))
    }
  }
  for (const sec of personalizedSections.value) {
    for (const item of sec.items) {
      if (item?.id != null) known.add(String(item.id))
    }
  }
  return known
}

function shuffleArray<T>(list: T[]): T[] {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = copy[i]!
    copy[i] = copy[j]!
    copy[j] = tmp
  }
  return copy
}

async function fetchRandom(isManualRefresh = false): Promise<void> {
  if (isManualRefresh && items.value.length > 0) {
    isRefreshing.value = true
  } else {
    state.value = 'loading'
  }
  errorMessage.value = null

  try {
    const raw = await tracksApi.getRandomTracks({ limit: 24 })
    const rawList = Array.isArray(raw) ? raw : []
    const normalized = rawList
      .filter((t) => Boolean(t?.id && t?.title))
      .map((t) => {
        const record = t as unknown as Record<string, unknown>
        return normalizeTrackCard(
          {
            album_id: (record.album_id as null | string) ?? null,
            album_title: (record.album_title as null | string) ?? null,
            artist_id: (record.artist_id as null | string) ?? null,
            artist_name: (record.artist_name as null | string) ?? null,
            audio_url: (record.audio_url as null | string) ?? null,
            cover_large: (record.cover_large as null | string) ?? null,
            cover_medium: (record.cover_medium as null | string) ?? null,
            cover_small: (record.cover_small as null | string) ?? null,
            cover_url: (record.cover_url as null | string) ?? null,
            coverUrl: (record.coverUrl as null | string) ?? null,
            duration_seconds: Number(record.duration_seconds ?? 0),
            id: String(t.id),
            image_url: (record.image_url as null | string) ?? null,
            imageUrl: (record.imageUrl as null | string) ?? null,
            thumbnail: (record.thumbnail as null | string) ?? null,
            title: String(t.title),
            track_cover_url: (record.track_cover_url as null | string) ?? null,
          },
          { assumePlayable: true, sourceSection: 'unexpected_random' },
        )
      })

    // Prefer tracks OUTSIDE the user's known taste / recently played / other shelves
    const knownIds = collectKnownIds()
    const previousIds = new Set(items.value.map((i) => String(i.id)))
    const outsideTaste = normalized.filter(
      (item) => !knownIds.has(String(item.id)) && (!isManualRefresh || !previousIds.has(String(item.id))),
    )
    const fallbackPool = normalized.filter((item) => !knownIds.has(String(item.id)))
    const chosen =
      outsideTaste.length >= 4
        ? outsideTaste
        : fallbackPool.length >= 4
          ? fallbackPool
          : normalized

    items.value = shuffleArray(chosen)
    state.value = items.value.length > 0 ? 'success' : 'empty'
  } catch {
    if (items.value.length > 0) {
      state.value = 'stale'
    } else {
      errorMessage.value = 'دریافت موسیقی‌های تصادفی ناموفق بود'
      state.value = 'error'
    }
  } finally {
    isRefreshing.value = false
  }
}

function onPlay(item: HomeSectionItem): void {
  playHomeTrack(player, item, items.value)
}

onMounted(() => {
  void fetchRandom(false)
})
</script>

<style scoped>
.unexpected-badge {
  background: color-mix(in srgb, #f59e0b 16%, transparent);
  color: #f59e0b;
}

.shuffle-refresh-btn {
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.04);
  color: var(--c-on-surface, rgba(255, 255, 255, 0.88));
}

.shuffle-refresh-btn:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--c-primary, #2dd4bf) 45%, transparent);
  background: color-mix(in srgb, var(--c-primary, #2dd4bf) 12%, transparent);
  color: var(--c-primary, #2dd4bf);
}
</style>
