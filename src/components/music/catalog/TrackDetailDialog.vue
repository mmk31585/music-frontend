<template>
  <Dialog
    :visible="visible"
    modal
    :draggable="false"
    :style="{ maxWidth: '480px', width: '92vw' }"
    :pt="{
      root: 'border-none',
      mask: 'surface-card',
      header: 'border-b border-white/5 p-0',
      title: 'text-white text-sm font-bold',
      content: 'p-0',
    }"
    @update:visible="emit('update:visible', $event)"
  >
    <template #header>
      <div class="flex items-center gap-2 px-1" />
    </template>

    <div class="flex flex-col">
      <!-- Cover art header -->
      <div class="relative h-48 w-full overflow-hidden bg-white/4">
        <img
          v-if="coverUrl"
          :src="coverUrl"
          :alt="title"
          class="h-full w-full object-cover"
          @error="onImgError"
        />
        <div v-else class="flex h-full items-center justify-center">
          <Disc3 aria-hidden="true" class="text-4xl text-slate-500" />
        </div>

        <!-- Dark gradient overlay for text readability -->
        <div
          class="from-surface-base via-surface-base/60 absolute inset-0 bg-linear-to-t to-transparent"
        />

        <!-- Track info overlaying cover -->
        <div class="absolute right-5 bottom-4 left-5">
          <h2 class="text-xl font-black text-white drop-shadow-lg">{{ title }}</h2>
          <p v-if="artistName" class="mt-1 text-sm font-medium text-white/80 drop-shadow-md">
            {{ artistName }}
          </p>
        </div>
      </div>

      <!-- Body -->
      <div class="flex flex-col gap-5 p-5">
        <!-- Album + Duration + Explicit -->
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/50">
          <RouterLink
            v-if="albumId && albumTitle"
            :to="`/album/${albumId}`"
            class="flex items-center gap-1.5 font-medium text-white/60 transition hover:text-white"
            @click="emit('update:visible', false)"
          >
            <Book aria-hidden="true" class="text-[10px]" />
            {{ albumTitle }}
          </RouterLink>

          <span v-if="durationSeconds" class="tabular-nums">
            <Clock aria-hidden="true" class="mr-1 text-[10px]" />
            {{ formatDuration(durationSeconds) }}
          </span>

          <span
            v-if="explicit"
            class="inline-flex h-4 w-4 items-center justify-center rounded bg-white/15 text-[9px] font-bold tracking-wide text-white"
            >E</span
          >

          <span v-if="playCount && playCount > 0" class="text-white/40">
            {{ formatCount(playCount) }} plays
          </span>
        </div>

        <!-- Genres -->
        <div v-if="genres.length > 0" class="flex flex-wrap gap-1.5">
          <span
            v-for="g in genres"
            :key="g.id ?? g.name"
            class="rounded-full border border-white/10 bg-white/6 px-2.5 py-0.5 text-[11px] font-medium text-slate-300"
          >
            {{ g.name || g.id || '' }}
          </span>
        </div>

        <!-- Divider -->
        <div class="border-t border-white/6" />

        <!-- Action buttons -->
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="glow-green bg-spotify hover:bg-spotify-hover inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold text-black transition"
            :class="{ 'bg-white/20! text-white! shadow-none!': isCurrentTrack }"
            @click="handlePlay"
          >
            <component
              :is="isCurrentTrack && player.isPlaying.value ? Pause : Play"
              aria-hidden="true"
            />
            {{ isCurrentTrack && player.isPlaying.value ? 'Pause' : 'Play' }}
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/4 px-4 py-2 text-sm font-bold text-white/80 transition hover:border-white/30 hover:bg-white/8 hover:text-white"
            @click="addToQueue"
          >
            <List aria-hidden="true" class="text-xs" />
            Queue
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/3 px-4 py-2 text-sm font-bold transition"
            :class="
              liked
                ? 'border-spotify/30 text-spotify'
                : 'text-white/60 hover:bg-white/8 hover:text-white'
            "
            @click="emit('toggle-like')"
          >
            <component :is="liked ? Heart : Heart" aria-hidden="true" />
            {{ liked ? 'Liked' : 'Like' }}
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/3 px-4 py-2 text-sm font-bold text-white/60 transition hover:bg-white/8 hover:text-white"
            @click="shareTrack"
          >
            <Share2 aria-hidden="true" class="" />
            Share
          </button>
        </div>

        <!-- Quick links -->
        <div class="flex items-center gap-4 text-xs text-white/40">
          <RouterLink
            v-if="artistId"
            :to="`/artist/${artistId}`"
            class="flex items-center gap-1 transition hover:text-white"
            @click="emit('update:visible', false)"
          >
            <User aria-hidden="true" class="" />
            View artist
          </RouterLink>
          <RouterLink
            v-if="albumId"
            :to="`/album/${albumId}`"
            class="flex items-center gap-1 transition hover:text-white"
            @click="emit('update:visible', false)"
          >
            <Book aria-hidden="true" class="" />
            View album
          </RouterLink>
        </div>
      </div>
    </div>
  </Dialog>
</template>

<script setup lang="ts">
import { Book, Clock, Disc3, Heart, List, Pause, Play, Share2, User } from 'lucide-vue-next'
import { computed } from 'vue'

import { usePlayer } from '@/composables/player'
import { useSocialShare } from '@/composables/social'
import { buildPlaybackTrack } from '@/factories/playbackTrack'
import { formatDuration } from '@/utils/format'
import { onImgError } from '@/utils/helpers'

interface GenreItem {
  [key: string]: unknown
  id?: number | string
  name?: string
}

const props = withDefaults(
  defineProps<{
    albumId?: null | number | string
    albumTitle?: null | string
    artistId?: null | number | string
    artistName?: null | string
    coverUrl?: null | string
    durationSeconds?: null | number
    explicit?: boolean
    genres?: GenreItem[]
    liked?: boolean
    playCount?: null | number
    title: string
    trackId: string
    visible: boolean
  }>(),
  {
    genres: () => [],
  },
)

const emit = defineEmits<{
  'toggle-like': []
  'update:visible': [value: boolean]
}>()

const player = usePlayer()
const { copyLink } = useSocialShare()

const isCurrentTrack = computed(() => player.currentTrack.value?.id === props.trackId)

function addToQueue() {
  const pb = buildPlaybackTrack({
    album_title: props.albumTitle || null,
    artist_name: props.artistName || 'Unknown',
    cover_url: props.coverUrl || null,
    duration_seconds: props.durationSeconds ?? null,
    id: props.trackId,
    title: props.title,
  })
  player.updateQueue([...player.queue.value, pb])
  emit('update:visible', false)
}

function formatCount(count?: null | number): string {
  if (!count) return '0'
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`
  return String(count)
}

function handlePlay() {
  const pb = buildPlaybackTrack({
    album_title: props.albumTitle || null,
    artist_name: props.artistName || 'Unknown',
    cover_url: props.coverUrl || null,
    duration_seconds: props.durationSeconds ?? null,
    id: props.trackId,
    title: props.title,
  })
  if (isCurrentTrack.value && player.isPlaying.value) {
    player.pause()
  } else {
    player.playTrack(pb)
  }
  emit('update:visible', false)
}

function shareTrack() {
  copyLink({
    artistName: props.artistName,
    coverUrl: props.coverUrl,
    id: props.trackId,
    title: props.title,
    type: 'track',
  })
}
</script>
