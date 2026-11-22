import { z } from 'zod'

import { IdSchema } from '../common'

export const GenreSchema = z.object({
  created_at: z.string().optional().nullable().default(null),
  id: IdSchema,
  name: z.string(),
  slug: z.string(),
})

export type Genre = z.infer<typeof GenreSchema>

export interface GenreCreatePayload {
  name: string
}

export interface GenreUpdatePayload {
  name?: string
}
