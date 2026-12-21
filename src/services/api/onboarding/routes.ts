import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import { OnboardingApiRoutes } from './enums'
import {
  type OnboardingActionResponse,
  OnboardingActionResponseSchema,
  type OnboardingCompletePayload,
  type OnboardingProgressPayload,
  type OnboardingStatus,
  OnboardingStatusSchema,
  type TasteProfile,
  TasteProfileSchema,
  type UpdatePreferencesPayload,
  type UserPreferences,
  UserPreferencesSchema,
} from './types'

export const useOnboardingApi = () => {
  const getStatus = async (config?: UseRequestConfig<OnboardingStatus>) => {
    return useRequest<OnboardingStatus>(
      OnboardingApiRoutes.STATUS,
      { method: 'GET' },
      {
        schema: OnboardingStatusSchema,
        silent: true,
        ...config,
      },
    )
  }

  const saveProgress = async (
    payload: OnboardingProgressPayload,
    config?: UseRequestConfig<OnboardingActionResponse>,
  ) => {
    return useRequest<OnboardingActionResponse>(
      OnboardingApiRoutes.PROGRESS,
      {
        data: payload,
        method: 'PUT',
      },
      {
        schema: OnboardingActionResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  const complete = async (
    payload: OnboardingCompletePayload,
    config?: UseRequestConfig<OnboardingActionResponse>,
  ) => {
    return useRequest<OnboardingActionResponse>(
      OnboardingApiRoutes.COMPLETE,
      {
        data: payload,
        method: 'POST',
      },
      {
        schema: OnboardingActionResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  const skip = async (config?: UseRequestConfig<OnboardingActionResponse>) => {
    return useRequest<OnboardingActionResponse>(
      OnboardingApiRoutes.SKIP,
      { method: 'POST' },
      {
        schema: OnboardingActionResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getPreferences = async (config?: UseRequestConfig<UserPreferences>) => {
    return useRequest<UserPreferences>(
      OnboardingApiRoutes.PREFERENCES,
      { method: 'GET' },
      {
        schema: UserPreferencesSchema,
        silent: true,
        ...config,
      },
    )
  }

  const updatePreferences = async (
    payload: UpdatePreferencesPayload,
    config?: UseRequestConfig<UserPreferences>,
  ) => {
    return useRequest<UserPreferences>(
      OnboardingApiRoutes.PREFERENCES,
      {
        data: payload,
        method: 'PUT',
      },
      {
        schema: UserPreferencesSchema,
        silent: true,
        ...config,
      },
    )
  }

  const resetPreferences = async (config?: UseRequestConfig<OnboardingActionResponse>) => {
    return useRequest<OnboardingActionResponse>(
      OnboardingApiRoutes.PREFERENCES_RESET,
      { method: 'POST' },
      {
        schema: OnboardingActionResponseSchema,
        silent: true,
        ...config,
      },
    )
  }

  const getTasteProfile = async (config?: UseRequestConfig<TasteProfile>) => {
    return useRequest<TasteProfile>(
      OnboardingApiRoutes.TASTE_PROFILE,
      { method: 'GET' },
      {
        schema: TasteProfileSchema,
        silent: true,
        ...config,
      },
    )
  }

  return {
    complete,
    getPreferences,
    getStatus,
    getTasteProfile,
    resetPreferences,
    saveProgress,
    skip,
    updatePreferences,
  }
}
