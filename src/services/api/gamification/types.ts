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

export interface GamificationProfile {
  avatar_url: string
  badges: UserBadge[]
  challenges: UserChallenge[]
  current_xp: number
  level: number
  next_level_xp: number
  rank: number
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
