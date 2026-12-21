import { ref } from 'vue'

import type { UploadResponse } from '@/services/api/media'

import { fetchAllPages } from '@/composables/admin/useAdminListPagination'

import {
  type Track,
  type TrackArtistRequest,
  type TrackCreatePayload,
  type TrackStatus,
  type TrackUpdatePayload,
  useTracksApi,
} from '@/services/api/catalog/tracks'
import { useLyricsApi } from '@/services/api/lyrics'

export type TrackCreditPayload = {
  artist_id: number | string
  position?: number
  role: string
}

export type TrackFormPayload = {
  album_artist?: null | string
  album_artist_id?: null | number | string
  album_id?: null | number | string
  artist_id?: number | string
  artist_ids?: Array<number | string>
  artists?: TrackCreditPayload[]
  audio_url?: null | string

  audioFile?: File | null
  composer?: null | string
  cover_url?: null | string
  coverFile?: File | null
  credits?: TrackCreditPayload[]

  disc_number?: null | number
  duration_seconds?: null | number
  explicit?: boolean | null
  featured_artist_ids?: Array<number | string>
  genre_ids?: Array<number | string>
  isrc?: null | string
  label?: null | string
  language?: null | string
  lyrics?: null | string
  lyrics_language?: null | string

  lyrics_type?: 'plain' | 'synced' | null
  release_date?: null | string
  status?: null | TrackStatus
  title: string

  track_number?: null | number
  year?: null | number
}

export function useAdminTracks() {
  const {
    adminCreateTrack,
    adminDeleteTrack,
    adminGetTracks,
    adminPublishTrack,
    adminUpdateTrack,
    adminUploadTrackAudio,
    adminUploadTrackCover,
  } = useTracksApi()

  const {
    adminCreateLyrics,
    adminDeleteLyrics,
    adminUpdateLyrics,
    getLyricsByTrackID,
    getTrackLyrics,
  } = useLyricsApi()

  const tracks = ref<Track[]>([])
  const loading = ref(false)
  const saving = ref(false)
  const publishing = ref(false)
  const deleting = ref(false)
  const error = ref<any>(null)

  async function fetchTracks() {
    loading.value = true
    error.value = null

    try {
      const response = await fetchAllPages((params) => adminGetTracks({ params }))
      tracks.value = response
      return response
    } catch (err) {
      error.value = err
      throw err
    } finally {
      loading.value = false
    }
  }

  async function syncTrackLyrics(trackId: number | string, payload: TrackFormPayload) {
    const content = payload.lyrics?.trim()

    // If no content, delete all existing lyrics and bail
    if (!content) {
      try {
        const allLyrics = await getLyricsByTrackID(trackId, { silent: true })
        for (const l of allLyrics) {
          if (l?.id) await adminDeleteLyrics(l.id)
        }
      } catch {
        // no lyrics to delete — fine
      }
      return
    }

    const language = payload.lyrics_language?.trim() || 'fa'
    const type = payload.lyrics_type === 'synced' ? 'lrc' : 'plain'

    // Try to find existing lyrics with the SAME language first (update path)
    try {
      const existing = await getTrackLyrics(trackId, language, { silent: true })
      if (existing?.id) {
        await adminUpdateLyrics(existing.id, {
          content,
          language,
          track_id: trackId,
          type,
        })
        return
      }
    } catch {
      // no existing lyrics with this language — will delete old ones and create
    }

    // Language changed (or first-time create): delete any old lyrics first,
    // then create fresh ones to avoid duplicates
    try {
      const allLyrics = await getLyricsByTrackID(trackId, { silent: true })
      for (const l of allLyrics) {
        if (l?.id) await adminDeleteLyrics(l.id)
      }
    } catch {
      // no old lyrics to delete
    }

    try {
      await adminCreateLyrics({
        content,
        language,
        track_id: trackId,
        type,
      })
    } catch (err) {
      // Don't throw — track was already created successfully.
      // This prevents duplicate tracks when lyrics creation temporarily fails.
      console.error('[syncTrackLyrics] failed to create lyrics:', err)
    }
  }

  async function createTrack(payload: TrackFormPayload) {
    saving.value = true
    error.value = null

    try {
      let createPayload = toCreatePayload(payload)

      if (payload.audioFile) {
        const uploadedAudio = await adminUploadTrackAudio(payload.audioFile)
        const audioUrl = getUploadedAudioUrl(uploadedAudio)
        createPayload = {
          ...createPayload,
          audio_url: audioUrl,
        }
      } else {
      }

      if (payload.coverFile) {
        const uploadedCover = await adminUploadTrackCover(payload.coverFile)
        createPayload = {
          ...createPayload,
          cover_url: getUploadedCoverUrl(uploadedCover),
        }
      }

      const created = await adminCreateTrack(createPayload)
      await syncTrackLyrics(created.id, payload)

      tracks.value = [created, ...tracks.value]
      return created
    } catch (err) {
      error.value = err
      throw err
    } finally {
      saving.value = false
    }
  }

  async function updateTrack(
    id: number | string,
    payload: TrackFormPayload,
    currentTrack?: Track | TrackUpdatePayload,
  ) {
    saving.value = true
    error.value = null

    try {
      let updatePayload = toUpdatePayload(payload, currentTrack)

      if (payload.audioFile) {
        const uploadedAudio = await adminUploadTrackAudio(payload.audioFile)
        updatePayload = {
          ...updatePayload,
          audio_url: getUploadedAudioUrl(uploadedAudio),
        }
      }

      if (payload.coverFile) {
        const uploadedCover = await adminUploadTrackCover(payload.coverFile)
        updatePayload = {
          ...updatePayload,
          cover_url: getUploadedCoverUrl(uploadedCover),
        }
      }

      const updated = await adminUpdateTrack(id, updatePayload)
      await syncTrackLyrics(id, payload)

      tracks.value = tracks.value.map((track) =>
        String(track.id) === String(id) ? updated : track,
      )

      return updated
    } catch (err) {
      error.value = err
      throw err
    } finally {
      saving.value = false
    }
  }

  async function publishTrack(id: number | string) {
    publishing.value = true
    error.value = null

    try {
      const updated = await adminPublishTrack(id)
      tracks.value = tracks.value.map((track) =>
        String(track.id) === String(id) ? updated : track,
      )
      return updated
    } catch (err) {
      error.value = err
      throw err
    } finally {
      publishing.value = false
    }
  }

  async function deleteTrack(id: number | string) {
    deleting.value = true
    error.value = null

    try {
      await adminDeleteTrack(id)
      tracks.value = tracks.value.filter((track) => String(track.id) !== String(id))
    } catch (err) {
      error.value = err
      throw err
    } finally {
      deleting.value = false
    }
  }

  function resetTracks() {
    tracks.value = []
    error.value = null
  }

  return {
    createTrack,
    deleteTrack,
    deleting,
    error,
    fetchTracks,
    loading,
    publishing,
    publishTrack,
    resetTracks,
    saving,
    tracks,
    updateTrack,
  }
}

