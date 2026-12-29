import { z } from 'zod'

const optionalNumber = z.preprocess((v) => {
  if (v === null || v === undefined || v === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}, z.number().optional())

export const ExtractedTagsSchema = z.object({
  album: z.string().optional(),
  albumArtist: z.string().optional(),
  artist: z.string().optional(),
  artists: z.array(z.string()).optional(),
  bitrate: optionalNumber,
  comment: z.string().optional(),
  composer: z.string().optional(),
  discNumber: optionalNumber,
  discTotal: optionalNumber,
  duration: optionalNumber,
  format: z.string().optional(),
  genre: z.string().optional(),
  hasCoverArt: z.boolean().optional(),
  lyrics: z.string().optional(),
  source: z.string().optional(),
  title: z.string().optional(),
  trackNumber: optionalNumber,
  trackTotal: optionalNumber,
  year: optionalNumber,
})

export type ExtractedTags = z.infer<typeof ExtractedTagsSchema>

export const AssetResponseSchema = z.object({
  assetType: z.string(),
  createdAt: z.string(),
  id: z.string(),
  source: z.string(),
  url: z.string(),
})

export type AssetResponse = z.infer<typeof AssetResponseSchema>

export const UploadResponseSchema = z.object({
  assets: z.array(AssetResponseSchema).optional(),
  bitrate: optionalNumber,
  coverArtUrl: z.string().optional(),
  createdAt: z.string(),
  draftId: z.string(),
  durationSeconds: optionalNumber,
  extractedMetadata: ExtractedTagsSchema.optional(),
  fileSize: z.number(),
  format: z.string(),
  originalFilename: z.string(),
  status: z.string(),
})

export type UploadResponse = z.infer<typeof UploadResponseSchema>

export const DraftListItemSchema = z.object({
  album: z.string().optional(),
  artist: z.string().optional(),
  coverArtUrl: z.string().optional(),
  createdAt: z.string(),
  durationSeconds: optionalNumber,
  fileHash: z.string().optional(),
  fileSize: z.number(),
  format: z.string(),
  hasCoverArt: z.boolean().optional(),
  id: z.string(),
  originalFilename: z.string(),
  stale: z.boolean().optional(),
  status: z.string(),
  title: z.string().optional(),
})

export type DraftListItem = z.infer<typeof DraftListItemSchema>

export const EnrichedSuggestionSchema = z.object({
  confidence: z.string(),
  field: z.string(),
  source: z.string(),
  value: z.any(),
})

export type EnrichedSuggestion = z.infer<typeof EnrichedSuggestionSchema>

export const MusicBrainzResultSchema = z.object({
  albumMbid: z.string().optional(),
  albumName: z.string().optional(),
  artistMbid: z.string().optional(),
  artistName: z.string().optional(),
  duration: z.number().optional(),
  genres: z.array(z.string()).catch([]),
  mbid: z.string().optional(),
  releaseYear: z.number().optional(),
  title: z.string().optional(),
})

export const LastFMResultSchema = z.object({
  albumCoverUrl: z.string().optional(),
  artistBio: z.string().optional(),
  artistImageUrl: z.string().optional(),
  listenerCount: z.number().optional(),
  playCount: z.number().optional(),
  similarArtists: z
    .array(z.string())
    .nullable()
    .optional()
    .transform((v) => v ?? undefined),
  tags: z
    .array(z.string())
    .nullable()
    .optional()
    .transform((v) => v ?? undefined),
})

export const SpotifyResultSchema = z.object({
  albumCoverUrl: z.string().optional(),
  artistImageUrl: z.string().optional(),
  popularity: z.number().optional(),
  previewUrl: z.string().optional(),
  spotifyId: z.string().optional(),
})

export const LRCLibResultSchema = z.object({
  albumName: z.string().optional(),
  artistName: z.string().optional(),
  duration: z.number().optional(),
  id: z.number().optional(),
  plainLyrics: z.string().optional(),
  synced: z.boolean().optional(),
  syncedLyrics: z.string().optional(),
  trackName: z.string().optional(),
})

export type LRCLibResult = z.infer<typeof LRCLibResultSchema>

export const MLResultSchema = z.object({
  albumCoverUrl: z.string().optional(),
  artistImageUrl: z.string().optional(),
  confidence: z.number().optional(),
  lyrics: z.string().optional(),
  lyricsType: z.string().optional(),
})

export type MLResult = z.infer<typeof MLResultSchema>

export const EnrichmentResultSchema = z.object({
  enrichment_attempted: z.boolean(),
  lastfm: LastFMResultSchema.optional(),
  lrclib: LRCLibResultSchema.optional(),
  ml: MLResultSchema.optional(),
  musicbrainz: MusicBrainzResultSchema.optional(),
  spotify: SpotifyResultSchema.optional(),
  suggestions: z.array(EnrichedSuggestionSchema).catch([]),
})

export type EnrichmentResult = z.infer<typeof EnrichmentResultSchema>

export const DraftDetailResponseSchema = z.object({
  assets: z.array(AssetResponseSchema).optional(),
  bitrate: optionalNumber,
  createdAt: z.string(),
  durationSeconds: optionalNumber,
  enrichedMetadata: EnrichmentResultSchema.optional(),
  extractedMetadata: ExtractedTagsSchema.optional(),
  fileSize: z.number(),
  finalMetadata: z.any().optional(),
  format: z.string(),
  id: z.string(),
  originalFilename: z.string(),
  status: z.string(),
  updatedAt: z.string(),
  uploadedBy: z.string(),
})

export type DraftDetailResponse = z.infer<typeof DraftDetailResponseSchema>

export const FinalArtistMetadataSchema = z.object({
  action: z.string(),
  bio: z.string().optional(),
  country: z.string().optional(),
  existingId: z.string().optional(),
  imageUrl: z.string().optional(),
  musicbrainzMbid: z.string().optional(),
  name: z.string(),
})

export type FinalArtistMetadata = z.infer<typeof FinalArtistMetadataSchema>

export const FinalAlbumMetadataSchema = z.object({
  action: z.string(),
  coverUrl: z.string().optional(),
  existingId: z.string().optional(),
  genre: z.string().optional(),
  musicbrainzReleaseId: z.string().optional(),
  releaseYear: z.number().optional(),
  title: z.string(),
})

export type FinalAlbumMetadata = z.infer<typeof FinalAlbumMetadataSchema>

export const FinalTrackMetadataSchema = z.object({
  coverUrl: z.string().optional(),
  durationSeconds: z.number(),
  explicit: z.boolean(),
  genre: z.string().optional(),
  language: z.string().optional(),
  lyrics: z.string().optional(),
  spotifyPreviewUrl: z.string().optional(),
  title: z.string(),
  trackNumber: z.number().optional(),
})

export type FinalTrackMetadata = z.infer<typeof FinalTrackMetadataSchema>

export const SaveFinalMetadataRequestSchema = z.object({
  album: FinalAlbumMetadataSchema,
  artists: z.array(FinalArtistMetadataSchema).min(1),
  track: FinalTrackMetadataSchema,
})

export type SaveFinalMetadataRequest = z.infer<typeof SaveFinalMetadataRequestSchema>

export const ArtistSearchResultSchema = z.object({
  bio: z.string().optional(),
  country: z.string().optional(),
  id: z.string(),
  imageUrl: z.string().optional(),
  name: z.string(),
  slug: z.string(),
})

export type ArtistSearchResult = z.infer<typeof ArtistSearchResultSchema>

export const AlbumSearchResultSchema = z.object({
  artistName: z.string().optional(),
  coverUrl: z.string().optional(),
  id: z.string(),
  releaseYear: z.number().optional(),
  slug: z.string(),
  title: z.string(),
})

export type AlbumSearchResult = z.infer<typeof AlbumSearchResultSchema>

export const FinalizeResultSchema = z.object({
  albumId: z.string().optional(),
  artistId: z.string(),
  audioUrl: z.string(),
  coverUrl: z.string().optional(),
  trackId: z.string(),
})

export type FinalizeResult = z.infer<typeof FinalizeResultSchema>

export const ListDraftsResponseSchema = z.object({
  items: z.array(DraftListItemSchema),
  limit: z.number(),
  page: z.number(),
  total: z.number(),
})

export type ListDraftsResponse = z.infer<typeof ListDraftsResponseSchema>

export const IngestionStatsSchema = z.object({
  byStatus: z.record(z.string(), z.number()),
  pendingReview: z.number(),
  publishedThisMonth: z.number(),
  totalDrafts: z.number(),
})

export type IngestionStats = z.infer<typeof IngestionStatsSchema>

export const IngestionConfigSchema = z.object({
  enrichmentEnabled: z.boolean(),
  maxUploadSize: z.number(),
})

export type IngestionConfig = z.infer<typeof IngestionConfigSchema>

export const PrepareUploadResponseSchema = z.object({
  draftId: z.string(),
  expiresIn: z.number(),
  key: z.string(),
  uploadUrl: z.string(),
})

export type PrepareUploadResponse = z.infer<typeof PrepareUploadResponseSchema>

export const UploadCompleteRequestSchema = z.object({
  draftId: z.string(),
  key: z.string(),
})

export type UploadCompleteRequest = z.infer<typeof UploadCompleteRequestSchema>

export const DeleteDraftResponseSchema = z.union([
  z.undefined(),
  z.null(),
  z.literal(''),
  z.object({}).passthrough(),
])

export type DeleteDraftResponse = z.infer<typeof DeleteDraftResponseSchema>
