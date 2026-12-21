<template>
  <div
    class="group hover:bg-surface-active grid grid-cols-[44px_1fr_auto] items-center gap-2.5 rounded-xl px-2 py-2.5 transition-colors duration-200 sm:grid-cols-[48px_1fr_auto] sm:gap-4 sm:px-3"
    :class="isCurrent ? 'bg-surface-active shadow-[inset_3px_0_0_var(--accent)]' : ''"
    @contextmenu.prevent="openContextMenu"
  >
    <button
      type="button"
      class="bg-surface-active text-primary hover:bg-accent relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl transition-colors transition-transform duration-200 hover:scale-105 hover:text-black disabled:cursor-wait disabled:opacity-70"
      :disabled="loadingThisTrack"
      @click="handlePlay"
    >
      <CoverImage
        v-if="coverUrl"
        :src="coverUrl"
        :alt="title"
        container-class="absolute inset-0 h-full w-full"
        img-class="object-cover opacity-60 transition group-hover:opacity-35"
        @error="onImgError"
      />

      <span class="relative z-10 flex items-center justify-center">
        <Loader2 aria-hidden="true" v-if="loadingThisTrack" class="animate-spin text-sm" />

        <span
          v-else-if="isCurrent && player.isPlaying.value"
          class="flex h-4 items-end gap-0.5"
          aria-label="Playing"
        >
          <span class="eq-bar h-2" />
          <span class="eq-bar animation-delay-150 h-4" />
          <span class="eq-bar animation-delay-300 h-3" />
        </span>

        <i aria-hidden="true" v-else :class="buttonIcon" class="text-sm" />
      </span>
    </button>

    <div class="min-w-0">
      <RouterLink
        :to="`/track/${trackId}`"
        class="truncate text-sm font-semibold transition hover:underline"
        :class="isCurrent ? 'text-accent' : 'text-primary'"
        @click.stop
      >
        <bdi>{{ title }}</bdi>
      </RouterLink>

      <div class="text-secondary mt-0.5 truncate text-xs">
        <bdi>{{ artistName }}</bdi>
      </div>
    </div>

    <div class="text-secondary flex items-center gap-4 text-xs">
      <span v-if="durationLabel" class="tabular-nums">
        {{ durationLabel }}
      </span>

      <button
        type="button"
        aria-label="More options"
        class="text-secondary hover:bg-surface-active hover:text-primary hidden rounded-full p-2 transition group-hover:block"
        @click.stop="openContextMenu"
      >
        <MoreHorizontal aria-hidden="true" class="" />
      </button>
    </div>
  </div>

  <ContextMenu
    v-model:visible="menuVisible"
    :sections="menuSections"
    :position="{ x: menuX, y: menuY }"
  />
</template>

<script setup lang="ts">
import { Loader2, MoreHorizontal } from 'lucide-vue-next'
import { computed, inject, ref } from 'vue'
import { useRouter } from 'vue-router'

import type { ContextMenuSection } from '@/types/context-menu'

import ContextMenu from '@/components/common/ContextMenu.vue'
import CoverImage from '@/components/common/CoverImage.vue'
import { usePlayer } from '@/composables/player'
import { buildPlaybackTrack, mapToPlaybackTracks } from '@/factories/playbackTrack'
import { onImgError } from '@/utils/helpers'

interface TrackRowTrack {
  album?: null | {
    cover_url?: null | string
    coverUrl?: null | string
    id?: number | string
    title?: null | string
  }
  album_id?: null | number | string
  album_title?: null | string
  albumTitle?: null | string
  artist?: null | { name?: null | string }
  artist_id?: null | number | string
  artist_name?: null | string
  artistName?: null | string
  artists?: null | { name?: null | string }[]
  audio_url?: null | string
  cover?: null | string
  cover_url?: null | string
  coverUrl?: null | string
  duration?: null | number
  duration_seconds?: null | number
  durationSeconds?: null | number
  id: number | string
  streamUrl?: null | string
  title?: null | string
}

const props = defineProps<{
  index?: number
  queue?: TrackRowTrack[]
  track: TrackRowTrack
}>()

const player = usePlayer()

const title = computed(() => props.track.title || 'Untitled')

const artistName = computed(() => {
  return (
    props.track.artistName ||
    props.track.artist_name ||
    props.track.artist?.name ||
    (Array.isArray(props.track.artists) && props.track.artists[0]?.name) ||
    props.track.artist ||
    'Unknown artist'
  )
})

const coverUrl = computed(() => {
  return (
    props.track.coverUrl ||
    props.track.cover_url ||
    props.track.cover ||
    props.track.album?.coverUrl ||
    props.track.album?.cover_url ||
    null
  )
})

const durationSeconds = computed(() => {
  return props.track.durationSeconds ?? props.track.duration_seconds ?? props.track.duration ?? null
})

const durationLabel = computed(() => {
  const total = Number(durationSeconds.value)
  if (Number.isFinite!(total) || total <= 0) return ''

  const minutes = Math.floor(total / 60)
  const seconds = Math.floor(total % 60)

  return `${minutes}:${String(seconds).padStart(2, '0')}`
})

