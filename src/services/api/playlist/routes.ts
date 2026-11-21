import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { PlaylistApiRoutes } from './enums'
import {
  type AddTrackPayload,
  type CollaboratorResponse,
  CollaboratorResponseSchema,
  type CreatePlaylistPayload,
  type PlaylistDetail,
  PlaylistDetailSchema,
  type PlaylistListItem,
  PlaylistListItemSchema,
} from './types'

export const usePlaylistsApi = () => {
  const listPublicPlaylists = async (config?: UseRequestConfig<PlaylistListItem[]>) => {
    return useRequest<PlaylistListItem, true>(
      PlaylistApiRoutes.LIST_PUBLIC,
      { method: 'GET' },
      { schema: PlaylistListItemSchema, silent: true, ...config },
    )
  }

  const getMyPlaylists = async (config?: UseRequestConfig<PlaylistListItem[]>) => {
    return useRequest<PlaylistListItem, true>(
      PlaylistApiRoutes.LIST_MY,
      { method: 'GET' },
      { schema: PlaylistListItemSchema, silent: true, ...config },
    )
  }

  const getPlaylist = async (id: string, config?: UseRequestConfig<PlaylistDetail>) => {
    return useRequest<PlaylistDetail>(
      PlaylistApiRoutes.GET.replace(':playlistId', id),
      { method: 'GET' },
      { schema: PlaylistDetailSchema, silent: true, ...config },
    )
  }

  const createPlaylist = async (
    payload: CreatePlaylistPayload,
    config?: UseRequestConfig<PlaylistDetail>,
  ) => {
    return useRequest<PlaylistDetail>(
      PlaylistApiRoutes.CREATE,
      { data: payload, method: 'POST' },
      { schema: PlaylistDetailSchema, silent: false, ...config },
    )
  }

  /**
   * Update playlist metadata.
   * Backend accepts: name, description, cover_url, is_public.
   * Collaborative toggle uses the dedicated setCollaborative endpoint.
   */
  const updatePlaylist = async (
    id: string,
    payload: Partial<CreatePlaylistPayload>,
    config?: UseRequestConfig<PlaylistDetail>,
  ) => {
    return useRequest<PlaylistDetail>(
      PlaylistApiRoutes.GET.replace(':playlistId', id),
      { data: payload, method: 'PUT' },
      { schema: PlaylistDetailSchema, silent: false, ...config },
    )
  }

  const deletePlaylist = async (id: string, config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      PlaylistApiRoutes.DELETE.replace(':playlistId', id),
      { method: 'DELETE' },
      { silent: false, ...config },
    )
  }

  const addTrack = async (
    playlistId: string,
    payload: AddTrackPayload,
    config?: UseRequestConfig<void>,
  ) => {
    return useRequest<void>(
      PlaylistApiRoutes.ADD_TRACK.replace(':playlistId', playlistId),
      { data: payload, method: 'POST' },
      { silent: false, ...config },
    )
  }

  const removeTrack = async (
    playlistId: string,
    trackId: string,
    config?: UseRequestConfig<void>,
  ) => {
    return useRequest<void>(
      PlaylistApiRoutes.REMOVE_TRACK.replace(':playlistId', playlistId).replace(
        ':trackId',
        trackId,
      ),
      { method: 'DELETE' },
      { silent: false, ...config },
    )
  }

  /**
   * Reorder a single track to a new position.
   * Backend expects { track_id, new_position } (1-indexed).
   */
  const reorderTracks = async (
    playlistId: string,
    trackId: string,
    newPosition: number,
    config?: UseRequestConfig<void>,
  ) => {
    return useRequest<void>(
      PlaylistApiRoutes.REORDER_TRACKS.replace(':playlistId', playlistId),
      { data: { new_position: newPosition, track_id: trackId }, method: 'PUT' },
      { silent: false, ...config },
    )
  }

  /**
   * Toggle collaborative mode.
   * Backend expects { collaborative: boolean }.
   */
  const setCollaborative = async (
    playlistId: string,
    collaborative: boolean,
    config?: UseRequestConfig<void>,
  ) => {
    return useRequest<void>(
      PlaylistApiRoutes.SET_COLLABORATIVE.replace(':playlistId', playlistId),
      { data: { collaborative }, method: 'PUT' },
      { silent: false, ...config },
    )
  }

  /**
   * List collaborators for a collaborative playlist.
   * Backend returns: { success: true, data: [{ user_id, added_at, is_creator }] }
   */
  const listCollaborators = async (
    playlistId: string,
    config?: UseRequestConfig<CollaboratorResponse[]>,
  ) => {
    return useRequest<CollaboratorResponse, true>(
      PlaylistApiRoutes.LIST_COLLABORATORS.replace(':playlistId', playlistId),
      { method: 'GET' },
      { schema: CollaboratorResponseSchema, silent: true, ...config },
    )
  }

  return {
    addTrack,
    createPlaylist,
    deletePlaylist,
    getMyPlaylists,
    getPlaylist,
    listCollaborators,
    listPublicPlaylists,
    removeTrack,
    reorderTracks,
    setCollaborative,
    updatePlaylist,
  }
}
