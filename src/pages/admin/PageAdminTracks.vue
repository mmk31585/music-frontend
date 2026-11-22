<template>
  <div class="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="Catalog"
      title="Tracks"
      description="Create, edit, and delete tracks in the catalog."
    >
      <template #actions>
        <Button
          label="Enrich All"
          icon="pi pi-sync"
          size="small"
          severity="secondary"
          :loading="enrichingAll"
          class="rounded-xl! text-purple-400!"
          @click="handleEnrichAll"
        />
        <Button
          label="Add track"
          icon="pi pi-plus"
          size="small"
          class="rounded-xl! bg-emerald-500! px-4! text-black! hover:bg-emerald-400!"
          @click="openCreate"
        />
      </template>
    </AdminSectionHeader>

    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex flex-wrap items-center gap-3">
        <span class="text-sm text-slate-500 tabular-nums">
          {{ filteredTracks.length }} track{{ filteredTracks.length !== 1 ? 's' : '' }}
        </span>

        <div class="hidden h-4 w-px bg-white/10 sm:block" />

        <InputText
          v-model="searchQuery"
          placeholder="Search tracks, artists, albums, genres..."
          aria-label="Search tracks"
          class="h-9! w-full! rounded-lg! border-white/8! bg-white/3! text-sm! text-white! placeholder:text-slate-600! sm:w-80!"
        />
      </div>

      <div class="flex items-center gap-2">
        <Button
          :icon="viewMode === 'table' ? 'pi pi-list' : 'pi pi-th-large'"
          text
          rounded
          size="small"
          class="text-slate-400!"
          v-tooltip.top="viewMode === 'table' ? 'Switch to cards' : 'Switch to table'"
          @click="viewMode = viewMode === 'table' ? 'card' : 'table'"
        />
      </div>
    </div>

    <div class="overflow-hidden rounded-2xl border border-white/6 bg-white/2">
      <div v-if="loading" class="divide-y divide-white/4">
        <div v-for="i in 6" :key="i" class="flex items-center gap-4 px-5 py-4">
          <div class="h-10 w-10 animate-pulse rounded-lg bg-white/6" />
          <div class="flex-1 space-y-2">
            <div class="h-4 w-40 animate-pulse rounded bg-white/6" />
            <div class="h-3 w-56 animate-pulse rounded bg-white/4" />
          </div>
          <div class="h-4 w-12 animate-pulse rounded bg-white/4" />
        </div>
      </div>

      <AdminEmptyState
        v-else-if="filteredTracks.length === 0 && !searchQuery"
        icon="pi pi-play-circle"
        title="No tracks yet"
        description="Upload your first track to get started."
      >
        <template #action>
          <Button
            label="Add track"
            icon="pi pi-plus"
            size="small"
            class="rounded-xl! bg-emerald-500! px-4! text-black! hover:bg-emerald-400!"
            @click="openCreate"
          />
        </template>
      </AdminEmptyState>

      <AdminEmptyState
        v-else-if="filteredTracks.length === 0 && searchQuery"
        icon="pi pi-search"
        title="No results found"
        :description="`No tracks matching &quot;${searchQuery}&quot;`"
      />

      <template v-else-if="viewMode === 'table'">
        <div class="overflow-x-auto">
          <table class="w-full min-w-225">
            <thead>
              <tr
                class="border-b border-white/6 text-left text-xs tracking-wider text-slate-500 uppercase"
              >
                <th class="px-5 py-3 font-medium">
                  <Play aria-hidden="true" class="text-xs" />
                </th>
                <th class="px-5 py-3 font-medium">Title</th>
                <th class="px-5 py-3 font-medium">Artists</th>
                <th class="hidden px-5 py-3 font-medium lg:table-cell">Album</th>
                <th class="hidden px-5 py-3 font-medium xl:table-cell">Genres</th>
                <th class="px-5 py-3 text-right font-medium">
                  <Clock aria-hidden="true" class="text-xs" />
                </th>
                <th class="px-5 py-3" />
              </tr>
            </thead>

            <tbody class="divide-y divide-white/4">
              <tr
                v-for="track in filteredTracks"
                :key="track.id"
                class="group transition-colors hover:bg-white/2"
              >
                <td class="px-5 py-3.5">
                  <button
                    type="button"
                    class="hover:bg-spotify/20 hover:text-spotify flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-transform disabled:opacity-30"
                    :disabled="isTrackLoading(track)"
                    :aria-label="'Play ' + track.title"
                    :title="isTrackPlaying(track) ? 'Now playing' : 'Play track'"
                    @click="handlePlayTrack(track)"
                  >
                    <Loader2
                      v-if="isTrackLoading(track)"
                      aria-hidden="true"
                      class="animate-spin text-sm"
                    />
                    <i
                      v-else
                      aria-hidden="true"
                      :class="getTrackPlayButtonIcon(track)"
                      class="text-sm"
                    />
                  </button>
                </td>

                <td class="px-5 py-3.5">
                  <div class="flex min-w-0 items-center gap-3">
                    <div class="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-white/4">
                      <img
                        v-if="getTrackCoverUrl(track)"
                        :src="getTrackCoverUrl(track)"
                        :alt="track.title"
                        class="h-full w-full object-cover"
                        @error="($event.target as HTMLImageElement).style.display = 'none'"
                      />

                      <div v-else class="flex h-full w-full items-center justify-center">
                        <Headphones aria-hidden="true" class="text-xs text-slate-700" />
                      </div>
                    </div>

                    <div class="min-w-0">
                      <p class="truncate text-sm font-medium text-white">
                        {{ track.title }}
                      </p>

                      <div class="mt-1 flex flex-wrap items-center gap-1.5">
                        <span
                          v-if="isExplicit(track)"
                          class="rounded-sm bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300"
                        >
                          E
                        </span>

                        <span v-if="getTrackIsrc(track)" class="text-[11px] text-slate-600">
                          {{ getTrackIsrc(track) }}
                        </span>
                      </div>
                    </div>
                  </div>
                </td>

                <td class="px-5 py-3.5">
                  <div class="min-w-0">
                    <p class="truncate text-sm text-slate-300">
                      {{ getTrackPrimaryArtistDisplay(track) }}
                    </p>

                    <p
                      v-if="getTrackFeaturedArtistDisplay(track)"
                      class="mt-0.5 truncate text-xs text-slate-500"
                    >
                      feat. {{ getTrackFeaturedArtistDisplay(track) }}
                    </p>
                  </div>
                </td>

                <td class="hidden px-5 py-3.5 lg:table-cell">
                  <span class="truncate text-sm text-slate-500">
                    {{ getTrackAlbumTitle(track) }}
                  </span>
                </td>

                <td class="hidden px-5 py-3.5 xl:table-cell">
                  <div class="flex max-w-xs flex-wrap gap-1.5">
                    <span
                      v-for="genre in getTrackGenreNames(track).slice(0, 3)"
                      :key="genre"
                      class="rounded-full border border-white/6 bg-white/3 px-2 py-0.5 text-xs text-slate-400"
                    >
                      {{ genre }}
                    </span>

                    <span
                      v-if="getTrackGenreNames(track).length > 3"
                      class="rounded-full border border-white/6 bg-white/3 px-2 py-0.5 text-xs text-slate-500"
                    >
                      +{{ getTrackGenreNames(track).length - 3 }}
                    </span>

                    <span
                      v-if="getTrackGenreNames(track).length === 0"
                      class="text-sm text-slate-600"
                    >
                      —
                    </span>
                  </div>
                </td>

                <td class="px-5 py-3.5 text-right text-sm text-slate-500 tabular-nums">
                  {{ formatDuration(track.duration_seconds) }}
                </td>

                <td class="px-5 py-3.5">
                  <div
                    class="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <Button
                      icon="pi pi-pencil"
                      text
                      rounded
                      size="small"
                      class="h-7! w-7! text-slate-400! hover:text-emerald-400!"
                      @click="openEdit(track)"
                    />

                    <Button
                      icon="pi pi-trash"
                      text
                      rounded
                      size="small"
                      class="h-7! w-7! text-slate-400! hover:text-red-400!"
                      @click="openDeleteConfirm(track)"
                    />
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <div v-else class="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        <div v-for="track in filteredTracks" :key="track.id" class="group">
          <div
            class="relative aspect-square overflow-hidden rounded-xl border border-white/6 bg-white/4"
          >
            <img
              v-if="getTrackCoverUrl(track)"
              :src="getTrackCoverUrl(track)"
              :alt="track.title"
              class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              @error="($event.target as HTMLImageElement).style.display = 'none'"
            />

            <div v-else class="flex h-full w-full items-center justify-center">
              <Headphones aria-hidden="true" class="text-3xl text-slate-700" />
            </div>

            <div class="absolute top-2 left-2 flex flex-wrap gap-1">
              <span
                v-if="isExplicit(track)"
                class="surface-card rounded-sm px-1.5 py-0.5 text-[10px] font-semibold text-white"
              >
                E
              </span>
            </div>

            <div
              class="absolute inset-0 flex items-center justify-center gap-2 bg-black/40 opacity-0 transition-opacity group-hover:opacity-100"
            >
              <button
                type="button"
                class="bg-spotify flex h-12 w-12 items-center justify-center rounded-full text-black shadow-xl transition-transform hover:scale-110 active:scale-90 disabled:opacity-40"
                :disabled="isTrackLoading(track)"
                aria-label="Play track"
                @click="handlePlayTrack(track)"
              >
                <Loader2
                  v-if="isTrackLoading(track)"
                  aria-hidden="true"
                  class="animate-spin text-lg"
                />
                <i
                  v-else
                  aria-hidden="true"
                  :class="getTrackPlayButtonIcon(track)"
                  class="ml-0.5 text-lg"
                />
              </button>
            </div>

            <div
              class="absolute top-2 right-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100"
            >
              <Button
                icon="pi pi-pencil"
                rounded
                size="small"
                class="surface-card! h-7! w-7! text-white! hover:bg-white/30!"
                @click="openEdit(track)"
              />

              <Button
                icon="pi pi-trash"
                rounded
                size="small"
                class="surface-card! h-7! w-7! text-white! hover:bg-red-500/60!"
                @click="openDeleteConfirm(track)"
              />
            </div>
          </div>

          <div class="mt-2 min-w-0">
            <p class="truncate text-sm font-medium text-white">
              {{ track.title }}
            </p>

            <p class="mt-0.5 truncate text-xs text-slate-500">
              {{ getTrackArtistDisplay(track) }}
            </p>

            <p class="mt-0.5 truncate text-xs text-slate-600">
              <span v-if="getTrackAlbumTitle(track) !== '—'">
                {{ getTrackAlbumTitle(track) }}
              </span>

              <span v-if="getTrackAlbumTitle(track) !== '—' && track.duration_seconds"> · </span>

              <span v-if="track.duration_seconds">
                {{ formatDuration(track.duration_seconds) }}
              </span>
            </p>

            <div v-if="getTrackGenreNames(track).length" class="mt-1.5 flex flex-wrap gap-1">
              <span
                v-for="genre in getTrackGenreNames(track).slice(0, 2)"
                :key="genre"
                class="rounded-full bg-white/4 px-2 py-0.5 text-[10px] text-slate-500"
              >
                {{ genre }}
              </span>

              <span
                v-if="getTrackGenreNames(track).length > 2"
                class="rounded-full bg-white/4 px-2 py-0.5 text-[10px] text-slate-600"
              >
                +{{ getTrackGenreNames(track).length - 2 }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <TrackFormDialog
      v-model:visible="showForm"
      :mode="selectedTrack ? 'edit' : 'create'"
      :track="selectedTrack"
      :loading="saving"
      :artists-options="artistOptions"
      :albums-options="albumOptions"
      :genres-options="genreOptions"
      @submit="handleSubmit"
      @cancel="closeForm"
      @create-artist="handleCreateArtist"
      @create-album="handleCreateAlbum"
    />

    <ArtistFormDialog
      v-model="showArtistForm"
      :saving="artistSaving"
      :prefill-name="artistPrefill"
      @submit="handleArtistSubmit"
    />

    <AlbumFormDialog
      v-model="showAlbumForm"
      :saving="albumSaving"
      :prefill-title="albumPrefill"
      @submit="handleAlbumSubmit"
    />

    <AdminDeleteConfirm
      v-model="showDelete"
      title="Delete track"
      :item-name="deleteTarget?.title"
      :deleting="deleting"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { Clock, Headphones, Loader2, Play } from 'lucide-vue-next'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'

import type { AlbumFormPayload } from '@/composables/admin/useAdminAlbums'
import type { ArtistFormPayload } from '@/composables/admin/useAdminArtists'
import type { Track } from '@/services/api/catalog/tracks'

import AdminDeleteConfirm from '@/components/admin/AdminDeleteConfirm.vue'
import AdminEmptyState from '@/components/admin/AdminEmptyState.vue'
import AdminSectionHeader from '@/components/admin/AdminSectionHeader.vue'
import AlbumFormDialog from '@/components/admin/AlbumFormDialog.vue'
import ArtistFormDialog from '@/components/admin/ArtistFormDialog.vue'
import TrackFormDialog from '@/components/admin/TrackFormDialog.vue'
import { useAdminAlbums } from '@/composables/admin/useAdminAlbums'
import { useAdminArtists } from '@/composables/admin/useAdminArtists'
import { useAdminGenres } from '@/composables/admin/useAdminGenres'
import { type TrackFormPayload, useAdminTracks } from '@/composables/admin/useAdminTracks'
import { usePlayer } from '@/composables/player'
import { buildPlaybackTrack as factoryBuildPlaybackTrack } from '@/factories/playbackTrack'
import { useTracksApi } from '@/services/api/catalog/tracks'
import { useLyricsApi } from '@/services/api/lyrics'
import { formatDuration } from '@/utils/format'

/**
 * Admin-specific Track type that extends the base Track with all the
 * extra optional fields the admin API response may include.
 * Replace AnyTrack with this proper interface for type safety.
 */
interface AdminTrack extends Track {
  // Album-related shapes
  album?: { name?: string; title?: string }
  // Search / metadata
  album_artist?: string | { name?: string }
  album_artist_name?: null | string
  album_cover_url?: null | string
  album_name?: null | string

  // Artist shapes
  artist?: { name?: string }
  artists?: Array<{
    artist?: Record<string, unknown>
    artist_id: null | number | string
    is_primary?: boolean
    name: string
    role?: string
  }>

  composer?: null | string
  // Cover art fallback shapes
  cover?: { url?: null | string }
  cover_media?: { url?: null | string }
  cover_media_url?: null | string
  credits?: Array<{
    artist?: Record<string, unknown>
    artist_name?: string
    name?: string
    role?: string
  }>
  featured_artists?: Array<Record<string, unknown>>

  genre?: null | string
  genre_name?: null | string
  // Genre shapes
  genre_names?: string[]

  is_explicit?: boolean
  // ISRC / explicit
  isrc?: null | string

  label?: null | string
  language?: null | string
  // Lyrics
  lyrics?: null | string

  lyrics_language?: null | string
  lyrics_type?: 'plain' | 'synced' | null
  media?: { cover_url?: null | string }
  primary_artist_name?: null | string
  primary_artists?: Array<Record<string, unknown>>
  release_date?: null | string
}

type CatalogId = number | string

type CatalogOption = {
  avatar_url?: null | string
  cover_url?: null | string
  id: CatalogId
  image_url?: null | string
  name: string
  slug?: string
}

const toast = useToast()

const { createTrack, deleteTrack, deleting, fetchTracks, loading, saving, tracks, updateTrack } =
  useAdminTracks()

/**
 * Adjust these destructurings if your composables expose different names.
 *
 * Expected:
 * - artists: array of artist records
 * - albums: array of album records
 * - genres: array of genre records
 * - fetchArtists/fetchAlbums/fetchGenres: loaders
 */
const {
  artists: adminArtistsList,
  createArtist,
  fetchArtists,
  saving: artistSaving,
} = useAdminArtists()

const { albums: adminAlbumsList, createAlbum, fetchAlbums, saving: albumSaving } = useAdminAlbums()

const { fetchGenres, genres } = useAdminGenres()

const tracksApi = useTracksApi()
const { getTrackLyrics } = useLyricsApi()
const player = usePlayer()
const loadingTrackId = ref<null | string>(null)
const searchQuery = ref('')
const viewMode = ref<'card' | 'table'>('table')
const showForm = ref(false)
const showDelete = ref(false)
const enrichingAll = ref(false)
const selectedTrack = ref<null | Track>(null)
const deleteTarget = ref<null | Track>(null)
const showArtistForm = ref(false)
const showAlbumForm = ref(false)
const artistPrefill = ref('')
const albumPrefill = ref('')

function buildPlaybackTrack(track: Track) {
  return factoryBuildPlaybackTrack({
    artist_name: getTrackPrimaryArtistDisplay(track) || 'Unknown artist',
    cover_url: getTrackCoverUrl(track),
    duration_seconds: track.duration_seconds ?? null,
    id: String(track.id),
    title: track.title || 'Untitled',
  })
}

function getTrackPlayButtonIcon(track: Track): string {
  if (isTrackPlaying(track) && player.isPlaying.value) return 'pi pi-pause'
  return 'pi pi-play'
}

async function handlePlayTrack(track: Track) {
  loadingTrackId.value = String(track.id)
  try {
    await player.toggleTrack(buildPlaybackTrack(track))
  } finally {
    loadingTrackId.value = null
  }
}

function isTrackLoading(track: Track): boolean {
  return loadingTrackId.value === String(track.id)
}

function isTrackPlaying(track: Track): boolean {
  return player.currentTrack.value?.id === String(track.id)
}

const artistOptions = computed(() => {
  return normalizeCatalogOptions(adminArtistsList.value, 'artist').filter(
    Boolean,
  ) as CatalogOption[]
})

const albumOptions = computed(() => {
  return normalizeCatalogOptions(adminAlbumsList.value, 'album').filter(Boolean) as CatalogOption[]
})

const genreOptions = computed(() => {
  return normalizeCatalogOptions(genres.value, 'genre').filter(Boolean) as CatalogOption[]
})

const filteredTracks = computed(() => {
  const q = normalizeSearch(searchQuery.value)

  if (!q) return tracks.value

  return tracks.value.filter((track) => {
    return getTrackSearchText(track).includes(q)
  })
})

onMounted(async () => {
  await Promise.allSettled([fetchTracks(), fetchArtists(), fetchAlbums(), fetchGenres()])
})

function closeForm() {
  showForm.value = false
  selectedTrack.value = null
}

function compactStrings(values: (null | string | undefined)[]) {
  return values
    .filter((value) => value !== null && value !== undefined && String(value).trim().length > 0)
    .map((value) => String(value).trim())
}

function getTrackAlbumTitle(track: Track) {
  const t = track as AdminTrack

  return t.album_title ?? t.album?.title ?? t.album?.name ?? t.album_name ?? '—'
}

function getTrackArtistDisplay(track: Track) {
  const primary = getTrackPrimaryArtistDisplay(track)
  const featured = getTrackFeaturedArtistDisplay(track)

  if (!featured) return primary

  return `${primary} feat. ${featured}`
}

function getTrackArtistNamesByRole(track: Track, roles: string[]) {
  const t = track as AdminTrack

  const normalizedRoles = roles.map((role) => role.toLowerCase())

  const fromArtists = Array.isArray(t.artists)
    ? t.artists
        .filter((item: Record<string, unknown>) => {
          const role = String(item.role ?? '').toLowerCase()

          if (normalizedRoles.includes('primary')) {
            if (item.is_primary === true) return true
          }

          return normalizedRoles.includes(role)
        })
        .map((item: Record<string, unknown>) => {
          const artist = item.artist as Record<string, unknown> | undefined
          return String(item.name ?? item.artist_name ?? artist?.name ?? artist?.title ?? '')
        })
    : []

  const fromCredits = Array.isArray(t.credits)
    ? t.credits
        .filter((item: Record<string, unknown>) =>
          normalizedRoles.includes(String(item.role ?? '').toLowerCase()),
        )
        .map((item: Record<string, unknown>) => {
          const artist = item.artist as Record<string, unknown> | undefined
          return String(item.name ?? item.artist_name ?? artist?.name ?? artist?.title ?? '')
        })
    : []

  return uniqStrings(compactStrings([...fromArtists, ...fromCredits]))
}

function getTrackCoverUrl(track: Track) {
  const t = track as AdminTrack

  return (
    t.cover_url ??
    t.cover?.url ??
    t.cover_media?.url ??
    t.cover_media_url ??
    t.media?.cover_url ??
    t.album_cover_url ??
    undefined
  )
}

function getTrackCreditNames(track: Track) {
  const t = track as AdminTrack

  if (!Array.isArray(t.credits)) return []

  return uniqStrings(
    compactStrings(
      t.credits.map((item: Record<string, unknown>) => {
        const artist = item.artist as Record<string, unknown> | undefined
        return String(item.name ?? item.artist_name ?? artist?.name ?? '')
      }),
    ),
  )
}

function getTrackFeaturedArtistDisplay(track: Track) {
  return getTrackFeaturedArtistNames(track).join(', ')
}

function getTrackFeaturedArtistNames(track: Track) {
  const t = track as AdminTrack

  const names = getTrackArtistNamesByRole(track, ['featured'])

  if (names.length) return names

  return uniqStrings(
    compactStrings([
      ...(Array.isArray(t.featured_artists)
        ? t.featured_artists.map((item: Record<string, unknown>) => {
            const artist = item.artist as Record<string, unknown> | undefined
            return String(item.name ?? item.artist_name ?? artist?.name ?? '')
          })
        : []),
    ]),
  )
}

function getTrackGenreNames(track: Track) {
  const t = track as AdminTrack

  const fromGenres = Array.isArray(t.genres)
    ? t.genres.map((item: Record<string, unknown>) => {
        const genre = item.genre as Record<string, unknown> | undefined
        return String(item.name ?? item.genre_name ?? genre?.name ?? '')
      })
    : []

  const fromGenreNames = Array.isArray(t.genre_names) ? t.genre_names : []

  const legacy = compactStrings([t.genre_name, String(t.genre ?? '')])

  return uniqStrings(compactStrings([...fromGenres, ...fromGenreNames, ...legacy]))
}

function getTrackIsrc(track: Track) {
  const t = track as AdminTrack
  return t.isrc ?? null
}

function getTrackPrimaryArtistDisplay(track: Track) {
  const names = getTrackPrimaryArtistNames(track)
  return names.length ? names.join(', ') : 'Unknown artist'
}

function getTrackPrimaryArtistNames(track: Track) {
  const t = track as AdminTrack

  const names = getTrackArtistNamesByRole(track, ['primary'])

  if (names.length) return names

  return uniqStrings(
    compactStrings([
      t.artist_name,
      t.primary_artist_name,
      String(t.artist?.name ?? ''),
      ...(Array.isArray(t.primary_artists)
        ? t.primary_artists.map((item: Record<string, unknown>) => {
            const artist = item.artist as Record<string, unknown> | undefined
            return String(item.name ?? item.artist_name ?? artist?.name ?? '')
          })
        : []),
    ]),
  )
}

function getTrackSearchText(track: Track) {
  const t = track as AdminTrack

  const parts = compactStrings([
    t.title,
    getTrackAlbumTitle(track),
    getTrackArtistDisplay(track),
    getTrackGenreNames(track).join(' '),
    getTrackCreditNames(track).join(' '),
    t.album_artist_name,
    typeof t.album_artist === 'object' && t.album_artist ? t.album_artist.name : t.album_artist,
    t.composer,
    t.isrc,
    t.label,
    t.language,
    t.release_date,
  ])

  return normalizeSearch(parts.join(' '))
}

async function handleAlbumSubmit(payload: AlbumFormPayload) {
  try {
    await createAlbum(payload)
    showAlbumForm.value = false
    albumPrefill.value = ''

    toast.add({
      life: 2000,
      severity: 'success',
      summary: 'Album created',
    })

    await fetchAlbums()
  } catch (err) {
    console.error('Create album failed:', err)
    toast.add({
      detail: err instanceof Error ? err.message : 'Unknown error',
      life: 3000,
      severity: 'error',
      summary: 'Create album failed',
    })
  }
}

async function handleArtistSubmit(payload: ArtistFormPayload) {
  try {
    await createArtist(payload)
    showArtistForm.value = false
    artistPrefill.value = ''

    toast.add({
      life: 2000,
      severity: 'success',
      summary: 'Artist created',
    })

    await fetchArtists()
  } catch (err) {
    console.error('Create artist failed:', err)
    toast.add({
      detail: err instanceof Error ? err.message : 'Unknown error',
      life: 3000,
      severity: 'error',
      summary: 'Create artist failed',
    })
  }
}

function handleCreateAlbum(title: string) {
  albumPrefill.value = title
  showAlbumForm.value = true
}

function handleCreateArtist(name: string) {
  artistPrefill.value = name
  showArtistForm.value = true
}

async function handleDelete() {
  if (!deleteTarget.value) return

  try {
    await deleteTrack(deleteTarget.value.id)

    toast.add({
      life: 2500,
      severity: 'success',
      summary: 'Track deleted',
    })

    showDelete.value = false
    deleteTarget.value = null

    await fetchTracks()
  } catch (err) {
    console.error('Delete track failed:', err)

    toast.add({
      detail: err instanceof Error ? err.message : 'Unknown error',
      life: 3000,
      severity: 'error',
      summary: 'Delete failed',
    })
  }
}

async function handleEnrichAll() {
  enrichingAll.value = true
  try {
    await tracksApi.adminEnrichAllTracks()
    toast.add({
      detail: 'All tracks are being enriched in the background.',
      life: 4000,
      severity: 'success',
      summary: 'Enrichment started',
    })
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : 'Unknown error',
      life: 3000,
      severity: 'error',
      summary: 'Enrichment failed to start',
    })
  } finally {
    enrichingAll.value = false
  }
}

