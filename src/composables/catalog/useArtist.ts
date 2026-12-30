import { computed, type MaybeRefOrGetter, ref, toValue } from 'vue'

import { type Album } from '@/services/api/catalog/albums'
import {
  type Artist,
  type ArtistAlbum,
  type ArtistTrack,
  type RelatedArtist,
  useArtistsApi,
} from '@/services/api/catalog/artists'
import { type Track, useTracksApi } from '@/services/api/catalog/tracks'
import { useLibraryApi } from '@/services/api/library'

export function useArtist(id: MaybeRefOrGetter<number | string>) {
  const artistsApi = useArtistsApi()
  const tracksApi = useTracksApi()
  const libraryApi = useLibraryApi()

  const artistId = computed(() => String(toValue(id) ?? '').trim())

  const artist = ref<Artist | null>(null)
  const tracks = ref<Track[]>([])
  const albums = ref<Album[]>([])
  const singles = ref<Album[]>([])
  const appearsOn = ref<Track[]>([])
  const related = ref<RelatedArtist[]>([])
  const followerCount = ref(0)
  const isFollowing = ref(false)
  const loading = ref(false)
  const error = ref<unknown>(null)

  const monthlyListeners = computed(() => artist.value?.monthly_listeners ?? 0)

  let requestSeq = 0

  async function fetchArtist() {
    const currentId = artistId.value
    const seq = ++requestSeq

    if (!currentId) {
      artist.value = null
      tracks.value = []
      albums.value = []
      singles.value = []
      appearsOn.value = []
      related.value = []
      followerCount.value = 0
      isFollowing.value = false
      error.value = new Error('Artist not found')
      loading.value = false
      return
    }

    loading.value = true
    error.value = null

    try {
      const [overviewData, followed] = await Promise.all([
        artistsApi.getArtistOverview(currentId).catch(() => null),
        libraryApi.getFollowedArtists().catch(() => []),
      ])

      if (seq !== requestSeq) return

      const artistData =
        overviewData?.artist ?? (await artistsApi.getArtist(currentId))

      if (seq !== requestSeq) return

      if (!artistData) {
        throw new Error('Artist not found')
      }

      artist.value = artistData
      followerCount.value = overviewData?.follower_count ?? 0

      const overviewTopTracks = overviewData?.top_tracks ?? []
      if (overviewTopTracks.length > 0) {
        tracks.value = overviewTopTracks.slice(0, 10).map((t) => toTrackItem(t, artistData))
      } else {
        const fallbackTracks = await tracksApi
          .getTracks({ artist_id: currentId })
          .catch(() => [] as Track[])
        if (seq !== requestSeq) return
        tracks.value = Array.isArray(fallbackTracks) ? fallbackTracks.slice(0, 10) : []
      }

      albums.value = (overviewData?.albums ?? []).map((a) => toAlbumCard(a, artistData))
      singles.value = (overviewData?.singles ?? []).map((a) => toAlbumCard(a, artistData))
      appearsOn.value = (overviewData?.appears_on ?? []).map((t) => toTrackItem(t))

      const embeddedRelated = overviewData?.related_artists
      if (Array.isArray(embeddedRelated) && embeddedRelated.length > 0) {
        related.value = embeddedRelated
      } else {
        const fallbackRelated = await artistsApi
          .getArtistRelated(currentId)
          .catch(() => [] as RelatedArtist[])
        if (seq !== requestSeq) return
        related.value = Array.isArray(fallbackRelated) ? fallbackRelated : []
      }

      isFollowing.value = Array.isArray(followed)
        ? followed.some((f) => String(f.artist_id) === currentId)
        : false
    } catch (err) {
      if (seq !== requestSeq) return
      artist.value = null
      tracks.value = []
      albums.value = []
      singles.value = []
      appearsOn.value = []
      related.value = []
      followerCount.value = 0
      isFollowing.value = false
      error.value = err
    } finally {
      if (seq === requestSeq) {
        loading.value = false
      }
    }
  }

  let togglingFollow = false
  async function toggleFollow() {
    const currentId = artistId.value
    if (!currentId || togglingFollow) return

    const prevFollowing = isFollowing.value
    const prevCount = followerCount.value
    const nextFollowing = !prevFollowing

    togglingFollow = true
    isFollowing.value = nextFollowing
    followerCount.value = Math.max(0, prevCount + (nextFollowing ? 1 : -1))

    try {
      if (prevFollowing) {
        await libraryApi.unfollowArtist(currentId)
      } else {
        await libraryApi.followArtist({ artist_id: currentId })
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('library-updated'))
      }
    } catch {
      isFollowing.value = prevFollowing
      followerCount.value = prevCount
    } finally {
      togglingFollow = false
    }
  }

  return {
    albums,
    appearsOn,
    artist,
    error,
    fetchArtist,
    followerCount,
    isFollowing,
    loading,
    monthlyListeners,
    related,
    singles,
    toggleFollow,
    tracks,
  }
}

function toAlbumCard(item: ArtistAlbum, fallbackArtist?: Artist): Album {
  return {
    album_type: item.album_type ?? null,
    artist_id: item.artist_id ?? fallbackArtist?.id ?? null,
    artist_name: item.artist_name ?? fallbackArtist?.name ?? null,
    cover_media_id: item.cover_media_id ?? null,
    cover_url: item.cover_url ?? null,
    created_at: item.created_at ?? null,
    id: item.id,
    release_date: item.release_date ?? null,
    slug: item.slug,
    title: item.title,
    track_count: item.track_count ?? 0,
    updated_at: item.updated_at ?? null,
  }
}

function toTrackItem(item: ArtistTrack, fallbackArtist?: Artist): Track {
  return {
    album_id: item.album_id ?? null,
    artist_id: item.artist_id ?? fallbackArtist?.id ?? null,
    artist_name: item.artist_name ?? fallbackArtist?.name ?? null,
    audio_media_id: item.audio_media_id ?? null,
    audio_url: item.audio_url ?? null,
    cover_media_id: item.cover_media_id ?? null,
    cover_url: item.cover_url ?? null,
    created_at: item.created_at ?? null,
    duration_seconds: item.duration_seconds ?? 0,
    explicit: item.explicit ?? false,
    genres: item.genres ?? [],
    id: item.id,
    is_public: item.is_public ?? true,
    play_count: item.play_count ?? 0,
    published_at: item.published_at ?? null,
    slug: item.slug,
    title: item.title,
    track_number: item.track_number ?? null,
    updated_at: item.updated_at ?? null,
  }
}
