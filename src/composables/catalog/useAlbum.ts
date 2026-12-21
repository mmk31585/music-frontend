import { computed, type MaybeRefOrGetter, ref, toValue } from 'vue'

import { usePlayer } from '@/composables/player'
import { mapToPlaybackTracks } from '@/factories/playbackTrack'
import {
  type Album,
  type AlbumArtist,
  type AlbumTrack,
  useAlbumsApi,
} from '@/services/api/catalog/albums'
import { type Artist, useArtistsApi } from '@/services/api/catalog/artists'
import { type Track, useTracksApi } from '@/services/api/catalog/tracks'
import { useLibraryApi } from '@/services/api/library'
import { toPersianDigits } from '@/utils/persian'

export interface AlbumArtistItem {
  artist_id: number | string
  id: number | string
  name: string
  position?: number
  role?: string
  slug?: string
}

export interface AlbumDiscGroup {
  discNumber: number
  tracks: AlbumTrackItem[]
}

export interface AlbumTrackItem {
  album_id: null | number | string
  album_title?: null | string
  artist_id: null | number | string
  artist_name: null | string
  audio_url: null | string
  cover_url: null | string
  created_at: null | string
  disc_number: null | number
  duration_seconds: number
  explicit: boolean
  genres: unknown[]
  hls_url: null | string
  id: number | string
  is_public: boolean
  play_count: number
  published_at: null | string
  slug?: string
  title: string
  track_number: null | number
}

export function isTrackPlayable(track: Pick<AlbumTrackItem, 'audio_url' | 'hls_url'>): boolean {
  return Boolean(track.audio_url || track.hls_url)
}

function normalizeAlbumArtists(
  rawArtists: AlbumArtist[] | null | undefined,
  albumData: Album,
): AlbumArtistItem[] {
  const source =
    Array.isArray(rawArtists) && rawArtists.length > 0
      ? rawArtists
      : Array.isArray(albumData.artists) && albumData.artists.length > 0
        ? albumData.artists
        : []

  if (source.length > 0) {
    return [...source]
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .map((a) => {
        const resolvedId = a.artist_id ?? albumData.artist_id ?? a.name
        return {
          artist_id: resolvedId,
          id: resolvedId,
          name: a.name,
          position: a.position,
          role: a.role,
          slug: a.slug,
        }
      })
  }

  if (albumData.artist_id && albumData.artist_name) {
    return [
      {
        artist_id: albumData.artist_id,
        id: albumData.artist_id,
        name: albumData.artist_name,
        position: 0,
        role: 'primary',
      },
    ]
  }

  return []
}

function normalizeAlbumTracks(
  raw: Array<AlbumTrack | Track> | null | undefined,
  albumData: Album,
): AlbumTrackItem[] {
  if (!Array.isArray(raw) || raw.length === 0) return []

  return raw
    .map((item, originalIndex) => {
      const t = item as Partial<AlbumTrack & Track>
      const track: AlbumTrackItem = {
        album_id: t.album_id ?? albumData.id,
        album_title: t.album_title ?? albumData.title,
        artist_id: t.artist_id ?? albumData.artist_id ?? null,
        artist_name: t.artist_name ?? albumData.artist_name ?? null,
        audio_url: t.audio_url ?? null,
        cover_url: t.cover_url ?? albumData.cover_url ?? null,
        created_at: t.created_at ?? null,
        disc_number: t.disc_number ?? 1,
        duration_seconds: t.duration_seconds ?? 0,
        explicit: Boolean(t.explicit),
        genres: Array.isArray(t.genres) ? t.genres : [],
        hls_url: t.hls_url ?? null,
        id: t.id ?? originalIndex,
        is_public: t.is_public ?? true,
        play_count: t.play_count ?? 0,
        published_at: t.published_at ?? null,
        slug: t.slug,
        title: t.title ?? '',
        track_number: t.track_number ?? null,
      }
      return { originalIndex, track }
    })
    .sort((a, b) => {
      const discDiff = (a.track.disc_number ?? 1) - (b.track.disc_number ?? 1)
      if (discDiff !== 0) return discDiff
      const numA = a.track.track_number ?? Number.MAX_SAFE_INTEGER
      const numB = b.track.track_number ?? Number.MAX_SAFE_INTEGER
      if (numA !== numB) return numA - numB
      return a.originalIndex - b.originalIndex
    })
    .map((entry) => entry.track)
}

