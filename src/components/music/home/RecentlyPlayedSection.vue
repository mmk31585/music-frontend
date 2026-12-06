<template>
  <SectionShell
    :title="$t('home.recently_played')"
    :state="section.state"
    :error-message="section.error"
    :is-refreshing="section.isRefreshing"
    @retry="section.fetch"
  >
    <template v-if="guestMode">
      <div v-if="resolvedTracks.length > 0" class="flex gap-3 overflow-x-auto scrollbar-hide pb-3 scroll-snap-x">
        <TrackCard
          v-for="track in resolvedTracks"
          :key="track.id"
          :item="track"
          :is-playing="isPlaying(track.id)"
          :delay="index * 80"
          :unavailable="unavailableTracks.has(track.id as string)"
          @play="onPlay"
        />
      </div>
      <div v-else class="text-center py-8">
        <p class="text-muted text-sm">{{ $t('home.recent_empty') }}</p>
      </div>
    </template>

    <template v-else>
      <div v-if="section.state === 'success' || section.state === 'stale'">
        <div class="flex gap-3 overflow-x-auto scrollbar-hide pb-3 scroll-snap-x">
          <TrackCard
            v-for="item in section.items"
            :key="item.id"
            :item="item"
            :is-playing="isPlaying(item.id)"
            :delay="index * 80"
            @play="onPlay"
          />
        </div>
      </div>
    </template>
  </SectionShell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import { useHome } from '@/composables/home/useHome'
import { usePlayer } from '@/composables/player/usePlayer'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { useGuestHistoryStore } from '@/stores/guest-history'
import { useUserAuthStore } from '@/stores/user-auth'

import SectionShell from './SectionShell.vue'
import TrackCard from './TrackCard.vue'

const { sections } = useHome()
const player = usePlayer()
const auth = useUserAuthStore()
const guestHistory = useGuestHistoryStore()
const tracksApi = useTracksApi()

const section = computed(() => sections.value.recently_played)
const guestMode = computed(() => !auth.isAuthenticated)

const unavailableTracks = ref<Set<string>>(new Set())
const resolvedTracks = ref<Array<{ [key: string]: unknown; id: number | string; }>>([])

const isPlaying = (id: number | string) => {
  return player.currentTrack.value?.id === id
}

function onPlay(item: unknown) {
  void player.playTrack(item as never)
}

onMounted(async () => {
  if (guestMode.value) {
    const ids = guestHistory.sortedIds
    if (ids.length > 0) {
      try {
        const response = await tracksApi.lookupTracks({
          track_ids: ids,
        })
        if (response.tracks) {
          resolvedTracks.value = response.tracks
          response.not_found.forEach((id) => unavailableTracks.value.add(id))
        }
      } catch {
        // Silent fail - guest history best-effort
      }
    }
  }
})
</script>
