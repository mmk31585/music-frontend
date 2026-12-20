import type { AxiosRequestConfig } from 'axios'

import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'
import { apiReplaceParams } from '@/utils/api-replace-params'

import { MediaApiRoutes } from './enums'
import { type Media, type UploadResponse, UploadResponseSchema } from './types'

export type UploadFieldName =
  | 'albumCover'
  | 'artistImage'
  | 'playlistCover'
  | 'trackAudio'
  | 'trackCover'
  | 'video'
  | 'videoAudio'

export const useMediaApi = () => {
  const uploadAdminMedia = async (
    fieldName: UploadFieldName,
    file: File,
    config?: UseRequestConfig<UploadResponse>,
    requestConfig?: Pick<AxiosRequestConfig, 'onUploadProgress' | 'signal'>,
  ) => {
    const formData = new FormData()

    formData.append(fieldName, file)

    return useRequest<UploadResponse>(
      MediaApiRoutes.ADMIN_UPLOAD,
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

  const listAdminMedia = async (config?: UseRequestConfig<Media[]>) => {
    return useRequest<Media, true>(
      MediaApiRoutes.ADMIN_LIST,
      { method: 'GET' },
      { silent: false, ...config },
    )
  }

  const deleteAdminMedia = async (id: string, config?: UseRequestConfig<any>) => {
    return useRequest(
      apiReplaceParams(MediaApiRoutes.ADMIN_DELETE, { id }),
      { method: 'DELETE' },
      { silent: false, ...config },
    )
  }

  return {
    deleteAdminMedia,
    listAdminMedia,
    uploadAdminMedia,
  }
}
