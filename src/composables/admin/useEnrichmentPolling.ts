import { onUnmounted, ref } from 'vue'

import type { DraftDetailResponse } from '@/services/api/ingestion/types'

import { useIngestionApi } from '@/services/api/ingestion/routes'

export interface PollingOptions {
  intervalMs?: number
  maxAttempts?: number
  onComplete?: (detail: DraftDetailResponse) => void
  onError?: (err: unknown) => void
  onTimeout?: () => void
}

const DEFAULT_INTERVAL_MS = 2000
const DEFAULT_MAX_ATTEMPTS = 30

export function useEnrichmentPolling() {
  const ingestionApi = useIngestionApi()
  const polling = ref(false)
  const attempts = ref(0)

  let timer: null | ReturnType<typeof setTimeout> = null
  let runId = 0

  function isInProgressStatus(status: string): boolean {
    return status === 'enriching' || status === 'refetching'
  }

  function start(draftId: string, options?: PollingOptions) {
    stop()
    const currentRun = ++runId
    const intervalMs = options?.intervalMs ?? DEFAULT_INTERVAL_MS
    const maxAttempts = options?.maxAttempts ?? DEFAULT_MAX_ATTEMPTS
    const onComplete = options?.onComplete ?? (() => {})
    const onError = options?.onError ?? (() => {})
    const onTimeout = options?.onTimeout ?? (() => {})

    polling.value = true
    attempts.value = 0

    const scheduleNext = () => {
      if (currentRun !== runId) return
      timer = setTimeout(async () => {
        if (currentRun !== runId) return
        attempts.value++
        try {
          const detail = await ingestionApi.getDraftDetail(draftId)
          if (currentRun !== runId) return
          if (detail && !isInProgressStatus(detail.status)) {
            stop()
            onComplete(detail)
            return
          }
        } catch (err) {
          if (currentRun !== runId) return
          onError(err)
        }
        if (currentRun !== runId) return
        if (attempts.value >= maxAttempts) {
          stop()
          onTimeout()
          return
        }
        scheduleNext()
      }, intervalMs)
    }

    scheduleNext()
  }

  function stop() {
    runId++
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
    polling.value = false
    attempts.value = 0
  }

  onUnmounted(stop)

  return { attempts, polling, start, stop }
}
