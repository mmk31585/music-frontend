/**
 * Playback-event client.
 *
 * NOTE: Backend routes POST /playback-events and POST /playback-events/batch
 * do not exist yet (no matching handlers in the Go backend). Events are
 * queued locally and flush() calls api.sendBatch(), which silently fails
 * (silent: true) against a non-existent endpoint. This client is a stub
 * awaiting backend implementation — do not rely on events being persisted.
 */
import { computed, ref } from 'vue'

import { usePlaybackEventsApi } from '@/services/api/playback-events'

import { useAnonymousId } from './useAnonymousId'

const MAX_QUEUE_SIZE = 100
const TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
const QUEUE_KEY = 'moja_playback_events_queue'

interface QueuedEvent {
  event: import('@/services/api/playback-events/types').PlaybackEvent
  queuedAt: number
}

export function usePlaybackEvents() {
  const api = usePlaybackEventsApi()
  const { getOrCreate: getAnonId } = useAnonymousId()
  const queue = ref<QueuedEvent[]>(parseQueue(localStorage.getItem(QUEUE_KEY)))
  let flushTimer: null | ReturnType<typeof setInterval> = null
  let isFlushing = false

  function saveQueue(): void {
    try {
      localStorage.setItem(QUEUE_KEY, serialize(queue.value))
    } catch {
      // Storage unavailable — in-memory only
    }
  }

  function enqueue(
    event: Omit<
      import('@/services/api/playback-events/types').PlaybackEvent,
      'play_session_id' | 'timestamp'
    >,
  ): void {
    const anonId = getAnonId()
    const now = new Date().toISOString()

    const entry: QueuedEvent = {
      event: {
        ...event,
        play_session_id: anonId,
        timestamp: now,
      },
      queuedAt: Date.now(),
    }

    // Dedupe by (play_session_id, type)
    const exists = queue.value.some(
      (q) =>
        q.event.play_session_id === entry.event.play_session_id &&
        q.event.type === entry.event.type,
    )
    if (exists) return

    queue.value.unshift(entry)
    if (queue.value.length > MAX_QUEUE_SIZE) {
      queue.value = queue.value.slice(0, MAX_QUEUE_SIZE)
    }
    saveQueue()
  }

  async function flush(): Promise<void> {
    if (isFlushing || queue.value.length === 0) return
    isFlushing = true

    try {
      const batch = [...queue.value]
      queue.value = []
      saveQueue()

      const payload = {
        events: batch.map((q) => q.event),
      }

      await api.sendBatch(payload as never)
    } catch {
      // Re-queue failed events
      const batch = [...queue.value]
      queue.value = []
      saveQueue()
      // Prepend failed events back to queue
      const failed = batch.filter((q) => Date.now() - q.queuedAt < TTL_MS)
      queue.value = [...failed, ...queue.value]
      saveQueue()
    } finally {
      isFlushing = false
    }
  }

  function startPeriodicFlush(intervalMs = 30000): void {
    stopPeriodicFlush()
    flushTimer = setInterval(() => {
      void flush()
    }, intervalMs)
  }

  function stopPeriodicFlush(): void {
    if (flushTimer) {
      clearInterval(flushTimer)
      flushTimer = null
    }
    void flush()
  }

  // Flush on visibility change and pagehide
  if (typeof window !== 'undefined') {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        void flush()
      }
    }
    const handlePageHide = () => {
      // Backend routes don't exist yet — flush is best-effort and silently fails.
      void flush()
    }
    window.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('pagehide', handlePageHide)
  }

  return {
    enqueue,
    flush,
    queueLength: computed(() => queue.value.length),
    startPeriodicFlush,
    stopPeriodicFlush,
  }
}

function parseQueue(raw: null | string): QueuedEvent[] {
  if (!raw) return []
  try {
    const arr = JSON.parse(raw)
    if (!Array.isArray(arr)) return []
    const now = Date.now()
    return arr.filter((e: QueuedEvent) => e && now - e.queuedAt < TTL_MS)
  } catch {
    return []
  }
}

function serialize(queue: QueuedEvent[]): string {
  return JSON.stringify(queue)
}
