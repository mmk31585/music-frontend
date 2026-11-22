import type { AxiosRequestConfig } from 'axios'

import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { VideoApiRoutes } from './enums'
import {
  type CreateEditPayload,
  type ExploreResponse,
  ExploreResponseSchema,
  type LikedTrackItem,
  type LikeVisibilityPayload,
  type MusicStatusResponse,
  type UploadEditResponse,
  UploadEditResponseSchema,
  type VideoItem,
  type VideoJobStatus,
  VideoJobStatusSchema,
} from './types'

export const useVideoApi = () => {
  // ── Admin methods ────────────────────────────────────────────────────
  const adminGetVideos = async (
    params?: { limit?: number; offset?: number },
    config?: UseRequestConfig<ExploreResponse>,
  ) => {
    return useRequest<ExploreResponse>(
      '/admin/videos',
      { method: 'GET', params },
      { schema: ExploreResponseSchema, silent: true, ...config },
    )
  }

  const adminUpdateVideo = async (
    id: string,
    payload: {
      description?: string
      is_approved?: boolean
      is_public?: boolean
      status?: string
      title?: string
      type?: string
    },
    config?: UseRequestConfig<VideoItem>,
  ) => {
    return useRequest<VideoItem>(`/admin/videos/${id}`, { data: payload, method: 'PUT' }, config)
  }

  const adminDeleteVideo = async (id: string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(`/admin/videos/${id}`, { method: 'DELETE' }, config)
  }

  const adminApproveVideo = async (id: string, config?: UseRequestConfig<VideoItem>) => {
    return useRequest<VideoItem>(`/admin/videos/${id}/approve`, { method: 'POST' }, config)
  }

  // ── Admin comment methods ────────────────────────────────────────────
  interface AdminCommentItem {
    author_name: string
    content: string
    created_at: string
    id: string
    updated_at: string
    user_id: string
    video_id: string
  }

  const adminGetVideoComments = async (
    videoId: string,
    params?: { limit?: number; offset?: number },
    config?: UseRequestConfig<{ items: AdminCommentItem[]; total: number }>,
  ) => {
    return useRequest<{ items: AdminCommentItem[]; total: number }>(
      `/admin/videos/${videoId}/comments`,
      { method: 'GET', params },
      { silent: true, ...config },
    )
  }

  const adminUpdateComment = async (
    commentId: string,
    payload: { content: string },
    config?: UseRequestConfig<void>,
  ) => {
    return useRequest<void>(
      `/admin/comments/${commentId}`,
      { data: payload, method: 'PUT' },
      config,
    )
  }

  const adminDeleteComment = async (commentId: string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(`/admin/comments/${commentId}`, { method: 'DELETE' }, config)
  }

  // ── Public / user methods ────────────────────────────────────────────
  const getExploreVideos = async (
    params?: { limit?: number; offset?: number },
    config?: UseRequestConfig<ExploreResponse>,
  ) => {
    return useRequest<ExploreResponse>(
      VideoApiRoutes.EXPLORE,
      { method: 'GET', params },
      { schema: ExploreResponseSchema, silent: true, ...config },
    )
  }

  const getTrackVideos = async (trackId: string, config?: UseRequestConfig<ExploreResponse>) => {
    return useRequest<ExploreResponse>(
      VideoApiRoutes.TRACK_VIDEOS.replace(':trackId', trackId),
      { method: 'GET' },
      { schema: ExploreResponseSchema, silent: true, ...config },
    )
  }

  const getVideoJobStatus = async (jobId: string, config?: UseRequestConfig<VideoJobStatus>) => {
    return useRequest<VideoJobStatus>(
      VideoApiRoutes.VIDEO_JOB.replace(':jobId', jobId),
      { method: 'GET' },
      { schema: VideoJobStatusSchema, silent: true, ...config },
    )
  }

  const likeVideo = async (videoId: string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      VideoApiRoutes.VIDEO_LIKE.replace(':id', videoId),
      { method: 'POST' },
      { silent: false, ...config },
    )
  }

  const unlikeVideo = async (videoId: string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      VideoApiRoutes.VIDEO_LIKE.replace(':id', videoId),
      { method: 'DELETE' },
      { silent: false, ...config },
    )
  }

  const viewVideo = async (videoId: string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      VideoApiRoutes.VIDEO_VIEW.replace(':id', videoId),
      { method: 'POST' },
      config,
    )
  }

  const uploadEdit = async (
    payload: CreateEditPayload,
    config?: UseRequestConfig<UploadEditResponse>,
  ) => {
    return useRequest<UploadEditResponse>(
      VideoApiRoutes.UPLOAD_EDIT,
      { data: payload, method: 'POST' },
      { schema: UploadEditResponseSchema, silent: false, ...config },
    )
  }

  const uploadVideoFile = async (
    file: File,
    metadata: {
      description?: string
      title?: string
      track_end_ms?: number
      track_id: number | string
      track_start_ms?: number
    },
    config?: UseRequestConfig<UploadEditResponse>,
    requestConfig?: Pick<AxiosRequestConfig, 'onUploadProgress' | 'signal'>,
  ) => {
    const formData = new FormData()
    formData.append('video', file)
    formData.append('track_id', String(metadata.track_id))
    if (metadata.title) formData.append('title', metadata.title)
    if (metadata.description) formData.append('description', metadata.description)
    if (metadata.track_start_ms !== undefined)
      formData.append('track_start_ms', String(metadata.track_start_ms))
    if (metadata.track_end_ms !== undefined)
      formData.append('track_end_ms', String(metadata.track_end_ms))

    return useRequest<UploadEditResponse>(
      VideoApiRoutes.UPLOAD_EDIT,
      {
        data: formData,
        method: 'POST',
        ...requestConfig,
      },
      { schema: UploadEditResponseSchema, silent: false, ...config },
    )
  }

  const getMusicStatus = async (userId: string, config?: UseRequestConfig<MusicStatusResponse>) => {
    return useRequest<MusicStatusResponse>(
      `/users/${userId}/music-status`,
      { method: 'GET' },
      config,
    )
  }

  const updateMusicStatus = async (
    payload: { track_id: string },
    config?: UseRequestConfig<void>,
  ) => {
    return useRequest<void>(
      VideoApiRoutes.MUSIC_STATUS,
      { data: payload, method: 'PUT' },
      { silent: true, ...config },
    )
  }

  const clearMusicStatus = async (config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      VideoApiRoutes.MUSIC_STATUS,
      { method: 'DELETE' },
      { silent: true, ...config },
    )
  }

  const setLikeVisibility = async (
    trackId: string,
    payload: LikeVisibilityPayload,
    config?: UseRequestConfig<void>,
  ) => {
    return useRequest<void>(
      VideoApiRoutes.LIKE_VISIBILITY.replace(':id', trackId),
      { data: payload, method: 'PUT' },
      { silent: false, ...config },
    )
  }

  const getUserVideos = async (
    userId: string,
    params?: { limit?: number; offset?: number },
    config?: UseRequestConfig<ExploreResponse>,
  ) => {
    return useRequest<ExploreResponse>(
      VideoApiRoutes.USER_VIDEOS.replace(':userId', userId),
      { method: 'GET', params },
      config,
    )
  }

  const getLikedTracksPublic = async (
    userId: string,
    params?: { limit?: number; offset?: number },
    config?: UseRequestConfig<{ items: LikedTrackItem[] }>,
  ) => {
    return useRequest<{ items: LikedTrackItem[] }>(
      VideoApiRoutes.LIKED_TRACKS.replace(':userId', userId),
      { method: 'GET', params },
      config,
    )
  }

  return {
    adminApproveVideo,
    adminDeleteComment,
    adminDeleteVideo,
    adminGetVideoComments,
    // Admin
    adminGetVideos,
    adminUpdateComment,
    adminUpdateVideo,
    clearMusicStatus,
    // Public / user
    getExploreVideos,
    getLikedTracksPublic,
    getMusicStatus,
    getTrackVideos,
    getUserVideos,
    getVideoJobStatus,
    likeVideo,
    setLikeVisibility,
    unlikeVideo,
    updateMusicStatus,
    uploadEdit,
    uploadVideoFile,
    viewVideo,
  }
}
