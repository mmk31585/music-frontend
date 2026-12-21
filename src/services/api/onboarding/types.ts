import { z } from 'zod'

export const ONBOARDING_STEP_KEYS = [
  'welcome',
  'artists',
  'genres',
  'preferences',
  'review',
] as const

export const OnboardingStepKeySchema = z.enum(ONBOARDING_STEP_KEYS)
export type OnboardingStepKey = z.infer<typeof OnboardingStepKeySchema>

export const ONBOARDING_STATUS_VALUES = [
  'not_started',
  'in_progress',
  'completed',
  'skipped',
] as const

export const OnboardingStatusValueSchema = z.enum(ONBOARDING_STATUS_VALUES)
export type OnboardingStatusValue = z.infer<typeof OnboardingStatusValueSchema>

export const DISCOVERY_STYLES = ['familiar', 'balanced', 'experimental'] as const
export const DiscoveryStyleSchema = z.enum(DISCOVERY_STYLES)
export type DiscoveryStyle = z.infer<typeof DiscoveryStyleSchema>

export const LANGUAGE_PREFERENCES = ['fa', 'en'] as const
export const LanguagePreferenceSchema = z.enum(LANGUAGE_PREFERENCES)
export type LanguagePreference = z.infer<typeof LanguagePreferenceSchema>

export const DEFAULT_DISCOVERY_PREFERENCES = {
  discovery_style: 'balanced' as DiscoveryStyle,
  explicit_content: true,
  languages: ['fa', 'en'] as LanguagePreference[],
  new_releases: true,
}

export const DiscoveryPreferencesSchema = z.object({
  discovery_style: DiscoveryStyleSchema.catch('balanced').default('balanced'),
  explicit_content: z.boolean().catch(true).default(true),
  languages: z
    .array(LanguagePreferenceSchema)
    .catch(['fa', 'en'])
    .default(['fa', 'en']),
  new_releases: z.boolean().catch(true).default(true),
})

export type DiscoveryPreferences = z.infer<typeof DiscoveryPreferencesSchema>

export const OnboardingStatusSchema = z.object({
  artist_ids: z.array(z.string()).catch([]).default([]),
  completed_at: z.string().nullable().optional().default(null),
  current_step: OnboardingStepKeySchema.nullable().optional().default(null),
  genre_ids: z.array(z.string()).catch([]).default([]),
  preferences: DiscoveryPreferencesSchema.nullable().optional().default(null),
  skipped_at: z.string().nullable().optional().default(null),
  status: OnboardingStatusValueSchema.catch('not_started').default('not_started'),
  updated_at: z.string().nullable().optional().default(null),
})

export type OnboardingStatus = z.infer<typeof OnboardingStatusSchema>

export interface OnboardingProgressPayload {
  artist_ids?: string[]
  current_step?: OnboardingStepKey
  genre_ids?: string[]
  preferences?: Partial<DiscoveryPreferences>
}

export interface OnboardingCompletePayload {
  artist_ids: string[]
  genre_ids: string[]
  preferences: DiscoveryPreferences
}

export const UserPreferencesSchema = z.object({
  artist_ids: z.array(z.string()).catch([]).optional().default([]),
  discovery_style: DiscoveryStyleSchema.catch('balanced').default('balanced'),
  explicit_content: z.boolean().catch(true).default(true),
  genre_ids: z.array(z.string()).catch([]).optional().default([]),
  languages: z
    .array(LanguagePreferenceSchema)
    .catch(['fa', 'en'])
    .default(['fa', 'en']),
  new_releases: z.boolean().catch(true).default(true),
  updated_at: z.string().nullable().optional().default(null),
})

export type UserPreferences = z.infer<typeof UserPreferencesSchema>

export interface UpdatePreferencesPayload {
  artist_ids?: string[]
  discovery_style?: DiscoveryStyle
  explicit_content?: boolean
  genre_ids?: string[]
  languages?: LanguagePreference[]
  new_releases?: boolean
}

export const TasteProfileArtistSchema = z.object({
  id: z.string().catch(''),
  image_url: z.string().nullable().optional().default(null),
  is_verified: z.boolean().optional().default(false),
  name: z.string().catch(''),
  slug: z.string().optional().default(''),
})

export const TasteProfileGenreSchema = z.object({
  id: z.string().catch(''),
  name: z.string().catch(''),
  slug: z.string().optional().default(''),
})

export const TasteProfileSchema = z.object({
  artist_ids: z.array(z.string()).catch([]).optional().default([]),
  artists: z.array(TasteProfileArtistSchema).catch([]).optional().default([]),
  discovery_style: DiscoveryStyleSchema.catch('balanced').optional().default('balanced'),
  genre_ids: z.array(z.string()).catch([]).optional().default([]),
  genres: z.array(TasteProfileGenreSchema).catch([]).optional().default([]),
  languages: z
    .array(LanguagePreferenceSchema)
    .catch(['fa', 'en'])
    .optional()
    .default(['fa', 'en']),
  last_computed_at: z.string().nullable().optional().default(null),
  onboarding_genre_ids: z.array(z.string()).catch([]).optional().default([]),
  preferences: DiscoveryPreferencesSchema.nullable().optional().default(null),
  top_artist_ids: z.array(z.string()).catch([]).optional().default([]),
})

export type TasteProfile = z.infer<typeof TasteProfileSchema>
export type TasteProfileArtist = z.infer<typeof TasteProfileArtistSchema>
export type TasteProfileGenre = z.infer<typeof TasteProfileGenreSchema>

export const OnboardingActionResponseSchema = z.object({
  status: OnboardingStatusValueSchema.optional(),
  success: z.boolean().optional().default(true),
})

export type OnboardingActionResponse = z.infer<typeof OnboardingActionResponseSchema>
