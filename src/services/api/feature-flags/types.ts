export type FeatureFlagKey = keyof FeatureFlags

export interface FeatureFlags {
  ai: boolean
  analytics: boolean
  contribution: boolean
  creator: boolean
  gamification: boolean
  moderation: boolean
  notification: boolean
  reactions: boolean
  recommendation: boolean
  redesignedPlayer: boolean
  search: boolean
  social: boolean
  subscription: boolean
  tips: boolean
}
