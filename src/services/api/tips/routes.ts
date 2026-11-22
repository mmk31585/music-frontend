import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import type { CreateTipRequest, Tip } from './types'

import { TipsApiRoutes } from './enums'

export const useTipsApi = () => {
  const createTip = async (
    payload: CreateTipRequest,
    config?: UseRequestConfig<{ redirect_url: string; tip: Tip }>,
  ) => {
    return useRequest<{ redirect_url: string; tip: Tip }>(
      TipsApiRoutes.CREATE,
      { data: payload, method: 'POST' },
      { silent: false, ...config },
    )
  }

  const listSent = async (config?: UseRequestConfig<{ tips: Tip[] }>) => {
    return useRequest<{ tips: Tip[] }>(
      TipsApiRoutes.SENT,
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  const listReceived = async (
    artistId: string,
    config?: UseRequestConfig<{ tips: Tip[]; total_cents: number }>,
  ) => {
    return useRequest<{ tips: Tip[]; total_cents: number }>(
      TipsApiRoutes.RECEIVED.replace(':artist_id', artistId),
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  return { createTip, listReceived, listSent }
}
