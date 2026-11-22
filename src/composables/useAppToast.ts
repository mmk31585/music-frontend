import { useToast } from 'primevue/usetoast'

import { translateMessage } from '@/utils/message-translations'

const DEFAULT_LIFETIME = 4000
const ERROR_LIFETIME = 6000

export type AppToast = ReturnType<typeof useAppToast>

export function useAppToast() {
  const toast = useToast()

  function success(detail: string, summary?: string) {
    toast.add({
      detail: translateMessage(detail) ?? detail,
      life: DEFAULT_LIFETIME,
      severity: 'success',
      summary: summary || 'Success',
    })
  }

  function error(detail: string, summary?: string) {
    toast.add({
      detail: translateMessage(detail) ?? detail,
      life: ERROR_LIFETIME,
      severity: 'error',
      summary: summary || 'Error',
    })
  }

  function info(detail: string, summary?: string) {
    toast.add({
      detail: translateMessage(detail) ?? detail,
      life: DEFAULT_LIFETIME,
      severity: 'info',
      summary: summary || 'Info',
    })
  }

  function warn(detail: string, summary?: string) {
    toast.add({
      detail: translateMessage(detail) ?? detail,
      life: DEFAULT_LIFETIME,
      severity: 'warn',
      summary: summary || 'Warning',
    })
  }

  function apiError(err: any, fallback?: string) {
    const e = err as Record<string, any>
    const response = e.response as Record<string, any> | undefined
    const data = response?.data as Record<string, any> | undefined
    const message = data?.error || data?.message || e?.message || fallback || 'Something went wrong'
    error(message, 'خطا در درخواست')
  }

  return { apiError, error, info, success, toast, warn }
}
