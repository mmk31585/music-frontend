import { z } from 'zod'

const optionalNumber = z.preprocess((value) => {
  if (value === null || value === undefined || value === '') return undefined

  const numberValue = Number(value)

  return Number.isFinite(numberValue) ? numberValue : undefined
}, z.number().optional())

const optionalBoolean = z.preprocess((value) => {
  if (value === null || value === undefined || value === '') return undefined
  if (typeof value === 'boolean') return value
  if (value === 'true') return true
  if (value === 'false') return false

  return value
}, z.boolean().optional())

export const UploadResponseSchema = z.object({
  duplicate: optionalBoolean,
  duration_seconds: optionalNumber,
  durationSeconds: optionalNumber,
  file_url: z.string().optional(),
  filename: z.string().optional(),

  fileName: z.string().optional(),
  fileUrl: z.string().optional(),
  mediaId: z.union([z.string(), z.number()]).optional(),
  mime_type: z.string().optional(),

  mimeType: z.string().optional(),
  original_name: z.string().optional(),

  originalName: z.string().optional(),

  path: z.string().optional(),
  size: optionalNumber,

  url: z.string().optional(),
})

export interface Media {
  createdAt?: null | string
  fileSize?: null | number
  id: number | string
  mediaType?: null | string
  mimeType?: null | string
  objectKey: string
  originalFilename?: null | string
  publicUrl?: null | string
}

export type UploadResponse = z.infer<typeof UploadResponseSchema>
