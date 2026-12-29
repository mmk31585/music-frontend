import { z } from 'zod'

export interface AlbumGroup {
  cover: string
  source: string
  title: string
  tracks: TrackResult[]
}

export interface ArtistInfo {
  image: string
  name: string
}

export interface ArtistSearchResponse {
  albums: AlbumGroup[]
  artist_info: ArtistInfo
}

export interface BatchImportItem {
  album?: string
  artist: string
  duration?: number
  external_ids?: Record<string, string>
  source?: string
  title: string
  url?: string
}

// ── Artist Search types ───────────────────────────────────────────

export interface BatchImportResponse {
  batchId: string
  jobs: BatchJobResult[]
  message: string
}

export interface BatchJobResult {
  artist: string
  error?: string
  jobId?: string
  status?: string
  title: string
}

export interface BatchProgressResponse {
  batchId: string
  completed: number
  failed: number
  inProgress: number
  progressPct: number
  total: number
}

export interface ImportRequest {
  artist?: string
  duration?: number
  external_ids?: Record<string, string>
  isrc?: string
  source?: string
  title?: string
  url?: string
}

// ── Batch Import types ────────────────────────────────────────────

export interface ImportResponse {
  artist?: string
  draftId?: string
  duration?: number
  jobId?: string
  message: string
  title?: string
  warning?: string
}

export interface ProgressResponse {
  draftId?: string
  error?: string
  jobId: string
  progress: number
  stage: string
  status: string
}

export interface SearchResult {
  album?: string
  artist: string
  duration: number
  external_ids?: Record<string, string>
  isrc?: string
  score?: number
  source: string
  thumbnail: string
  title: string
  url: string
}

export interface TrackResult {
  album?: string
  duration: number
  external_ids?: Record<string, string>
  source: string
  title: string
}

// ── Spotify Metadata Import types ─────────────────────────────────

export const SpotifyMetadataDraftSchema = z.object({
  artist: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? ''),
  duplicate: z
    .boolean()
    .nullable()
    .optional()
    .transform((v) => v ?? undefined),
  error: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? undefined),
  id: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? undefined),
  status: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? undefined),
  title: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? ''),
})

export type SpotifyMetadataDraft = z.infer<typeof SpotifyMetadataDraftSchema>

export const SpotifyMetadataImportRequestSchema = z.object({
  limit: z.number().int().min(1).max(100).optional(),
  url: z.string().trim().min(1),
})

export type SpotifyMetadataImportRequest = z.infer<typeof SpotifyMetadataImportRequestSchema>

export const SpotifyMetadataImportResponseSchema = z.object({
  created: z.number().int().nonnegative().catch(0),
  drafts: z
    .array(SpotifyMetadataDraftSchema)
    .nullable()
    .optional()
    .transform((v) => v ?? []),
  failed: z.number().int().nonnegative().catch(0),
  kind: z.enum(['playlist', 'track']),
  name: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? undefined),
  skipped_duplicates: z.number().int().nonnegative().catch(0),
  total: z.number().int().nonnegative().catch(0),
})

export type SpotifyMetadataImportResponse = z.infer<typeof SpotifyMetadataImportResponseSchema>
