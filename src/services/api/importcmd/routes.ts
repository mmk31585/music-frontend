import { useRequest } from '@/composables/useRequest'

import { ImportApiRoutes } from './enums'
import {
  type ArtistSearchResponse,
  type BatchImportItem,
  type BatchImportResponse,
  type BatchProgressResponse,
  type ImportResponse,
  type ProgressResponse,
  type SearchResult,
  type SpotifyMetadataImportRequest,
  type SpotifyMetadataImportResponse,
  SpotifyMetadataImportResponseSchema,
} from './types'

export const importSpotifyMetadata = async (payload: SpotifyMetadataImportRequest) => {
  const data: SpotifyMetadataImportRequest = {
    url: payload.url.trim(),
  }
  if (typeof payload.limit === 'number' && Number.isFinite(payload.limit)) {
    data.limit = payload.limit
  }

  return useRequest<SpotifyMetadataImportResponse>(
    ImportApiRoutes.SPOTIFY_METADATA,
    { data: data as Record<string, unknown>, method: 'POST' },
    {
      schema: SpotifyMetadataImportResponseSchema,
      silent: true,
    },
  )
}

export const useImportApi = () => {
  const search = async (q: string) => {
    return useRequest<SearchResult, true>(
      `${ImportApiRoutes.SEARCH}?q=${encodeURIComponent(q)}`,
      { method: 'GET' },
      { silent: true },
    )
  }

  const importTrack = async (
    track:
      | SearchResult
      | {
          artist: string
          duration?: number
          external_ids?: Record<string, string>
          source?: string
          title: string
        },
  ) => {
    const data: Record<string, number | Record<string, string> | string> = {}
    if ('url' in track && track.url) {
      data.url = track.url
    }
    if (track.source) {
      data.source = track.source
    }
    if (track.title) data.title = track.title
    if (track.artist) data.artist = track.artist
    if ('album' in track && track.album) data.album = track.album
    if (track.duration) data.duration = track.duration
    if ('isrc' in track && track.isrc && typeof track.isrc === 'string') data.isrc = track.isrc
    if (track.external_ids && Object.keys(track.external_ids).length > 0) {
      data.external_ids = track.external_ids
    }

    return useRequest<ImportResponse>(
      ImportApiRoutes.IMPORT,
      { data: data as Record<string, unknown>, method: 'POST' },
      { silent: false },
    )
  }

  const getProgress = async (jobId: string) => {
    return useRequest<ProgressResponse>(
      ImportApiRoutes.PROGRESS.replace(':jobId', jobId),
      { method: 'GET' },
      { silent: true },
    )
  }

  // ── Artist Discography Search ─────────────────────────────────

  const searchArtist = async (name: string) => {
    return useRequest<ArtistSearchResponse>(
      `${ImportApiRoutes.ARTIST}?name=${encodeURIComponent(name)}`,
      { method: 'GET' },
      { silent: true },
    )
  }

  // ── Batch Import ─────────────────────────────────────────────

  const batchImport = async (tracks: BatchImportItem[]) => {
    return useRequest<BatchImportResponse>(
      ImportApiRoutes.BATCH,
      { data: { tracks }, method: 'POST' },
      { silent: false },
    )
  }

  const getBatchProgress = async (batchId: string) => {
    return useRequest<BatchProgressResponse>(
      ImportApiRoutes.BATCH_PROGRESS.replace(':batchId', batchId),
      { method: 'GET' },
      { silent: true },
    )
  }

  return {
    batchImport,
    getBatchProgress,
    getProgress,
    importSpotifyMetadata,
    importTrack,
    search,
    searchArtist,
  }
}
