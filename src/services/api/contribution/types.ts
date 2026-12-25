export interface ContentVersion {
  applied_by: string
  created_at: string
  data: Record<string, unknown>
  id: string
  version: number
}
export interface Contribution {
  ai_confidence: null | number
  ai_verdict: null | string
  applied_at: null | string
  contribution_type: ContributionType
  contributor_avatar_url?: null | string
  contributor_id: string
  contributor_username?: null | string
  created_at: string
  data: Record<string, unknown>
  decided_at: null | string
  id: string
  is_minor: boolean
  locale: null | string
  moderator_note?: null | string
  status: ContributionStatus
  summary: null | string
  target_id: string
  target_type: TargetType
  version: number
  xp_awarded: number
}
export interface ContributionHistoryItem {
  change_type: string
  changed_by: string
  created_at: string
  data: Record<string, unknown>
  id: string
  previous: null | Record<string, unknown>
}
export type ContributionStatus = 'approved' | 'needs_review' | 'pending' | 'rejected'

export type ContributionType =
  'album_art' | 'bio' | 'credits' | 'lyrics' | 'metadata' | 'translation'

export interface ContributorStats {
  approved_count: number
  avatar_url: string
  pending_count: number
  rank: number
  rejected_count: number
  total_contributions: number
  user_id: string
  username: string
  xp_earned: number
}

export interface CreateContributionPayload {
  contribution_type: ContributionType
  data: Record<string, unknown>
  is_minor?: boolean
  locale?: string
  summary?: string
  target_id: string
  target_type: TargetType
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    page: number
    page_size: number
    total: number
  }
}

export type ReviewAction = 'approve' | 'reject'

export interface ReviewContributionPayload {
  action: ReviewAction
  note?: string
}

export type TargetType = 'album' | 'artist' | 'track'
