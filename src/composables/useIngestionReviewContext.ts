import { type ComputedRef, inject, provide, type Ref } from 'vue'

import type {
  AlbumSearchResult,
  ArtistSearchResult,
  DraftDetailResponse,
  EnrichedSuggestion,
  EnrichmentResult,
  SaveFinalMetadataRequest,
} from '@/services/api/ingestion/types'

export interface IngestionReviewContext {
  addFeaturedArtist(): void
  albumCoverAsset: ComputedRef<null | string>
  albumSearching: Ref<boolean>
  albumSearchQuery: Ref<string>

  albumSearchResults: Ref<AlbumSearchResult[]>
  artistImageAsset: ComputedRef<null | string>
  artistSearching: Ref<boolean>
  // Search state
  artistSearchQuery: Ref<string>

  artistSearchResults: Ref<ArtistSearchResult[]>
  // Audio preview state
  audioCurrentTime: Ref<number>
  audioDuration: Ref<number>
  audioPlaying: Ref<boolean>
  canProceed: ComputedRef<boolean>
  confidenceLabel(confidence: string): string
  confidenceSeverity(confidence: string): string | undefined
  confirmReject(): void
  debouncedAlbumSearch(): void

  debouncedArtistSearch(): void
  draftDetail: Ref<DraftDetailResponse | null>
  // Core data
  draftId: string
  // Computed helpers
  embeddedCover: ComputedRef<null | string>

  // Enrichment per-section state
  enriching: Ref<boolean>
  enrichingAlbum: Ref<boolean>
  enrichingArtist: Ref<boolean>
  enrichingTrack: Ref<boolean>
  enrichment: Ref<EnrichmentResult | null>
  enrichmentComplete: Ref<boolean>
  error: Ref<null | string>
  extractedAlbum: ComputedRef<string>
  extractedArtist: ComputedRef<string>
  extractedTitle: ComputedRef<string>

  fetchSection(section: 'album' | 'artist' | 'track'): void
  finalMetadata: SaveFinalMetadataRequest
  // Actions
  findSuggestion(field: string): EnrichedSuggestion | undefined
  goBack(): void
  hasUnsavedChanges: Ref<boolean>

  isValid: ComputedRef<boolean>
  // Loading / publishing state
  loading: Ref<boolean>
  lyricsExpanded: Ref<boolean>
  lyricsType: ComputedRef<string>
  moveFeaturedArtist(fromIndex: number, direction: -1 | 1): void
  publish(): void
  published: Ref<boolean>
  publishing: Ref<boolean>

  publishingError: Ref<null | string>
  publishResult: Ref<null | {
    albumId?: string
    artistId?: string
    audioUrl: string
    trackId?: string
  }>
  rejecting: Ref<boolean>
  removeFeaturedArtist(index: number): void
  seekAudio(seconds: number): void
  selectedAlbumId: Ref<string | undefined>
  selectedArtistId: Ref<string | undefined>
  selectExistingAlbum(a: AlbumSearchResult): void

  selectExistingArtist(a: ArtistSearchResult, index?: number): void
  showSyncedLyrics: Ref<boolean>
  sourceLabel(source: string): string
  sourceSeverity(source: string): string | undefined
  // Step navigation
  step: Ref<number>
  stepIconClass(i: number): string
  stepperClass(i: number): string
  suggestedAlbumCover: ComputedRef<null | string>
  suggestedLastfmAlbumCover: ComputedRef<null | string>
  trackAudioUrl: ComputedRef<null | string>
  triggerEnrich(): void
  truncateBio(bio: string): string
  uploadAlbumCover(e: Event): void
  uploadArtistImage(e: Event, index?: number): void
}

const CONTEXT_KEY = 'ingestion-review'

export function provideIngestionReviewContext(ctx: IngestionReviewContext) {
  provide(CONTEXT_KEY, ctx)
}

export function useIngestionReviewContext(): IngestionReviewContext {
  const ctx = inject<IngestionReviewContext>(CONTEXT_KEY)
  if (!ctx) throw new Error('useIngestionReviewContext must be used within a provider')
  return ctx
}
