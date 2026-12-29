<template>
  <SectionShell
    section-id="home-popular"
    :title="$t('home.popular')"
    :subtitle="$t('home.popular_subtitle')"
    :state="section.state"
    :error-message="section.error"
    :is-refreshing="section.isRefreshing"
    :has-content="section.items.length > 0"
    :hide-when-empty="true"
    :empty-message="$t('home.empty_section')"
    see-all-route="/recommendations/popular"
    @retry="section.retry"
  >
    <HomeTrackShelf>
      <TrackCard
        v-for="(item, index) in displayItems"
        :key="item.id"
        :item="item"
        :rank="index + 1"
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
    excludeIds?: string[]
  }>(),
  {
    excludeIds: () => [],
  },
)

const { sections } = useHome()
const player = usePlayer()

const section = computed(() => sections.value.popular!)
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
