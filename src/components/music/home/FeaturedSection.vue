<template>
  <SectionShell
    v-if="section.state !== 'empty'"
    :title="$t('home.featured')"
    :state="section.state"
    :error-message="section.error"
    :is-refreshing="section.isRefreshing"
    @retry="section.fetch"
  >
    <div v-if="section.state === 'success' || section.state === 'stale'">
      <div class="flex gap-3 overflow-x-auto scrollbar-hide pb-3 scroll-snap-x">
        <TrackCard
          v-for="item in section.items"
          :key="item.id"
          :item="item"
          :badge="$t('home.featured')"
          :is-playing="isPlaying(item.id)"
          :delay="index * 80"
          @play="onPlay"
        />
      </div>
    </div>
  </SectionShell>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { useHome } from '@/composables/home/useHome'
import { usePlayer } from '@/composables/player/usePlayer'

import SectionShell from './SectionShell.vue'
import TrackCard from './TrackCard.vue'

const { sections } = useHome()
const player = usePlayer()

const section = computed(() => sections.value.featured)

const isPlaying = (id: number | string) => {
  return player.currentTrack.value?.id === id
}

function onPlay(item: unknown) {
  void player.playTrack(item as never)
}
</script>
