<template>
  <SectionShell
    section-id="home-new-releases"
    :title="$t('home.new_releases')"
    :subtitle="$t('home.new_releases_subtitle')"
    :state="section.state"
    :error-message="section.error"
    :is-refreshing="section.isRefreshing"
    :has-content="section.items.length > 0"
    :empty-message="$t('home.empty_section')"
    see-all-route="/recommendations/recent"
    @retry="section.retry"
  >
    <HomeTrackShelf>
      <TrackCard
        v-for="(item, index) in displayItems"
        :key="item.id"
        :item="item"
        :badge="index < 2 ? $t('home.new_badge') : undefined"
        :eager="eagerFirstShelf"
        :fetchpriority="eagerFirstShelf && index < 4 ? 'high' : undefined"
        :is-playing="isCurrent(item.id)"
        :is-audio-playing="isAudioPlaying"
        :delay="index * 55"
        @play="onPlay(item)"
      />
    </HomeTrackShelf>
  </SectionShell>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { HomeSectionItem } from '@/services/api/home/types'

import { filterExcludedTracks, playHomeTrack, useHome } from '@/composables/home/useHome'
import { usePlayer } from '@/composables/player/usePlayer'

import HomeTrackShelf from './HomeTrackShelf.vue'
import SectionShell from './SectionShell.vue'
import TrackCard from './TrackCard.vue'

const props = withDefaults(
  defineProps<{
    eagerFirstShelf?: boolean
    excludeIds?: string[]
  }>(),
  {
    eagerFirstShelf: false,
    excludeIds: () => [],
  },
)

const { sections } = useHome()
const player = usePlayer()

const section = computed(() => sections.value.new_releases!)
const displayItems = computed(() =>
  filterExcludedTracks(section.value.items, props.excludeIds).slice(0, 10),
)
const isAudioPlaying = computed(() => Boolean(player.isPlaying.value))

const isCurrent = (id: number | string) => {
  return player.currentTrack.value?.id === String(id)
}

function onPlay(item: HomeSectionItem) {
  playHomeTrack(player, item, section.value.items)
}
</script>
