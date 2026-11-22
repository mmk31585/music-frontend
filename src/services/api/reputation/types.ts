import { z } from 'zod'

export const ReputationSummarySchema = z.object({
  acceptedContributions: z.number(),
  autoPublish: z.boolean(),
  canReview: z.boolean(),
  tier: z.string(),
  tierLabel: z.string(),
  totalContributions: z.number(),
  trustScore: z.number(),
  uploadSlots: z.number(),
  userId: z.string(),
})

export type ReputationSummary = z.infer<typeof ReputationSummarySchema>

export const TrustTierSchema = z.object({
  autoPublish: z.boolean(),
  canReview: z.boolean(),
  description: z.string().optional(),
  hierarchyLevel: z.number(),
  id: z.number(),
  label: z.string(),
  minAccepted: z.number(),
  minScore: z.number(),
  slug: z.string(),
  uploadSlots: z.number(),
})

export type TrustTier = z.infer<typeof TrustTierSchema>
