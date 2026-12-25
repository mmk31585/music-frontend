import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'
import { apiReplaceParams } from '@/utils/api-replace-params'

import type {
  ReportItem,
  ReportListParams,
  ReportListResponse,
  ReportSubmitResult,
  SubmitContentReportPayload,
  SubmitFeedbackPayload,
  UpdateReportStatusPayload,
} from './types'

import { ReportingApiRoutes } from './enums'

function normalizeReportDetail(raw: unknown): ReportItem {
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    if (obj.report && typeof obj.report === 'object') {
      const r = obj.report as Record<string, unknown>
      const history = Array.isArray(obj.history)
        ? obj.history
        : Array.isArray(obj.timeline)
          ? obj.timeline
          : Array.isArray(r.history)
            ? r.history
            : Array.isArray(r.timeline)
              ? r.timeline
              : []
      return { ...(r as unknown as ReportItem), history: history as ReportItem['history'] }
    }
    return raw as ReportItem
  }
  return raw as ReportItem
}

function normalizeReportList(raw: unknown, fallbackPage = 1): ReportListResponse {
  if (Array.isArray(raw)) {
    return {
      items: raw as ReportItem[],
      page: fallbackPage,
      total: raw.length,
    }
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    const items = (
      Array.isArray(obj.items)
        ? obj.items
        : Array.isArray(obj.reports)
          ? obj.reports
          : []
    ) as ReportItem[]
    const total = typeof obj.total === 'number' ? obj.total : items.length
    const page = typeof obj.page === 'number' ? obj.page : fallbackPage
    const limit = typeof obj.limit === 'number' ? obj.limit : undefined
    return { items, limit, page, total }
  }
  return { items: [], page: fallbackPage, total: 0 }
}

export const useReportingApi = () => {
  const submitContentReport = async (
    payload: SubmitContentReportPayload,
    config?: UseRequestConfig<Record<string, unknown>>,
  ): Promise<ReportSubmitResult> => {
    const res = await useRequest<Record<string, unknown>>(
      ReportingApiRoutes.CONTENT_REPORT,
      {
        data: payload,
        method: 'POST',
      },
      {
        silent: true,
        ...config,
      },
    )
    const inner = (res?.report ?? res) as Record<string, unknown>
    return {
      id: String(inner?.id ?? ''),
      status: typeof inner?.status === 'string' ? inner.status : undefined,
      tracking_code: String(inner?.tracking_code ?? inner?.trackingCode ?? ''),
    }
  }

  const submitFeedback = async (
    payload: SubmitFeedbackPayload,
    config?: UseRequestConfig<Record<string, unknown>>,
  ): Promise<ReportSubmitResult> => {
    const res = await useRequest<Record<string, unknown>>(
      ReportingApiRoutes.FEEDBACK,
      {
        data: payload,
        method: 'POST',
      },
      {
        silent: true,
        ...config,
      },
    )
    const inner = (res?.report ?? res) as Record<string, unknown>
    return {
      id: String(inner?.id ?? ''),
      status: typeof inner?.status === 'string' ? inner.status : undefined,
      tracking_code: String(inner?.tracking_code ?? inner?.trackingCode ?? ''),
    }
  }

  const listMyReports = async (
    params?: ReportListParams,
    config?: UseRequestConfig<unknown>,
  ): Promise<ReportListResponse> => {
    const raw = await useRequest<unknown>(
      ReportingApiRoutes.MY_REPORTS,
      { method: 'GET', params },
      { silent: true, ...config },
    )
    return normalizeReportList(raw, params?.page ?? 1)
  }

  const getMyReport = async (
    id: string,
    config?: UseRequestConfig<unknown>,
  ): Promise<ReportItem> => {
    const raw = await useRequest<unknown>(
      apiReplaceParams(ReportingApiRoutes.MY_REPORT_BY_ID, { id }),
      { method: 'GET' },
      { silent: true, ...config },
    )
    return normalizeReportDetail(raw)
  }

  const adminListReports = async (
    params?: ReportListParams,
    config?: UseRequestConfig<unknown>,
  ): Promise<ReportListResponse> => {
    const raw = await useRequest<unknown>(
      ReportingApiRoutes.ADMIN_REPORTS,
      { method: 'GET', params },
      { silent: true, ...config },
    )
    return normalizeReportList(raw, params?.page ?? 1)
  }

  const adminGetReport = async (
    id: string,
    config?: UseRequestConfig<unknown>,
  ): Promise<ReportItem> => {
    const raw = await useRequest<unknown>(
      apiReplaceParams(ReportingApiRoutes.ADMIN_REPORT_BY_ID, { id }),
      { method: 'GET' },
      { silent: true, ...config },
    )
    return normalizeReportDetail(raw)
  }

  const adminUpdateReportStatus = async (
    id: string,
    payload: UpdateReportStatusPayload,
    config?: UseRequestConfig<unknown>,
  ): Promise<ReportItem> => {
    const raw = await useRequest<unknown>(
      apiReplaceParams(ReportingApiRoutes.ADMIN_REPORT_STATUS, { id }),
      {
        data: payload,
        method: 'PATCH',
      },
      { silent: true, ...config },
    )
    return normalizeReportDetail(raw)
  }

  return {
    adminGetReport,
    adminListReports,
    adminUpdateReportStatus,
    getMyReport,
    listMyReports,
    submitContentReport,
    submitFeedback,
  }
}
