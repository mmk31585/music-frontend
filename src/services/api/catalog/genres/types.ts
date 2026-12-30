import { z } from 'zod'

import { IdSchema } from '../common'

export const GenreSchema = z.object({
  created_at: z.string().optional().nullable().default(null),
  id: IdSchema,
  is_onboarding: z.boolean().optional(),
  name: z.string(),
  name_fa: z.string().optional().nullable(),
  slug: z.string(),
})

export type Genre = z.infer<typeof GenreSchema>

export interface GenreCreatePayload {
  is_onboarding?: boolean
  name: string
  name_fa?: string
}

export interface GenreUpdatePayload {
  is_onboarding?: boolean
  name?: string
  name_fa?: string
}
