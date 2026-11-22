import { useRequest } from '@/composables/useRequest'
import { apiReplaceParams } from '@/utils/api-replace-params'

import type { UserProps } from './types'

import { UserApiRoutes } from './enums'

export const useUserApi = () => {
  const getPublicUserProfile = async (id: string) => {
    return useRequest<UserProps>(apiReplaceParams(UserApiRoutes.PUBLIC_PROFILE, { id }), {
      method: 'GET',
    })
  }

  return { getPublicUserProfile }
}