async function handleSubmit(payload: TrackFormPayload) {
  try {
    if (selectedTrack.value) {
      await updateTrack(selectedTrack.value.id, payload, selectedTrack.value)

      toast.add({
        detail: payload.lyrics ? 'Track and lyrics were updated.' : 'Track updated successfully.',
        life: 2500,
        severity: 'success',
        summary: 'Track updated',
      })
    } else {
      await createTrack(payload)

      toast.add({
        detail: payload.lyrics ? 'Track and lyrics were created.' : 'Track created successfully.',
        life: 2500,
        severity: 'success',
        summary: 'Track created',
      })
    }

    showForm.value = false
    selectedTrack.value = null

    await fetchTracks()
  } catch (err) {
    console.error('Track operation failed:', err)

    toast.add({
      detail: err instanceof Error ? err.message : 'Unknown error',
      life: 3000,
      severity: 'error',
      summary: selectedTrack.value ? 'Update failed' : 'Create failed',
    })
  }
}

function isExplicit(track: Track) {
  const t = track as AdminTrack
  return Boolean(t.explicit ?? t.is_explicit)
}

function normalizeCatalogOptions(
  items: Array<Record<string, unknown>> | null | undefined,
  _type?: string,
) {
  if (!Array.isArray(items)) return []

  return (items ?? []).map((item) => {
    const id = item.id ?? item.artist_id ?? item.album_id ?? item.genre_id

    const name = item.name ?? item.title ?? item.artist_name ?? item.album_title ?? item.genre_name

    if (id === undefined || id === null || !name) return null

    const opt: CatalogOption = {
      avatar_url: (item.avatar_url as null | string | undefined) ?? null,
      cover_url: (item.cover_url as null | string | undefined) ?? null,
      id: id as CatalogId,
      image_url: (item.image_url as null | string | undefined) ?? null,
      name: name as string,
      slug: (item.slug as string | undefined) ?? undefined,
    }
    return opt
  })
}

