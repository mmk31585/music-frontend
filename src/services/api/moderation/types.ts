import { z } from 'zod'

export const ContentReportSchema = z.object({
  created_at: z.string(),
  description: z.string().nullable().optional(),
  id: z.string(),
  moderator_id: z.string().nullable().optional(),
  reason: z.string(),
  reporter_id: z.string(),
  resolution_note: z.string().nullable().optional(),
  resolved_at: z.string().nullable().optional(),
  status: z.string(),
  target_id: z.string(),
  target_type: z.string(),
})

export const ContentFlagSchema = z.object({
  expires_at: z.string().nullable().optional(),
  flag_type: z.string(),
  flagged_at: z.string(),
  id: z.string(),
  target_id: z.string(),
  target_type: z.string(),
})

export const ModerationActionSchema = z.object({
  action: z.string(),
  created_at: z.string(),
  id: z.string(),
  metadata: z.record(z.string(), z.any()).nullable().optional(),
  moderator_id: z.string(),
  new_status: z.string().nullable().optional(),
  note: z.string().nullable().optional(),
  previous_status: z.string().nullable().optional(),
  report_id: z.string().nullable().optional(),
  target_id: z.string(),
  target_type: z.string(),
})

export const ModerationStatsSchema = z.object({
  avg_resolution_hours: z.number(),
  by_reason: z.record(z.string(), z.number()).nullable().optional(),
  by_target_type: z.record(z.string(), z.number()).nullable().optional(),
  flagged_content: z.number(),
  pending_reports: z.number(),
  resolved_today: z.number(),
  total_reports: z.number(),
  unique_reporters: z.number(),
})

export type ContentFlag = z.infer<typeof ContentFlagSchema>
export type ContentReport = z.infer<typeof ContentReportSchema>
export type ModerationAction = z.infer<typeof ModerationActionSchema>
export type ModerationStats = z.infer<typeof ModerationStatsSchema>
