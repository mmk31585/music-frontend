export interface Badge {
  category: string
  criteria: string
  description: string
  icon_url: string
  id: string
  is_hidden: boolean
  name: string
  rarity: string
  xp_reward: number
}

export interface BadgesResponse {
  all: Badge[]
  mine: UserBadge[]
}

export interface ChallengesResponse {
  challenges: DailyChallenge[]
  earned_xp: number
  progress: UserChallenge[]
}

export interface CheckInResponse {
  already_checked_in: boolean
  checked_in: boolean
  level: number
  streak_days: number
  total_xp: number
  xp_awarded: number
}

export interface DailyChallenge {
  badge_reward_id: null | string
  challenge_type: string
  description: string
  id: string
  is_active: boolean
  target_count: number
  title: string
  valid_from: string
  valid_until: string
  xp_reward: number
}

export interface GamificationPreferencesResponse {
  leaderboard_opt_out: boolean
}

export interface GamificationProfile {
  avatar_url: string
  badges: UserBadge[]
  challenges: UserChallenge[]
  checked_in_today?: boolean
  current_xp: number
  leaderboard_opt_out?: boolean
  level: number
  next_level_xp: number
  rank: number
  streak_days?: number
  title: string
  title_persian: string
  total_xp: number
  user_id: string
  username: string
}

export interface LeaderboardEntry {
  avatar_url: string
  rank: number
  score: number
  user_id: string
  username: string
}

export interface LeaderboardResponse {
  entries: LeaderboardEntry[]
  type: string
}

export interface UserBadge {
  badge?: Badge
  badge_id: string
  earned_at: string
  is_displayed: boolean
  user_id: string
}

export interface UserChallenge {
  challenge?: DailyChallenge
  challenge_id: string
  completed_at: null | string
  is_completed: boolean
  progress: number
  user_id: string
}

export interface XPHistoryResponse {
  items: XPTransaction[]
  limit: number
  offset: number
  total: number
}

export interface XPTransaction {
  amount: number
  balance_after: number
  created_at: string
  id: number
  idempotency_key?: null | string
  metadata?: null | string
  rule_version?: string
  source: string
  user_id: string
}