function normalizeSearch(value: string) {
  return value.toLowerCase().trim().replace(/\s+/g, ' ')
}

function openCreate() {
  selectedTrack.value = null
  showForm.value = true
}

function openDeleteConfirm(track: Track) {
  deleteTarget.value = track
  showDelete.value = true
}

async function openEdit(track: Track) {
  // Start with the track data from the list
  const augmented: AdminTrack = { ...track }

  // Fetch lyrics from the backend — they aren't included in the tracks list
  try {
    const lyrics = await getTrackLyrics(track.id, undefined, { silent: true })
    if (lyrics?.content) {
      augmented.lyrics = lyrics.content
      augmented.lyrics_language = lyrics.language || 'en'
      augmented.lyrics_type = lyrics.type === 'synced' ? 'synced' : 'plain'
    }
  } catch (err) {
    console.error('Failed to fetch lyrics:', err)
  }

  selectedTrack.value = augmented as Track
  showForm.value = true
}

function uniqStrings(values: string[]) {
  const seen = new Set<string>()

  return values.filter((value) => {
    const key = normalizeSearch(value)

    if (seen.has(key)) return false

    seen.add(key)
    return true
  })
}

// TODO MEDIUM: formatDuration treats 0 as falsy — 0-second tracks show '—'.
</script>
