import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import type {
  Badge,
  BadgesResponse,
  ChallengesResponse,
  CheckInResponse,
  GamificationPreferencesResponse,
  GamificationProfile,
  LeaderboardResponse,
  XPHistoryResponse,
} from './types'

import { GamificationApiRoutes } from './enums'

export const useGamificationApi = () => {
  const getProfile = async (config?: UseRequestConfig<GamificationProfile>) => {
    return useRequest<GamificationProfile>(
      GamificationApiRoutes.PROFILE,
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  const addXP = async (
    amount: number,
    source: string,
    config?: UseRequestConfig<{ new_balance: number }>,
  ) => {
    return useRequest<{ new_balance: number }>(
      GamificationApiRoutes.ADD_XP,
      { data: { amount, source }, method: 'POST' },
      { silent: true, ...config },
    )
  }

  const getBadges = async (config?: UseRequestConfig<BadgesResponse>) => {
    return useRequest<BadgesResponse>(
      GamificationApiRoutes.BADGES,
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  const getChallenges = async (config?: UseRequestConfig<ChallengesResponse>) => {
    return useRequest<ChallengesResponse>(
      GamificationApiRoutes.CHALLENGES,
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  const getLeaderboard = async (
    params?: { limit?: number; type?: string },
    config?: UseRequestConfig<LeaderboardResponse>,
  ) => {
    return useRequest<LeaderboardResponse>(
      GamificationApiRoutes.LEADERBOARD,
      { method: 'GET', params },
      { silent: true, ...config },
    )
  }

  const checkIn = async (config?: UseRequestConfig<CheckInResponse>) => {
    return useRequest<CheckInResponse>(
      GamificationApiRoutes.CHECK_IN,
      { method: 'POST' },
      { silent: true, ...config },
    )
  }

  const checkBadges = async (config?: UseRequestConfig<Badge[]>) => {
    return useRequest<Badge[]>(
      GamificationApiRoutes.CHECK_BADGES,
      { method: 'POST' },
      { silent: true, ...config },
    )
  }

  const getHistory = async (
    params?: { limit?: number; offset?: number },
    config?: UseRequestConfig<XPHistoryResponse>,
  ) => {
    return useRequest<XPHistoryResponse>(
      GamificationApiRoutes.HISTORY,
      { method: 'GET', params },
      { silent: true, ...config },
    )
  }

  const setFeaturedBadges = async (
    badgeIds: string[],
    config?: UseRequestConfig<{ badge_ids: string[] }>,
  ) => {
    return useRequest<{ badge_ids: string[] }>(
      GamificationApiRoutes.FEATURED_BADGES,
      { data: { badge_ids: badgeIds }, method: 'PATCH' },
      { silent: true, ...config },
    )
  }

  const updatePreferences = async (
    leaderboardOptOut: boolean,
    config?: UseRequestConfig<GamificationPreferencesResponse>,
  ) => {
    return useRequest<GamificationPreferencesResponse>(
      GamificationApiRoutes.PREFERENCES,
      { data: { leaderboard_opt_out: leaderboardOptOut }, method: 'PATCH' },
      { silent: true, ...config },
    )
  }

  return {
    addXP,
    checkBadges,
    checkIn,
    getBadges,
    getChallenges,
    getHistory,
    getLeaderboard,
    getProfile,
    setFeaturedBadges,
    updatePreferences,
  }
}
