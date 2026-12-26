import { onMounted, onUnmounted, readonly, ref } from 'vue'

import type { QueueState } from '@/services/api/social/room-queue'

import {
  castVote,
  getQueueState,
  removeVote,
  reportTrackEnded,
  suggestTrack,
} from '@/services/api/social/room-queue'
import { wsClient } from '@/services/socket'

export interface PartyPositionEvent {
  paused?: boolean
  position_ms?: number
  track_id?: null | string
  user_id?: string
}

export function useRoomQueueSocket(roomId: string) {
  const queueState = ref<null | QueueState>(null)
  const isConnected = ref(false)
  // Track the playback context so we only report track-ended for this room
  const playbackContext = ref<null | { roomId: string; type: 'room' }>(null)
  const partyStatus = ref<null | string>(null)
  const partyPosition = ref<null | PartyPositionEvent>(null)
  const lastParticipantEvent = ref<null | { ts: number; type: 'joined' | 'left'; userId: string }>(
    null,
  )

  const unsubs: Array<() => void> = []
  let pollTimer: null | ReturnType<typeof setInterval> = null

  async function fetchState() {
    try {
      const state = await getQueueState(roomId)
      queueState.value = state
    } catch {
      // keep previous state on error
    }
  }

  function startPollingFallback() {
    if (pollTimer) return
    pollTimer = setInterval(() => {
      if (!wsClient.connected) {
        isConnected.value = false
        void fetchState()
      } else {
        isConnected.value = true
      }
    }, 8000)
  }

  function stopPollingFallback() {
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  }

  function setupSocket() {
    wsClient.connect()
    wsClient.subscribe(`room:${roomId}`)
    wsClient.subscribe(`party:${roomId}`)

    const on = <T = unknown>(event: string, fn: (payload: T) => void) => {
      const unsub = wsClient.on(event, fn as (msg: any) => void)
      if (typeof unsub === 'function') unsubs.push(unsub)
    }

    on('room.queue_updated', () => {
      void fetchState()
    })

    on('room.track_changed', () => {
      void fetchState()
    })

    on('party.track_changed', () => {
      void fetchState()
    })

    on<{ status?: string }>('party.status_changed', (msg) => {
      const status = msg?.status ?? (msg as { payload?: { status?: string } })?.payload?.status
      if (status) partyStatus.value = status
    })

    on('party.ended', () => {
      partyStatus.value = 'ended'
    })

    on<PartyPositionEvent & { payload?: PartyPositionEvent }>('party.position', (msg) => {
      const payload = msg?.payload ?? msg
      if (payload) partyPosition.value = { ...payload }
    })

    on<{ payload?: { user_id?: string }; user_id?: string }>('party.user_joined', (msg) => {
      const userId = msg?.payload?.user_id ?? msg?.user_id
      if (userId) lastParticipantEvent.value = { ts: Date.now(), type: 'joined', userId }
    })

    on<{ payload?: { user_id?: string }; user_id?: string }>('party.user_left', (msg) => {
      const userId = msg?.payload?.user_id ?? msg?.user_id
      if (userId) lastParticipantEvent.value = { ts: Date.now(), type: 'left', userId }
    })

    isConnected.value = Boolean(wsClient.connected)
  }

  function teardownSocket() {
    stopPollingFallback()
    while (unsubs.length > 0) {
      unsubs.pop()?.()
    }
    wsClient.unsubscribe(`room:${roomId}`)
    wsClient.unsubscribe(`party:${roomId}`)
    isConnected.value = false
  }

  onMounted(() => {
    void fetchState()
    setupSocket()
    startPollingFallback()
  })

  onUnmounted(() => {
    teardownSocket()
  })

  return {
    isConnected: readonly(isConnected),
    lastParticipantEvent: readonly(lastParticipantEvent),
    partyPosition: readonly(partyPosition),
    partyStatus: readonly(partyStatus),
    playbackContext,
    queueState: readonly(queueState),
    refresh: fetchState,
    reportEnded: async (trackId: string) => {
      const res = await reportTrackEnded(roomId, trackId)
      await fetchState()
      return res
    },
    suggest: async (trackId: string) => {
      const res = await suggestTrack(roomId, trackId)
      await fetchState()
      return res
    },
    unvote: async (candidateId: string) => {
      const res = await removeVote(roomId, candidateId)
      await fetchState()
      return res
    },
    vote: async (candidateId: string) => {
      const res = await castVote(roomId, candidateId)
      await fetchState()
      return res
    },
  }
}
