import { ref } from 'vue'

import type {
  ContentReportCategory,
  FeedbackArea,
  FeedbackCategory,
  ReportEntityType,
} from '@/services/api/reporting'

export interface ReportDialogPayload {
  area?: FeedbackArea
  category?: ContentReportCategory | FeedbackCategory
  entityId?: string
  entityTitle?: string
  entityType?: ReportEntityType
  mode: 'content' | 'feedback'
  subject?: string
}

const visible = ref(false)
const payload = ref<ReportDialogPayload>({ mode: 'feedback' })

export function useReportDialog() {
  function open(options: ReportDialogPayload) {
    payload.value = { ...options }
    visible.value = true
  }

  function openContentReport(options: {
    category?: ContentReportCategory
    entityId?: string
    entityTitle?: string
    entityType: ReportEntityType
  }) {
    open({
      category: options.category,
      entityId: options.entityId,
      entityTitle: options.entityTitle,
      entityType: options.entityType,
      mode: 'content',
    })
  }

  function openFeedback(options?: {
    area?: FeedbackArea
    category?: FeedbackCategory
    subject?: string
  }) {
    open({
      area: options?.area,
      category: options?.category,
      mode: 'feedback',
      subject: options?.subject,
    })
  }

  function close() {
    visible.value = false
  }

  return {
    close,
    open,
    openContentReport,
    openFeedback,
    payload,
    visible,
  }
}
