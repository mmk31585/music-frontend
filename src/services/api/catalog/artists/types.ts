import { z } from 'zod'

import { IdSchema } from '../common'

export const ArtistSchema = z.object({
  avatar_media_id: z.string().optional().nullable().default(null),
  banner_media_id: z.string().optional().nullable().default(null),
  bio: z.string().optional().nullable(),
  country: z.string().optional().nullable().default(null),
  created_at: z.string().optional().nullable().default(null),
  id: IdSchema,
  image_url: z.string().optional().nullable(),
  is_verified: z.boolean().default(false),
  monthly_listeners: z.number().default(0),
  name: z.string(),
  slug: z.string().optional(),
  updated_at: z.string().optional().nullable().default(null),
})

export type Artist = z.infer<typeof ArtistSchema>

export interface ArtistCreatePayload {
  avatar_media_id?: null | string
  banner_media_id?: null | string
  bio?: null | string
  country?: null | string
  image_url?: null | string
  is_verified?: boolean | null
  monthly_listeners?: null | number
  name: string
}

export interface ArtistUpdatePayload {
  avatar_media_id?: null | string
  banner_media_id?: null | string
  bio?: null | string
  country?: null | string
  image_url?: null | string
  is_verified?: boolean | null
  monthly_listeners?: null | number
  name?: null | string
}
