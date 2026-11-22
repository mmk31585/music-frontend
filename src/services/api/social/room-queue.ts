import { useRequest } from '@/composables/useRequest'

export interface QueueCandidate {
  created_at: string
  has_voted: boolean
  id: string
  room_id: string
  suggested_by: { avatar_url?: string; id: string; username: string }
  track: TrackSummary
  vote_count: number
}

export interface QueueState {
  candidates: QueueCandidate[]
  now_playing: null | RoomNowPlaying
}

export interface RoomNowPlaying {
  source: 'autofill' | 'vote'
  started_at: string
  suggested_by?: { id: string; username: string }
  track: TrackSummary
}

export interface TrackSummary {
  album_title?: null | string
  artist_name: string
  cover_url?: null | string
  duration_seconds?: null | number
  id: string
  title: string
}

export async function castVote(roomId: string, candidateId: string): Promise<void> {
  return useRequest<void>(`/social/rooms/${roomId}/queue/${candidateId}/vote`, { method: 'POST' })
}

export async function getQueueState(roomId: string): Promise<QueueState> {
  return useRequest<QueueState>(
    `/social/rooms/${roomId}/queue/state`,
    { method: 'GET' },
    { silent: true },
  )
}

export async function removeVote(roomId: string, candidateId: string): Promise<void> {
  return useRequest<void>(`/social/rooms/${roomId}/queue/${candidateId}/vote`, { method: 'DELETE' })
}

export async function reportTrackEnded(roomId: string, trackId: string): Promise<void> {
  return useRequest<void>(`/social/rooms/${roomId}/track-ended`, {
    data: { track_id: trackId },
    method: 'POST',
  })
}

export async function suggestTrack(roomId: string, trackId: string): Promise<void> {
  return useRequest<void>(`/social/rooms/${roomId}/queue/suggest`, {
    data: { track_id: trackId },
    method: 'POST',
  })
}