function unwrapArray<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown }).items)) {
    return (raw as { items: T[] }).items
  }
  return []
}

export function useAlbum(id: MaybeRefOrGetter<number | string>) {
  const albumsApi = useAlbumsApi()
  const artistsApi = useArtistsApi()
  const tracksApi = useTracksApi()
  const libraryApi = useLibraryApi()
  const player = usePlayer()

  const albumId = computed(() => String(toValue(id) ?? '').trim())

  const album = ref<Album | null>(null)
  const tracks = ref<AlbumTrackItem[]>([])
  const artist = ref<Artist | null>(null)
  const albumArtists = ref<AlbumArtistItem[]>([])
  const relatedAlbums = ref<Album[]>([])
  const isLiked = ref(false)
  const loading = ref(false)
  const error = ref<unknown>(null)

  const mainArtist = computed(() => {
    return (
      albumArtists.value.find((a) => a.role === 'main' || a.role === 'primary') ??
      albumArtists.value[0] ??
      null
    )
  })

  const featuredArtists = computed(() => {
    return albumArtists.value.filter((a) => a.role && !['main', 'primary'].includes(a.role))
  })

  const discGroups = computed<AlbumDiscGroup[]>(() => {
    const map = new Map<number, AlbumTrackItem[]>()
    for (const track of tracks.value) {
      const disc = track.disc_number && track.disc_number > 0 ? track.disc_number : 1
      const group = map.get(disc)
      if (group) {
        group.push(track)
      } else {
        map.set(disc, [track])
      }
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a - b)
      .map(([discNumber, groupTracks]) => ({ discNumber, tracks: groupTracks }))
  })

  const hasMultipleDiscs = computed(() => discGroups.value.length > 1)

  const playableTracks = computed(() => tracks.value.filter(isTrackPlayable))

  const totalDuration = computed(() => {
    const sum = tracks.value.reduce((acc, t) => acc + (t.duration_seconds ?? 0), 0)
    return sum > 0 ? sum : (album.value?.total_duration_seconds ?? 0)
  })

  const formattedDuration = computed(() => {
    const totalSeconds = Math.max(0, Math.floor(totalDuration.value))
    if (!totalSeconds) return ''
    const totalMinutes = Math.floor(totalSeconds / 60)
    const hours = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60
    if (hours > 0) {
      return minutes > 0
        ? `${toPersianDigits(hours)} ساعت و ${toPersianDigits(minutes)} دقیقه`
        : `${toPersianDigits(hours)} ساعت`
    }
    return `${toPersianDigits(Math.max(1, totalMinutes))} دقیقه`
  })

  const releaseType = computed(() => album.value?.release_type || album.value?.album_type || null)
  const releaseYear = computed(() => {
    const raw = album.value?.release_date
    if (!raw) return null
    const match = raw.match(/\d{4}/)
    return match ? match[0] : null
  })

  let requestSeq = 0

  function resetState() {
    album.value = null
    tracks.value = []
    artist.value = null
    albumArtists.value = []
    relatedAlbums.value = []
    isLiked.value = false
  }

  async function fetchAlbum() {
    const currentId = albumId.value
    const seq = ++requestSeq

    if (!currentId) {
      resetState()
      error.value = new Error('آلبوم پیدا نشد')
      loading.value = false
      return
    }

    loading.value = true
    error.value = null

    try {
      const [albumData, albumTracksRaw, albumArtistsRaw, likedAlbumsRaw] = await Promise.all([
        albumsApi.getAlbum(currentId),
        albumsApi.getAlbumTracks(currentId).catch(() => null),
        albumsApi.getAlbumArtists(currentId).catch(() => null),
        libraryApi.getLikedAlbums().catch(() => []),
      ])

      if (seq !== requestSeq) return

      if (!albumData) {
        throw new Error('آلبوم پیدا نشد')
      }

      album.value = albumData

      const normalizedArtists = normalizeAlbumArtists(
        unwrapArray<AlbumArtist>(albumArtistsRaw),
        albumData,
      )
      albumArtists.value = normalizedArtists

      const primaryArtistId =
        normalizedArtists.find((a) => a.role === 'main' || a.role === 'primary')?.artist_id ??
        normalizedArtists[0]?.artist_id ??
        albumData.artist_id

      let resolvedTracksRaw = unwrapArray<AlbumTrack | Track>(albumTracksRaw)

      // Fetch fallback tracks (if /tracks returned empty/failed) in parallel with artist & related albums
      const [fallbackTracksRaw, artistData, relatedAlbumsRaw] = await Promise.all([
        resolvedTracksRaw.length > 0
          ? Promise.resolve(resolvedTracksRaw)
          : tracksApi.getTracks({ album_id: currentId }).catch(() => [] as Track[]),
        primaryArtistId
          ? artistsApi.getArtist(primaryArtistId).catch(() => null)
          : Promise.resolve(null),
        primaryArtistId
          ? albumsApi.getAlbums({ artist_id: primaryArtistId }).catch(() => [] as Album[])
          : Promise.resolve([] as Album[]),
      ])

      if (seq !== requestSeq) return

      resolvedTracksRaw =
        resolvedTracksRaw.length > 0
          ? resolvedTracksRaw
          : unwrapArray<Track>(fallbackTracksRaw)

      tracks.value = normalizeAlbumTracks(resolvedTracksRaw, albumData)
      artist.value = artistData

      const relatedList = unwrapArray<Album>(relatedAlbumsRaw)
      relatedAlbums.value = relatedList.filter((a) => String(a.id) !== currentId)

      const likedList = unwrapArray<{ album_id: number | string }>(likedAlbumsRaw)
      isLiked.value = likedList.some((a) => String(a.album_id) === currentId)
    } catch (err) {
      if (seq !== requestSeq) return
      resetState()
      error.value = err
    } finally {
      if (seq === requestSeq) {
        loading.value = false
      }
    }
  }

  function buildPlaybackQueue(items: AlbumTrackItem[]) {
    return mapToPlaybackTracks(
      items.map((t) => ({
        album_id: t.album_id ?? album.value?.id ?? null,
        album_title: t.album_title || album.value?.title || null,
        artist_id: t.artist_id ?? artist.value?.id ?? mainArtist.value?.artist_id ?? null,
        artist_name:
          t.artist_name ||
          artist.value?.name ||
          mainArtist.value?.name ||
          album.value?.artist_name ||
          'هنرمند ناشناس',
        audio_url: t.audio_url || t.hls_url || null,
        cover_url: t.cover_url || album.value?.cover_url || null,
        duration_seconds: t.duration_seconds ?? 0,
        id: String(t.id),
        title: t.title || 'بدون عنوان',
      })),
    )
  }

  function playAlbum(startTrack?: AlbumTrackItem): boolean {
    const playable = playableTracks.value
    if (!playable.length) return false

    const queue = buildPlaybackQueue(playable)
    let startIndex = 0
    if (startTrack) {
      const idx = playable.findIndex((t) => String(t.id) === String(startTrack.id))
      if (idx === -1) return false
      startIndex = idx
    }

    player.setQueueAndPlay(queue, startIndex)
    return true
  }

  function shuffleAlbum(): boolean {
    const playable = playableTracks.value
    if (!playable.length) return false

    const queue = buildPlaybackQueue(playable)
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const tmp = queue[i]!
      queue[i] = queue[j]!
      queue[j] = tmp
    }

    player.setQueueAndPlay(queue, 0)
    return true
  }

  function addAlbumToQueue(): boolean {
    const playable = playableTracks.value
    if (!playable.length) return false

    const queue = buildPlaybackQueue(playable)
    for (const track of queue) {
      player.addToQueue(track)
    }
    return true
  }

  async function toggleLike() {
    const currentId = albumId.value
    if (!currentId) return

    try {
      if (isLiked.value) {
        await libraryApi.unlikeAlbum(currentId)
        isLiked.value = false
      } else {
        await libraryApi.likeAlbum({ album_id: currentId })
        isLiked.value = true
      }
    } catch {
      // silent
    }
  }

  return {
    addAlbumToQueue,
    album,
    albumArtists,
    artist,
    discGroups,
    error,
    featuredArtists,
    fetchAlbum,
    formattedDuration,
    hasMultipleDiscs,
    isLiked,
    isTrackPlayable,
    loading,
    mainArtist,
    playableTracks,
    playAlbum,
    relatedAlbums,
    releaseType,
    releaseYear,
    shuffleAlbum,
    toggleLike,
    totalDuration,
    tracks,
  }
}
