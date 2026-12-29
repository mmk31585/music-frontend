import type { AxiosRequestConfig } from 'axios'

import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { IngestionApiRoutes } from './enums'
import {
  type AlbumSearchResult,
  AlbumSearchResultSchema,
  type ArtistSearchResult,
  ArtistSearchResultSchema,
  type DeleteDraftResponse,
  DeleteDraftResponseSchema,
  type DraftDetailResponse,
  DraftDetailResponseSchema,
  DraftListItemSchema,
  type EnrichmentResult,
  EnrichmentResultSchema,
  type FinalizeResult,
  FinalizeResultSchema,
  type IngestionConfig,
  IngestionConfigSchema,
  type IngestionStats,
  IngestionStatsSchema,
  type ListDraftsResponse,
  type PrepareUploadResponse,
  PrepareUploadResponseSchema,
  type SaveFinalMetadataRequest,
  type UploadResponse,
  UploadResponseSchema,
} from './types'

export const useIngestionApi = () => {
  const uploadAudio = async (
    file: File,
    config?: UseRequestConfig<UploadResponse>,
    requestConfig?: Pick<AxiosRequestConfig, 'onUploadProgress' | 'signal'>,
  ) => {
    const formData = new FormData()
    formData.append('audio', file)

    return useRequest<UploadResponse>(
      IngestionApiRoutes.ADMIN_UPLOAD,
      {
        data: formData,
        method: 'POST',
        ...requestConfig,
      },
      {
        schema: UploadResponseSchema,
        silent: false,
        ...config,
      },
    )
  }

  const prepareUpload = async (
    filename: string,
    contentType: string,
    size: number,
    config?: UseRequestConfig<PrepareUploadResponse>,
    requestConfig?: Pick<AxiosRequestConfig, 'signal'>,
  ) => {
    return useRequest<PrepareUploadResponse>(
      IngestionApiRoutes.ADMIN_UPLOAD_URL,
      {
        data: { contentType, filename, size },
        method: 'POST',
        ...requestConfig,
      },
      {
        schema: PrepareUploadResponseSchema,
        silent: false,
        ...config,
      },
    )
  }

  const completeUpload = async (
    draftId: string,
    key: string,
    config?: UseRequestConfig<UploadResponse>,
    requestConfig?: Pick<AxiosRequestConfig, 'signal'>,
  ) => {
    return useRequest<UploadResponse>(
      IngestionApiRoutes.ADMIN_UPLOAD_COMPLETE,
      {
        data: { draftId, key },
        method: 'POST',
        ...requestConfig,
      },
      {
        schema: UploadResponseSchema,
        silent: false,
        ...config,
      },
    )
  }

  const listDrafts = async (
    params?: { limit?: number; page?: number; sort?: string; status?: string },
    config?: UseRequestConfig<ListDraftsResponse>,
  ) => {
    const query = new URLSearchParams()
    if (params?.status) query.set('status', params.status)
    if (params?.sort) query.set('sort', params.sort)
    if (params?.page) query.set('page', String(params.page))
    if (params?.limit) query.set('limit', String(params.limit))
    const qs = query.toString()

    return useRequest<ListDraftsResponse>(
      `${IngestionApiRoutes.ADMIN_DRAFTS}${qs ? `?${qs}` : ''}`,
      { method: 'GET' },
      {
        // Use per-item schema so request-factory's pagination handler validates correctly
        schema: DraftListItemSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getDraftDetail = async (id: string, config?: UseRequestConfig<DraftDetailResponse>) => {
    return useRequest<DraftDetailResponse>(
      `${IngestionApiRoutes.ADMIN_DRAFTS}/${id}`,
      { method: 'GET' },
      {
        schema: DraftDetailResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  const enrichDraft = async (id: string, scope?: string[], config?: UseRequestConfig<any>) => {
    const body = scope && scope.length > 0 ? { scope } : undefined
    return useRequest<any>(
      IngestionApiRoutes.ADMIN_ENRICH.replace(':id', id),
      { data: body, method: 'POST' },
      { silent: false, ...config },
    )
  }

  const getDraftSuggestions = async (id: string, config?: UseRequestConfig<EnrichmentResult>) => {
    return useRequest<EnrichmentResult>(
      IngestionApiRoutes.ADMIN_SUGGESTIONS.replace(':id', id),
      { method: 'GET' },
      {
        schema: EnrichmentResultSchema,
        silent: true,
        ...config,
      },
    )
  }

  const updateDraftMetadata = async (
    id: string,
    data: { album?: string; artist?: string; title?: string },
    config?: UseRequestConfig<any>,
  ) => {
    return useRequest<any>(
      IngestionApiRoutes.ADMIN_UPDATE_METADATA.replace(':id', id),
      { data, method: 'PATCH' },
      { silent: false, ...config },
    )
  }

  const saveFinalMetadata = async (
    id: string,
    data: SaveFinalMetadataRequest,
    config?: UseRequestConfig<any>,
  ) => {
    return useRequest<any>(
      IngestionApiRoutes.ADMIN_FINAL_METADATA.replace(':id', id),
      { data, method: 'PATCH' },
      { silent: false, ...config },
    )
  }

  const rejectDraft = async (id: string, reason?: string, config?: UseRequestConfig<any>) => {
    return useRequest<any>(
      IngestionApiRoutes.ADMIN_REJECT.replace(':id', id),
      { data: { reason: reason ?? '' }, method: 'POST' },
      { silent: false, ...config },
    )
  }

  const searchArtists = async (q: string, config?: UseRequestConfig<ArtistSearchResult[]>) => {
    return useRequest<ArtistSearchResult, true>(
      `${IngestionApiRoutes.ADMIN_ARTISTS_SEARCH}?q=${encodeURIComponent(q)}`,
      { method: 'GET' },
      { schema: ArtistSearchResultSchema, silent: true, ...config },
    )
  }

  const searchAlbums = async (q: string, config?: UseRequestConfig<AlbumSearchResult[]>) => {
    return useRequest<AlbumSearchResult, true>(
      `${IngestionApiRoutes.ADMIN_ALBUMS_SEARCH}?q=${encodeURIComponent(q)}`,
      { method: 'GET' },
      { schema: AlbumSearchResultSchema, silent: true, ...config },
    )
  }

  const finalizeDraft = async (id: string, config?: UseRequestConfig<FinalizeResult>) => {
    return useRequest<FinalizeResult>(
      IngestionApiRoutes.ADMIN_FINALIZE.replace(':id', id),
      { method: 'POST' },
      { schema: FinalizeResultSchema, silent: false, ...config },
    )
  }

  const uploadDraftImage = async (
    draftId: string,
    entity: string,
    file: File,
    config?: UseRequestConfig<{ url: string }>,
    requestConfig?: Pick<AxiosRequestConfig, 'onUploadProgress' | 'signal'>,
  ) => {
    const formData = new FormData()
    formData.append('image', file)

    return useRequest<{ url: string }>(
      IngestionApiRoutes.ADMIN_UPLOAD_IMAGE.replace(':id', draftId).replace(':entity', entity),
      {
        data: formData,
        method: 'POST',
        ...requestConfig,
      },
      {
        silent: false,
        ...config,
      },
    )
  }

  const getIngestionStats = async (config?: UseRequestConfig<IngestionStats>) => {
    return useRequest<IngestionStats>(
      IngestionApiRoutes.ADMIN_STATS,
      { method: 'GET' },
      { schema: IngestionStatsSchema, silent: true, ...config },
    )
  }

  const getIngestionConfig = async (config?: UseRequestConfig<IngestionConfig>) => {
    return useRequest<IngestionConfig>(
      IngestionApiRoutes.ADMIN_CONFIG,
      { method: 'GET' },
      { schema: IngestionConfigSchema, silent: true, ...config },
    )
  }

  const triggerCleanup = async (config?: UseRequestConfig<any>) => {
    return useRequest<any>(
      IngestionApiRoutes.ADMIN_CLEANUP,
      { method: 'POST' },
      { silent: false, ...config },
    )
  }

  const deleteDraft = async (id: string, config?: UseRequestConfig<DeleteDraftResponse>) => {
    const trimmedId = id.trim()
    if (!trimmedId) {
      throw new Error('شناسه پیش‌نویس نامعتبر است.')
    }
    return useRequest<DeleteDraftResponse>(
      IngestionApiRoutes.ADMIN_DELETE_DRAFT.replace(':id', encodeURIComponent(trimmedId)),
      { method: 'DELETE' },
      {
        schema: DeleteDraftResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  return {
    completeUpload,
    deleteDraft,
    enrichDraft,
    finalizeDraft,
    getDraftDetail,
    getDraftSuggestions,
    getIngestionConfig,
    getIngestionStats,
    listDrafts,
    prepareUpload,
    rejectDraft,
    saveFinalMetadata,
    searchAlbums,
    searchArtists,
    triggerCleanup,
    updateDraftMetadata,
    uploadAudio,
    uploadDraftImage,
  }
}
