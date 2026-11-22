import { useRequest } from '@/composables/useRequest'

export interface HandRaiseData {
  created_at: string
  id: string
  room_id: string
  status: string
  user_id: string
}

export interface StageMember {
  joined_at: string
  muted: boolean
  role: 'host' | 'listener' | 'speaker'
  room_id: string
  user_id: string
}

export interface StageState {
  host: StageMember & { avatar_url?: string; username?: string }
  my_hand_raised: boolean
  my_role: 'host' | 'listener' | 'speaker'
  pending_hand_raises: (HandRaiseData & { avatar_url?: string; username?: string })[]
  speakers: (StageMember & { avatar_url?: string; username?: string })[]
}

export interface StageStateResponse {
  host: StageMember
  pending_requests: HandRaiseData[]
  speakers: StageMember[]
}

export async function approveHand(roomId: string, userId: string): Promise<void> {
  return useRequest<void>(`/social/rooms/${roomId}/stage/${userId}/approve`, { method: 'POST' })
}

export async function denyHand(roomId: string, userId: string): Promise<void> {
  return useRequest<void>(`/social/rooms/${roomId}/stage/${userId}/deny`, { method: 'POST' })
}

export async function getStageState(roomId: string): Promise<StageStateResponse> {
  return useRequest<StageStateResponse>(
    `/social/rooms/${roomId}/stage`,
    { method: 'GET' },
    { silent: true },
  )
}

export async function leaveStage(roomId: string): Promise<void> {
  return useRequest<void>(`/social/rooms/${roomId}/stage/leave`, { method: 'POST' })
}

export async function lowerHand(roomId: string): Promise<void> {
  return useRequest<void>(`/social/rooms/${roomId}/stage/lower-hand`, { method: 'POST' })
}

export async function raiseHand(roomId: string): Promise<void> {
  return useRequest<void>(`/social/rooms/${roomId}/stage/raise-hand`, { method: 'POST' })
}

export async function removeFromStage(roomId: string, userId: string): Promise<void> {
  return useRequest<void>(`/social/rooms/${roomId}/stage/${userId}`, { method: 'DELETE' })
}

export async function toggleMute(roomId: string, userId: string, muted: boolean): Promise<void> {
  return useRequest<void>(`/social/rooms/${roomId}/stage/${userId}/mute`, {
    data: { muted },
    method: 'POST',
  })
}