const trackId = computed(() => String(props.track.id))

const isCurrent = computed(() => player.currentTrack.value?.id === trackId.value)

const loadingThisTrack = computed(() => {
  return isCurrent.value && (player.isLoadingTrack.value || player.isBuffering.value)
})

const router = useRouter()

const menuVisible = ref(false)
const menuX = ref(0)
const menuY = ref(0)

const openRadioFromTrack = inject<(trackId: string, seedLabel?: string) => void>(
  'openRadio',
  () => {},
)

const queueTrackInput = () => ({
  album_title:
    props.track.albumTitle || props.track.album_title || props.track.album?.title || null,
  artist_name: String(artistName.value),
  audio_url: props.track.audio_url || props.track.streamUrl || null,
  cover_url: coverUrl.value,
  duration_seconds: durationSeconds.value,
  id: trackId.value,
  title: title.value,
})

const menuSections = computed<ContextMenuSection[]>(() => [
  {
    id: 'playback',
    items: [
      {
        action: () => handlePlay(),
        icon: 'Play',
        id: 'play-now',
        label: 'Play Now',
      },
      {
        action: () => player.playNextInQueue(buildPlaybackTrack(queueTrackInput())),
        icon: 'SkipForward',
        id: 'play-next',
        label: 'Play Next',
      },
      {
        action: () => player.addToQueue(buildPlaybackTrack(queueTrackInput())),
        icon: 'ListMusic',
        id: 'add-to-queue',
        label: 'Add to Queue',
      },
      {
        action: () => {
          openRadioFromTrack(trackId.value, `${title.value} • ${artistName.value}`)
        },
        icon: 'Radio',
        id: 'start-radio',
        label: 'Start Radio',
        separator: true,
      },
    ],
    label: 'PLAYBACK',
  },
  {
    id: 'navigate',
    items: [
      {
        action: () => router.push(`/track/${trackId.value}`),
        icon: 'Music2',
        id: 'go-to-track',
        label: 'Go to Track',
        separator: true,
      },
      {
        action: () => {
          const artistId = props.track.artist_id
          if (artistId) router.push(`/artist/${artistId}`)
        },
        hidden: !props.track.artist_id,
        icon: 'UserRound',
        id: 'go-to-artist',
        label: 'Go to Artist',
      },
      {
        action: () => {
          const albumId = props.track.album?.id || props.track.album_id
          if (albumId) router.push(`/album/${albumId}`)
        },
        icon: 'Disc3',
        id: 'go-to-album',
        label: 'Go to Album',
      },
    ],
    label: 'GO TO',
  },
])

function openContextMenu(e: MouseEvent) {
  menuX.value = e.clientX
  menuY.value = e.clientY
  menuVisible.value = true
}

const buttonIcon = computed(() => {
  if (isCurrent.value && player.isPlaying.value) return 'pi pi-pause'
  return 'pi pi-play'
})

async function handlePlay() {
  if (!isCurrent.value && props.queue && props.queue.length > 0) {
    const startIdx = typeof props.index === 'number' && props.index >= 0 ? props.index : 0
    const normalizedQueue = props.queue.map((q) => ({
      album_id: q.album_id ?? q.album?.id ?? null,
      album_title: q.albumTitle || q.album_title || q.album?.title || null,
      artist_id: q.artist_id ?? null,
      artist_name: q.artistName || q.artist_name || q.artist?.name || q.artists?.[0]?.name || null,
      audio_url: q.audio_url || q.streamUrl || null,
      cover_url: q.coverUrl || q.cover_url || q.cover || q.album?.coverUrl || q.album?.cover_url || null,
      duration_seconds: q.durationSeconds ?? q.duration_seconds ?? q.duration ?? null,
      id: q.id,
      title: q.title ?? null,
    }))
    await player.setQueueAndPlay(mapToPlaybackTracks(normalizedQueue), startIdx)
    return
  }

  await player.toggleTrack(
    buildPlaybackTrack({
      album_title:
        props.track.albumTitle || props.track.album_title || props.track.album?.title || null,
      artist_name: String(artistName.value),
      audio_url: props.track.audio_url || props.track.streamUrl || null,
      cover_url: coverUrl.value,
      duration_seconds: durationSeconds.value,
      id: trackId.value,
      title: title.value,
    }),
  )
}
</script>

<style scoped>
.eq-bar {
  width: 3px;
  border-radius: 999px;
  background: currentColor;
  animation: equalizer 850ms ease-in-out infinite alternate;
  will-change: transform, opacity;
}

.animation-delay-150 {
  animation-delay: 150ms;
}

.animation-delay-300 {
  animation-delay: 300ms;
}

@keyframes equalizer {
  from {
    transform: scaleY(0.45);
    opacity: 0.6;
  }
  to {
    transform: scaleY(1);
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .eq-bar {
    animation: none !important;
  }
}
</style>