function buildArtistsFromPayload(payload: TrackFormPayload): TrackArtistRequest[] {
  if (payload.credits?.length) {
    return payload.credits.map((credit, index) => ({
      artist_id: credit.artist_id,
      position: index,
      role: credit.role,
    }))
  }

  if (payload.artists?.length) {
    return payload.artists.map((artist, index) => ({
      artist_id: artist.artist_id,
      position: artist.position ?? index,
      role: artist.role || (index === 0 ? 'primary' : 'featured'),
    }))
  }

  const primaryArtistId = payload.artist_ids?.[0] ?? payload.artist_id

  if (!primaryArtistId) {
    throw new Error('artist_id is required')
  }

  return [
    {
      artist_id: primaryArtistId,
      position: 0,
      role: 'primary',
    },
  ]
}

function getUploadedAudioUrl(uploaded: UploadResponse): null | string {
  return uploaded.url ?? uploaded.file_url ?? uploaded.fileUrl ?? null
}

function getUploadedCoverUrl(uploaded: UploadResponse): null | string {
  return uploaded.url ?? uploaded.file_url ?? uploaded.fileUrl ?? null
}

function toCreatePayload(payload: TrackFormPayload): TrackCreatePayload {
  const primaryArtistId = payload.artist_ids?.[0] ?? payload.artist_id

  if (!primaryArtistId) {
    throw new Error('artist_id is required')
  }

  return {
    album_id: payload.album_id ?? null,
    artist_id: primaryArtistId,
    artists: buildArtistsFromPayload(payload),
    audio_url: payload.audio_url ?? null,
    cover_url: payload.cover_url ?? null,
    duration_seconds: payload.duration_seconds ?? null,
    explicit: payload.explicit ?? false,
    genre_ids: payload.genre_ids ?? [],
    is_public: true,
    ...(payload.status ? { status: payload.status } : {}),
    title: payload.title,
    track_number: payload.track_number ?? null,
  }
}

function toUpdatePayload(
  payload: TrackFormPayload,
  currentTrack?: Track | TrackUpdatePayload,
): TrackUpdatePayload {
  const primaryArtistId = payload.artist_ids?.[0] ?? payload.artist_id

  // Compute clear_fields: fields that are null in payload but had a value in currentTrack
  const clearFields: string[] = []
  if (currentTrack) {
    if (payload.album_id === null && currentTrack.album_id != null) clearFields.push('album_id')
    if (payload.duration_seconds === null && currentTrack.duration_seconds != null)
      clearFields.push('duration_seconds')
    if (payload.track_number === null && currentTrack.track_number != null)
      clearFields.push('track_number')
    if (payload.cover_url === null && currentTrack.cover_url != null) clearFields.push('cover_url')
    if (payload.audio_url === null && currentTrack.audio_url != null) clearFields.push('audio_url')
  }

  const result: TrackUpdatePayload = {
    artist_id: primaryArtistId ?? null,
    artists: buildArtistsFromPayload(payload),
    explicit: payload.explicit ?? false,
    genre_ids: payload.genre_ids ?? [],
    is_public: true,
    title: payload.title,
  }

  // Only include nullable fields if they have a value or are explicitly being cleared
  if (payload.album_id !== null || clearFields.includes('album_id'))
    result.album_id = payload.album_id ?? null
  if (payload.duration_seconds !== null || clearFields.includes('duration_seconds'))
    result.duration_seconds = payload.duration_seconds ?? null
  if (payload.track_number !== null || clearFields.includes('track_number'))
    result.track_number = payload.track_number ?? null
  if (payload.cover_url !== null || clearFields.includes('cover_url'))
    result.cover_url = payload.cover_url ?? null
  if (payload.audio_url !== null || clearFields.includes('audio_url'))
    result.audio_url = payload.audio_url ?? null
  if (payload.status) result.status = payload.status
  if (clearFields.length > 0) result.cleared_fields = clearFields

  return result
}
