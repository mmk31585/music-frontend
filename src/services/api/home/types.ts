import { z } from 'zod'

import { TrackSchema } from '@/services/api/catalog/tracks/types'

export const HomeSectionItemSchema = TrackSchema.extend({
  source_section: z.string().optional(),
})

export type HomeSectionItem = z.infer<typeof HomeSectionItemSchema>

export const HomeSectionSchema = z.object({
  cursor: z.string().optional().nullable(),
  has_more: z.boolean().default(false),
  id: z.string(),
  items: z.array(HomeSectionItemSchema).default([]),
  kind: z.enum([
    'starter_picks',
    'new_releases',
    'popular',
    'featured',
    'recently_played',
    'personalized',
  ]),
  title: z.string(),
  total: z.number().default(0),
})

export type HomeSection = z.infer<typeof HomeSectionSchema>

export const HomeSectionsResponseSchema = z.object({
  sections: z.array(HomeSectionSchema).default([]),
})

export type HomeSectionsResponse = z.infer<typeof HomeSectionsResponseSchema>

export const HomeSectionResponseSchema = z.object({
  section: HomeSectionSchema.optional(),
})

export type HomeSectionResponse = z.infer<typeof HomeSectionResponseSchema>

export const TrackLookupRequestSchema = z.object({
  track_ids: z.array(z.string().uuid()).nonempty(),
})

export type TrackLookupRequest = z.infer<typeof TrackLookupRequestSchema>

export const TrackLookupResponseSchema = z.object({
  not_found: z.array(z.string().uuid()).default([]),
  tracks: z.array(TrackSchema).default([]),
})

export type TrackLookupResponse = z.infer<typeof TrackLookupResponseSchema>
