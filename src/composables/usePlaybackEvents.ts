/**
 * Playback-event client.
 *
 * Aligns with backend `POST /events` (single event, no batch route).
 * Only `playback_started` (from `started`) and `qualified_play` (from
 * `completed`) are supported by the backend; other client lifecycle events
 * are kept only in the local dedupe queue and skipped on flush.
 */
import { computed, ref } from 'vue'

import type {
  BackendPlaybackEventPayload,
  BackendPlaybackEventType,
  PlaybackEvent,
} from '@/services/api/playback-events/types'

import { usePlaybackEventsApi } from '@/services/api/playback-events'

import { useAnonymousId } from './useAnonymousId'

const MAX_QUEUE_SIZE = 100
const TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
const QUEUE_KEY = 'moja_playback_events_queue'
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface QueuedEvent {
  event: PlaybackEvent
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

  function enqueue(event: Omit<PlaybackEvent, 'play_session_id' | 'timestamp'>): void {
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

    const batch = [...queue.value]
    queue.value = []
    saveQueue()

    try {
      const anonId = getAnonId()
      const payloads = batch
        .map((q) => toBackendEvent(q.event, anonId))
        .filter((p): p is BackendPlaybackEventPayload => p !== null)

      for (const payload of payloads) {
        try {
          await api.sendEvent(payload)
        } catch {
          // Best-effort silent delivery; avoid infinite retries on 4xx rejections.
        }
      }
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

function toBackendEvent(
  event: PlaybackEvent,
  anonymousId: string,
): BackendPlaybackEventPayload | null {
  let eventType: BackendPlaybackEventType | null = null
  if (event.type === 'started') eventType = 'playback_started'
  else if (event.type === 'completed') eventType = 'qualified_play'
  if (!eventType) return null
  if (!UUID_RE.test(event.play_session_id) || !UUID_RE.test(event.track_id)) return null

  return {
    anonymous_id: anonymousId,
    event_type: eventType,
    listened_ms: Math.max(0, Math.round(event.position_ms ?? 0)),
    play_session_id: event.play_session_id,
    track_id: event.track_id,
  }
}
