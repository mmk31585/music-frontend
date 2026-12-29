<template>
  <TransitionGroup
    v-if="showSections"
    name="personalized-shelf"
    tag="div"
    class="space-y-2"
  >
    <SectionShell
      v-for="(recSection, sectionIndex) in displaySections"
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
          : '/recommendations'
      "
      hide-when-empty
    >
      <template v-if="recSection.seedTrack?.cover_url" #leading>
        <div class="seed-cover h-8 w-8 shrink-0 overflow-hidden rounded-lg ring-1 ring-white/10">
          <img
            v-if="!failedSeedCovers.has(String(recSection.seedTrack.id))"
            :src="recSection.seedTrack.cover_url"
            :alt="recSection.seedTrack.title"
            class="h-full w-full object-cover"
            loading="lazy"
            @error="markSeedCoverFailed(recSection.seedTrack.id)"
          />
          <ArtworkFallback
            v-else
            :label="recSection.seedTrack.title"
            variant="track"
            size="xs"
          />
        </div>
      </template>

      <template v-if="sectionIndex === 0" #actions>
        <button
          type="button"
          class="refresh-suggestions-chip inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-[transform,opacity,background-color,border-color,color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.97] disabled:cursor-wait disabled:opacity-70"
          :disabled="personalizedLoading"
          :aria-busy="personalizedLoading"
          :aria-label="$t('home.refresh_suggestions_aria')"
          @click="onRefreshSuggestions"
        >
          <RefreshCw
            class="h-3.5 w-3.5 shrink-0"
            :class="{ 'animate-spin': personalizedLoading }"
            aria-hidden="true"
          />
          <span>{{ $t('home.refresh_suggestions') }}</span>
        </button>
      </template>

      <div
        class="shelf-crossfade"
        :class="{ 'is-refreshing': personalizedLoading }"
      >
        <HomeTrackShelf>
          <TrackCard
            v-for="(item, index) in recSection.items.slice(0, 10)"
            :key="`${recSection.id}-${item.id}`"
            :item="item"
            :reason="getReasonLabel(item, recSection)"
            :is-playing="isCurrent(item.id)"
            :is-audio-playing="isAudioPlaying"
            :delay="index * 40"
            @play="onPlay(item, recSection.items)"
          />
        </HomeTrackShelf>
      </div>
    </SectionShell>
  </TransitionGroup>
</template>

<script setup lang="ts">
import { RefreshCw } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import type { HomeSectionItem } from '@/services/api/home/types'

import ArtworkFallback from '@/components/common/ArtworkFallback.vue'
import {
  filterExcludedTracks,
  type LocalizedHomeFeedSection,
  playHomeTrack,
  useHome,
} from '@/composables/home/useHome'
import { usePlayer } from '@/composables/player/usePlayer'
import { resolveRecommendationReason } from '@/utils/recommendationReason'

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

const { locale, t } = useI18n()
const { personalizedLoading, personalizedSections, refreshPersonalized } = useHome()
const player = usePlayer()

const failedSeedCovers = ref<Set<string>>(new Set())

const displaySections = computed<LocalizedHomeFeedSection[]>(() =>
  personalizedSections.value.map((section) => ({
    ...section,
    items: filterExcludedTracks(section.items, props.excludeIds),
  })),
)

const showSections = computed(() => displaySections.value.length > 0)
const isAudioPlaying = computed(() => Boolean(player.isPlaying.value))

const isCurrent = (id: number | string) => {
  return player.currentTrack.value?.id === String(id)
}

function getReasonLabel(item: HomeSectionItem, section: LocalizedHomeFeedSection): string {
  const itemReason = resolveRecommendationReason(
    {
      reason: item.reason,
      reason_code: item.reason_code,
      reasonCode: item.reasonCode,
      title_fa: item.title_fa,
      titleFa: item.titleFa,
    },
    locale.value,
    t,
  )
  if (itemReason) return itemReason

  return resolveRecommendationReason(
    {
      reason: section.reason,
      reason_code: section.reason_code,
      reasonCode: section.reasonCode,
      title_fa: section.title_fa,
      titleFa: section.titleFa,
    },
    locale.value,
    t,
  )
}

function markSeedCoverFailed(id: number | string) {
  const next = new Set(failedSeedCovers.value)
  next.add(String(id))
  failedSeedCovers.value = next
}

function onPlay(item: HomeSectionItem, queue: HomeSectionItem[]) {
  playHomeTrack(player, item, queue)
}

function onRefreshSuggestions() {
  if (personalizedLoading.value) return
  void refreshPersonalized()
}
</script>

<style scoped>
.refresh-suggestions-chip {
  border: 1px solid color-mix(in srgb, var(--c-primary, var(--accent, #2dd4bf)) 28%, rgba(255, 255, 255, 0.1));
  background: color-mix(in srgb, var(--c-primary, var(--accent, #2dd4bf)) 10%, rgba(13, 15, 20, 0.72));
  color: color-mix(in srgb, var(--c-primary, var(--accent, #2dd4bf)) 92%, #fff);
}

.refresh-suggestions-chip:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--c-primary, var(--accent, #2dd4bf)) 55%, transparent);
  background: color-mix(in srgb, var(--c-primary, var(--accent, #2dd4bf)) 18%, rgba(13, 15, 20, 0.85));
}

.refresh-suggestions-chip:focus-visible {
  outline-color: var(--c-primary, var(--accent, #2dd4bf));
}

/* Smooth crossfade without changing container height (zero layout jump) */
.shelf-crossfade {
  opacity: 1;
  transition: opacity 280ms cubic-bezier(0.16, 1, 0.3, 1);
}

.shelf-crossfade.is-refreshing {
  opacity: 0.55;
  pointer-events: none;
}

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
  .refresh-suggestions-chip,
  .shelf-crossfade,
  .personalized-shelf-enter-active,
  .personalized-shelf-leave-active {
    transition: none;
  }
  .personalized-shelf-enter-from,
  .personalized-shelf-leave-to {
    opacity: 1;
    transform: none;
  }
  .animate-spin {
    animation: none;
  }
}
</style>
