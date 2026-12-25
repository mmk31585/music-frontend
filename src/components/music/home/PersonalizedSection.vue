<template>
  <TransitionGroup
    v-if="showSections"
    name="personalized-shelf"
    tag="div"
    class="space-y-2"
  >
    <SectionShell
      v-for="(recSection, sectionIndex) in personalizedSections"
      :key="recSection.id"
      :section-id="`home-rec-${recSection.id}`"
      :eyebrow="sectionIndex === 0 ? $t('home.personalized_eyebrow') : undefined"
      :title="recSection.title"
      :subtitle="recSection.subtitle || undefined"
      state="success"
      :has-content="recSection.items.length > 0"
      :see-all-route="
        recSection.id === 'for_you'
          ? '/recommendations/for-you'
          : recSection.id === 'discover_weekly'
            ? '/recommendations/discover-weekly'
            : undefined
      "
      hide-when-empty
    >
      <template v-if="recSection.seedTrack?.cover_url" #leading>
        <img
          :src="recSection.seedTrack.cover_url"
          :alt="recSection.seedTrack.title"
          class="h-8 w-8 shrink-0 rounded-lg object-cover ring-1 ring-white/10"
          loading="lazy"
        />
      </template>

      <HomeTrackShelf>
        <TrackCard
          v-for="(item, index) in recSection.items.slice(0, 10)"
          :key="`${recSection.id}-${item.id}`"
          :item="item"
          :is-playing="isCurrent(item.id)"
          :is-audio-playing="isAudioPlaying"
          :delay="index * 50"
          @play="onPlay(item, recSection.items)"
        />
      </HomeTrackShelf>
    </SectionShell>
  </TransitionGroup>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { HomeSectionItem } from '@/services/api/home/types'

import { playHomeTrack, useHome } from '@/composables/home/useHome'
import { usePlayer } from '@/composables/player/usePlayer'
import { useUserAuthStore } from '@/stores/user-auth'

import HomeTrackShelf from './HomeTrackShelf.vue'
import SectionShell from './SectionShell.vue'
import TrackCard from './TrackCard.vue'

const { personalizedSections } = useHome()
const auth = useUserAuthStore()
const player = usePlayer()

const showSections = computed(
  () => auth.isAuthenticated && !auth.isGuest && personalizedSections.value.length > 0,
)
const isAudioPlaying = computed(() => Boolean(player.isPlaying.value))

const isCurrent = (id: number | string) => {
  return player.currentTrack.value?.id === String(id)
}

function onPlay(item: HomeSectionItem, queue: HomeSectionItem[]) {
  playHomeTrack(player, item, queue)
}
</script>

<style scoped>
.personalized-shelf-enter-active,
.personalized-shelf-leave-active {
  transition:
    opacity 320ms cubic-bezier(0.16, 1, 0.3, 1),
    transform 320ms cubic-bezier(0.16, 1, 0.3, 1);
}

.personalized-shelf-enter-from,
.personalized-shelf-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

@media (prefers-reduced-motion: reduce) {
  .personalized-shelf-enter-active,
  .personalized-shelf-leave-active {
    transition: none;
  }
  .personalized-shelf-enter-from,
  .personalized-shelf-leave-to {
    opacity: 1;
    transform: none;
  }
}
</style>
