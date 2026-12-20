import { z } from 'zod'

import { TrackSchema } from '@/services/api/catalog/tracks/types'

export const FeaturedCardSchema = TrackSchema.partial().extend({
  album_title: z.string().optional().nullable(),
  cover_large: z.string().optional().nullable(),
  cover_medium: z.string().optional().nullable(),
  cover_small: z.string().optional().nullable(),
  duration_ms: z.number().optional().nullable(),
  id: z.union([z.string(), z.number()]),
  playable: z.boolean().optional(),
  published_at: z.string().optional().nullable(),
  source_section: z.string().optional().nullable(),
  title: z.string().default(''),
})

export type FeaturedCard = z.infer<typeof FeaturedCardSchema>

export const FeaturedTrackResponseSchema = z.object({
  card: FeaturedCardSchema.nullable().optional(),
  description: z.string().optional().nullable(),
  end_at: z.string().datetime().optional().nullable(),
  featured_id: z.string().uuid(),
  priority: z.number().int().min(0).max(1000).default(0),
  start_at: z.string().datetime().optional().nullable(),
  status: z.enum(['draft', 'published', 'disabled']).optional(),
  title: z.string().optional().nullable(),
  track_id: z.string().optional().nullable(),
})

export type FeaturedTrackResponse = z.infer<typeof FeaturedTrackResponseSchema>

export const FeaturedListItemSchema = z.object({
  card: FeaturedCardSchema.nullable().optional(),
  description: z.string().optional().nullable(),
  end_at: z.string().datetime().optional().nullable(),
  featured_id: z.string().uuid(),
  is_expired: z.boolean().optional().default(false),
  is_live: z.boolean().optional().default(false),
  priority: z.number().int().min(0).max(1000).default(0),
  start_at: z.string().datetime().optional().nullable(),
  status: z.enum(['draft', 'published', 'disabled']).optional().default('draft'),
  title: z.string().optional().nullable(),
  track_id: z.string().optional().nullable(),
})

export type FeaturedListItem = z.infer<typeof FeaturedListItemSchema>
 

export const FeaturedAdminListResponseSchema = z.object({
  items: z.array(FeaturedListItemSchema).default([]),
  limit: z.number().int().nonnegative().default(20),
  offset: z.number().int().nonnegative().default(0),
  total: z.number().int().nonnegative().default(0),
})

export type FeaturedAdminListResponse = z.infer<typeof FeaturedAdminListResponseSchema>

export const CreateFeaturedRequestSchema = z.object({
  description: z.string().max(400).optional(),
  end_at: z.string().datetime(),
  priority: z.number().int().min(0).max(1000).default(0),
  start_at: z.string().datetime(),
  status: z.enum(['draft', 'published', 'disabled']).default('draft'),
  title: z.string().max(120).optional(),
  track_id: z.string().uuid(),
})

export type CreateFeaturedRequest = z.infer<typeof CreateFeaturedRequestSchema>

export const UpdateFeaturedRequestSchema = z.object({
  description: z.string().max(400).optional(),
  end_at: z.string().datetime().optional(),
  priority: z.number().int().min(0).max(1000).optional(),
  start_at: z.string().datetime().optional(),
  status: z.enum(['draft', 'published', 'disabled']).optional(),
  title: z.string().max(120).optional(),
})

 
export type UpdateFeaturedRequest = z.infer<typeof UpdateFeaturedRequestSchema>

export const FeaturedStatusSchema = z.enum(['draft', 'published', 'disabled'])

export type FeaturedStatus = z.infer<typeof FeaturedStatusSchema>

export const FeaturedFilterSchema = z.object({
  expired: z.boolean().optional(),
  live: z.boolean().optional(),
  search: z.string().optional(),
  status: z.enum(['draft', 'published', 'disabled', 'all']).default('all'),
})

export type FeaturedFilter = z.infer<typeof FeaturedFilterSchema>
