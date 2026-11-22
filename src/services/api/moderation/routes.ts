import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { ModerationApiRoutes } from './enums'
import {
  type ContentFlag,
  type ContentReport,
  type ModerationAction,
  type ModerationStats,
} from './types'

export const useModerationApi = () => {
  const reportContent = async (
    payload: {
      description?: null | string
      reason: string
      target_id: string
      target_type: string
    },
    config?: UseRequestConfig<void>,
  ) => {
    return useRequest<void>(
      ModerationApiRoutes.REPORT,
      { data: payload, method: 'POST' },
      { silent: true, ...config },
    )
  }

  const getPendingReports = async (
    params?: { limit?: number; offset?: number },
    config?: UseRequestConfig<{ items: ContentReport[]; limit: number; offset: number }>,
  ) => {
    return useRequest<{ items: ContentReport[]; limit: number; offset: number }>(
      ModerationApiRoutes.PENDING,
      { method: 'GET', params },
      { silent: true, ...config },
    )
  }

  const getReportsByStatus = async (
    status: string,
    params?: { limit?: number; offset?: number },
    config?: UseRequestConfig<{ items: ContentReport[]; limit: number; offset: number }>,
  ) => {
    return useRequest<{ items: ContentReport[]; limit: number; offset: number }>(
      ModerationApiRoutes.BY_STATUS.replace(':status', status),
      { method: 'GET', params },
      { silent: true, ...config },
    )
  }

  const getReportDetail = async (
    id: string,
    config?: UseRequestConfig<{ report: ContentReport }>,
  ) => {
    return useRequest<{ report: ContentReport }>(
      ModerationApiRoutes.REPORT_DETAIL.replace(':id', id),
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  const resolveReport = async (
    id: string,
    status?: string,
    note?: string,
    config?: UseRequestConfig<void>,
  ) => {
    let query = ''
    const params = new URLSearchParams()
    if (status) params.set('status', status)
    if (note) params.set('note', note)
    const qs = params.toString()
    if (qs) query = '?' + qs
    return useRequest<void>(
      ModerationApiRoutes.RESOLVE.replace(':id', id) + query,
      { method: 'POST' },
      { silent: false, ...config },
    )
  }

  const bulkAction = async (
    ids: string[],
    action: string,
    note?: string,
    config?: UseRequestConfig<void>,
  ) => {
    return useRequest<void>(
      ModerationApiRoutes.BULK,
      { data: { action, ids, note }, method: 'POST' },
      { silent: false, ...config },
    )
  }

  const flagContent = async (
    payload: {
      expires_in_hours?: number
      flag_type: string
      target_id: string
      target_type: string
    },
    config?: UseRequestConfig<void>,
  ) => {
    return useRequest<void>(
      ModerationApiRoutes.FLAG,
      { data: payload, method: 'POST' },
      { silent: true, ...config },
    )
  }

  const getFlags = async (
    params?: { expired?: boolean; limit?: number; offset?: number },
    config?: UseRequestConfig<{ items: ContentFlag[]; limit: number; offset: number }>,
  ) => {
    return useRequest<{ items: ContentFlag[]; limit: number; offset: number }>(
      ModerationApiRoutes.FLAGS,
      { method: 'GET', params: { ...params, expired: params?.expired ? 'true' : undefined } },
      { silent: true, ...config },
    )
  }

  const getStats = async (config?: UseRequestConfig<{ stats: ModerationStats }>) => {
    return useRequest<{ stats: ModerationStats }>(
      ModerationApiRoutes.STATS,
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  const getActions = async (
    params?: { limit?: number; offset?: number; report_id?: string },
    config?: UseRequestConfig<{ items: ModerationAction[]; limit: number; offset: number }>,
  ) => {
    return useRequest<{ items: ModerationAction[]; limit: number; offset: number }>(
      ModerationApiRoutes.ACTIONS,
      { method: 'GET', params },
      { silent: true, ...config },
    )
  }

  return {
    bulkAction,
    flagContent,
    getActions,
    getFlags,
    getPendingReports,
    getReportDetail,
    getReportsByStatus,
    getStats,
    reportContent,
    resolveReport,
  }
}
