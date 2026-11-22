import { z } from 'zod'

export const DraftSchema = z.object({
  bitrate: z.number().optional(),
  clubId: z.number().optional(),
  coverSize: z.number().nullish().optional(),
  coverUrl: z.string().nullish().optional(),
  createdAt: z.string(),
  durationSeconds: z.number().optional(),
  fileSize: z.number(),
  format: z.string(),
  id: z.string(),
  imageHeight: z.number().nullish().optional(),
  imageWidth: z.number().nullish().optional(),
  needsReview: z.boolean(),
  originalFilename: z.string(),
  status: z.string(),
  updatedAt: z.string(),
  uploadedBy: z.string(),
  uploadSource: z.string(),
})

export type Draft = z.infer<typeof DraftSchema>

export interface UploadedFile {
  coverSize: null | number
  coverUrl: null | string
  draftId: string
  fileSize: number
  fileUrl: string
  imageHeight: null | number
  imageWidth: null | number
}

export const CoUploaderSchema = z.object({
  addedAt: z.string(),
  contributionType: z.string().optional(),
  id: z.number(),
  role: z.string(),
  trackId: z.number(),
  userId: z.string(),
  xpSharePercent: z.number(),
})

export type CoUploader = z.infer<typeof CoUploaderSchema>

export const UploadSlotStatusSchema = z.object({
  available: z.boolean(),
  max: z.number(),
  used: z.number(),
})

export type UploadSlotStatus = z.infer<typeof UploadSlotStatusSchema>
