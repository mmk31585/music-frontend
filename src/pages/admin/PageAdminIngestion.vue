<!-- TODO LOW: Contains enrichment detail panel with heavy logic. Consider extracting to a DraftEnrichmentPanel.vue component. -->
<template>
  <div class="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="Content"
      title="Music Ingestion"
      description="Upload audio files to extract metadata and create ingestion drafts."
    />

    <!-- Upload Zone -->
    <Card class="mb-8 overflow-hidden">
      <template #content>
        <div
          class="relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 transition-transform"
          :class="
            isDragOver
              ? 'scale-[1.02] border-emerald-500/50 bg-emerald-500/10'
              : 'border-white/10 hover:border-emerald-500/30 hover:bg-white/3'
          "
          @dragover.prevent="isDragOver = true"
          @dragleave.prevent="isDragOver = false"
          @drop.prevent="handleDrop"
          @click="triggerFileInput"
          @keydown.enter="triggerFileInput"
          @keydown.space.prevent="triggerFileInput"
          tabindex="0"
          role="button"
          aria-label="Drag and drop an audio file or click to browse"
        >
          <div v-if="!uploading" class="flex flex-col items-center gap-3">
            <div class="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/6">
              <CloudUpload aria-hidden="true" class="text-3xl text-slate-400"></CloudUpload>
            </div>
            <div class="text-center">
              <p class="text-sm font-medium text-white/60">Drag and drop an audio file here</p>
              <p class="mt-1 text-xs text-slate-500">
                or click to browse &mdash; MP3, FLAC, OGG, M4A, AAC (max 200MB)
              </p>
            </div>
            <Button
              label="Select File"
              icon="pi pi-folder-open"
              severity="secondary"
              outlined
              size="small"
            />
          </div>

          <div v-else class="flex flex-col items-center gap-3">
            <div class="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10">
              <Loader2 aria-hidden="true" class="animate-spin text-3xl text-emerald-400"></Loader2>
            </div>
            <div class="text-center">
              <p class="text-sm font-medium text-white/60">
                Uploading &amp; extracting metadata&hellip;
              </p>
              <p class="mt-1 text-xs text-slate-500">{{ uploadProgress }}</p>
            </div>
            <Button
              label="Cancel"
              icon="pi pi-times"
              severity="danger"
              size="small"
              text
              @click="cancelUpload"
            />
          </div>

          <input
            ref="fileInputRef"
            type="file"
            accept=".mp3,.flac,.ogg,.m4a,.aac,audio/mpeg,audio/flac,audio/ogg,audio/mp4,audio/aac"
            class="hidden"
            @change="handleFileSelect"
            aria-label="Select audio file"
          />
        </div>

        <Transition name="fade">
          <div v-if="uploadError" class="mt-4">
            <Message severity="error" :closable="true" @close="uploadError = null">
              {{ uploadError }}
            </Message>
          </div>
        </Transition>
      </template>
    </Card>

    <!-- Enrichment Progress -->
    <Transition name="fade">
      <Card v-if="enrichPollActive" class="mb-8">
        <template #content>
          <div class="flex items-center justify-between gap-4">
            <div class="flex items-center gap-3">
              <Loader2 aria-hidden="true" class="text-info animate-spin"></Loader2>
              <div>
                <p class="text-sm font-medium text-white/60">Enriching metadata</p>
                <p class="mt-0.5 text-xs text-slate-400">
                  Querying MusicBrainz, Last.fm, and Spotify&hellip;
                </p>
              </div>
            </div>
            <div class="flex shrink-0 items-center gap-3">
              <ProgressBar :value="enrichPercent" class="h-1.5 w-32 sm:w-48" :show-value="false" />
              <span class="w-14 text-right text-xs text-slate-400 tabular-nums">
                {{ enrichAttempt }}/{{ enrichMaxAttempts }}
              </span>
            </div>
          </div>
        </template>
      </Card>
    </Transition>

    <!-- Extraction Results -->
    <Transition name="fade">
      <div v-if="uploadResult" class="mb-8 space-y-4">
        <Card>
          <template #title>
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <h3 class="text-lg font-semibold text-white">Extraction Results</h3>
                <Badge
                  :value="uploadResult.status"
                  :severity="statusSeverity(uploadResult.status)"
                />
              </div>
              <Button
                v-if="uploadResult.status === 'pending'"
                label="Enrich Now"
                icon="pi pi-magic"
                size="small"
                severity="info"
                @click="triggerEnrich(uploadResult.draftId)"
              />
            </div>
          </template>

          <template #content>
            <!-- Enrichment Suggestions -->
            <div
              v-if="showSuggestions"
              class="mb-6 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-5"
            >
              <h4 class="mb-4 flex items-center gap-2 text-sm font-semibold text-emerald-400">
                <Wand2 aria-hidden="true" class=""></Wand2>Enrichment Suggestions
              </h4>

              <div
                v-if="uploadResult.coverArtUrl || spotifyAlbumCover || hasEmbeddedCover"
                class="mb-4 flex flex-wrap gap-4"
              >
                <div v-if="uploadResult.coverArtUrl">
                  <p class="mb-1.5 text-xs font-medium text-slate-500">Embedded</p>
                  <img
                    :src="uploadResult.coverArtUrl"
                    alt="Embedded Cover"
                    class="h-24 w-24 rounded-lg object-cover shadow-xs ring-1 ring-white/8"
                    loading="lazy"
                  />
                </div>
                <div v-else-if="hasEmbeddedCover">
                  <p class="mb-1.5 text-xs font-medium text-slate-500">Embedded</p>
                  <div
                    class="flex h-24 w-24 items-center justify-center rounded-lg border border-white/10 bg-white/8"
                  >
                    <span class="text-[10px] text-slate-400">Cover in file</span>
                  </div>
                </div>
                <div v-if="spotifyAlbumCover">
                  <p class="mb-1.5 text-xs font-medium text-slate-500">Spotify Art</p>

                  <img
                    :src="spotifyAlbumCover"
                    alt="Spotify Album Art"
                    class="h-24 w-24 rounded-lg object-cover shadow-xs ring-2 ring-green-500/50"
                    loading="lazy"
                  />
                </div>
                <div v-if="spotifyArtistImage">
                  <p class="mb-1.5 text-xs font-medium text-slate-500">Artist Image</p>
                  <img
                    :src="spotifyArtistImage"
                    alt="Artist Image"
                    class="h-24 w-24 rounded-lg object-cover shadow-xs ring-2 ring-purple-500/50"
                    loading="lazy"
                  />
                </div>
              </div>

              <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                <div
                  v-for="suggestion in suggestions"
                  :key="suggestion.field"
                  class="flex items-center gap-2 rounded-lg bg-white/4 px-3 py-2"
                >
                  <span class="w-24 shrink-0 text-xs font-medium text-slate-500">{{
                    suggestion.field
                  }}</span>
                  <span class="truncate text-xs font-semibold text-white">
                    {{ suggestion.value }}
                  </span>
                  <div class="ml-auto flex shrink-0 gap-1">
                    <Badge
                      :value="sourceLabel(suggestion.source)"
                      :severity="sourceSeverity(suggestion.source)"
                      size="small"
                    />
                    <Badge
                      :value="confidenceLabel(suggestion.confidence)"
                      :severity="confidenceSeverity(suggestion.confidence)"
                      size="small"
                    />
                  </div>
                </div>
              </div>

              <div
                v-if="musicBrainzInfo || lastFmInfo"
                class="mt-4 flex flex-wrap gap-x-6 gap-y-1 border-t border-emerald-500/10 pt-4 text-xs text-slate-500"
              >
                <span v-if="musicBrainzInfo"
                  ><Book aria-hidden="true" class="mr-1"></Book>{{ musicBrainzInfo }}</span
                >
                <span v-if="lastFmInfo"
                  ><Star aria-hidden="true" class="mr-1"></Star>{{ lastFmInfo }}</span
                >
              </div>
            </div>

            <!-- Extracted Metadata -->
            <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <div v-for="(group, gIdx) in metadataGroups" :key="gIdx" class="space-y-2.5">
                <div v-for="field in group" :key="field.label" class="flex items-center gap-2">
                  <span class="w-20 shrink-0 text-xs font-medium text-slate-500">{{
                    field.label
                  }}</span>
                  <span
                    v-if="field.value"
                    class="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400"
                  >
                    <CheckCircle class="text-[10px]" aria-hidden="true"></CheckCircle
                    >{{ field.value }}
                  </span>
                  <span v-else class="flex items-center gap-1 text-xs text-orange-500">
                    <AlertCircle aria-hidden="true" class="text-[10px]"></AlertCircle>Not found
                  </span>
                </div>
              </div>
            </div>

            <div v-if="lyricsSnippet" class="mt-5 border-t border-white/8 pt-5">
              <h4 class="mb-2 text-sm font-medium text-white/60">Lyrics Snippet</h4>
              <pre
                class="max-h-32 overflow-y-auto rounded-lg bg-white/5 p-3 text-xs leading-relaxed wrap-break-word whitespace-pre-wrap text-slate-400"
                >{{ lyricsSnippet }}</pre>
            </div>
          </template>
        </Card>
      </div>
    </Transition>

    <!-- Drafts List -->
    <div class="mt-8">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 class="text-lg font-semibold text-white">
          Drafts
          <span v-if="totalItems > 0" class="ml-1.5 text-sm font-normal text-slate-400"
            >({{ totalItems }})</span
          >
        </h3>
        <div class="flex items-center gap-3">
          <Button
            v-if="bulkReviewHint"
            label="Review All Pending"
            icon="pi pi-list"
            size="small"
            severity="info"
            outlined
            @click="goBulkReview"
          />
          <SelectButton
            v-model="statusFilter"
            :options="statusOptions"
            option-label="label"
            option-value="value"
            allow-empty
            class="text-sm"
            @change="onFilterChange"
          />
        </div>
      </div>

      <Transition name="fade">
        <Message v-if="bulkReviewHint" severity="info" :closable="true" class="mb-4">
          <div class="flex items-center gap-2">
            <Info aria-hidden="true" class=""></Info>
            <span>
              You have <strong>{{ draftsInReview }}</strong> draft{{
                draftsInReview > 1 ? 's' : ''
              }}
              pending review.
              <button
                class="cursor-pointer underline"
                @click="goBulkReview"
                aria-label="Review all pending drafts"
              >
                Review all pending
              </button>
              to process them sequentially.
            </span>
          </div>
        </Message>
      </Transition>

      <Transition name="fade">
        <Message
          v-if="draftsError"
          severity="error"
          :closable="true"
          class="mb-4"
          @close="draftsError = null"
        >
          <div class="flex items-center gap-3">
            <span>Failed to load drafts.</span>
            <Button
              label="Retry"
              icon="pi pi-refresh"
              size="small"
              severity="danger"
              text
              @click="loadDrafts"
            />
          </div>
        </Message>
      </Transition>

      <Card>
        <template #content>
          <DataTable
            :value="drafts"
            :loading="loadingDrafts"
            striped-rows
            size="small"
            class="w-full"
            :empty-message="
              loadingDrafts ? ' ' : 'No drafts found. Upload an audio file to get started.'
            "
          >
            <Column field="originalFilename" header="Filename" sortable>
              <template #body="{ data }">
                <div class="flex items-center gap-2">
                  <Circle
                    aria-hidden="true"
                    :class="data.hasCoverArt ? 'pi text-emerald-500' : 'pi text-orange-400'"
                    class="text-sm"
                  ></Circle>
                  <span class="max-w-48 truncate">{{ data.originalFilename }}</span>
                </div>
              </template>
            </Column>
            <Column field="title" header="Title" sortable>
              <template #body="{ data }">
                <span v-if="data.title" class="text-emerald-600 dark:text-emerald-400">
                  <CheckCircle aria-hidden="true" class="mr-1 text-xs"></CheckCircle
                  >{{ data.title }}
                </span>
                <span v-else class="text-orange-500">
                  <AlertCircle aria-hidden="true" class="mr-1 text-xs"></AlertCircle>Not found
                </span>
              </template>
            </Column>
            <Column field="artist" header="Artist">
              <template #body="{ data }">
                <span v-if="data.artist" class="text-emerald-600 dark:text-emerald-400">
                  <CheckCircle aria-hidden="true" class="mr-1 text-xs"></CheckCircle>
                  {{ data.artist }}
                  <span
                    v-if="hasFeatArtists(data.artist)"
                    class="ml-1.5 rounded-full bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-medium text-purple-400"
                    >feat.</span
                  >
                </span>
                <span v-else class="text-orange-500">
                  <AlertCircle aria-hidden="true" class="mr-1 text-xs"></AlertCircle>Not found
                </span>
              </template>
            </Column>
            <Column field="format" header="Format" class="w-20" />
            <Column field="durationSeconds" header="Duration">
              <template #body="{ data }">
                {{ formatDuration(data.durationSeconds) }}
              </template>
            </Column>
            <Column field="status" header="Status" class="w-28">
              <template #body="{ data }">
                <Badge :value="data.status" :severity="statusSeverity(data.status)" />
              </template>
            </Column>
            <Column field="createdAt" header="Uploaded" class="w-36">
              <template #body="{ data }">
                {{ formatDate(data.createdAt) }}
              </template>
            </Column>
            <Column header="Actions" class="w-32">
              <template #body="{ data }">
                <div class="flex items-center gap-1">
                  <Button
                    v-if="data.status === 'review'"
                    label="Review"
                    icon="pi pi-eye"
                    size="small"
                    severity="info"
                    @click="openReview(data.id)"
                  />
                  <Button
                    icon="pi pi-trash"
                    size="small"
                    severity="danger"
                    text
                    aria-label="Delete draft"
                    @click="confirmDelete(data.id)"
                  />
                </div>
              </template>
            </Column>
          </DataTable>

          <Paginator
            v-if="totalItems > 0"
            :rows="pageSize"
            :total-records="totalItems"
            :first="(currentPage - 1) * pageSize"
            class="mt-4"
            @page="handlePageChange"
          />
        </template>
      </Card>
    </div>

    <!-- Delete Confirmation Dialog -->
    <Dialog
      v-model:visible="deleteDialogVisible"
      header="Delete Draft"
      :modal="true"
      class="w-full max-w-md"
    >
      <div class="flex items-start gap-4">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/15">
          <AlertTriangle aria-hidden="true" class="text-xl text-red-400"></AlertTriangle>
        </div>
        <div>
          <p class="text-sm text-white">Are you sure you want to delete this draft?</p>
          <p class="mt-1 text-xs text-slate-400">
            This action cannot be undone. The audio file and all associated metadata will be
            permanently removed.
          </p>
        </div>
      </div>
      <template #footer>
        <Button
          label="Cancel"
          severity="secondary"
          text
          @click="deleteDialogVisible = false"
          :disabled="deleting"
        />
        <Button
          label="Delete"
          severity="danger"
          icon="pi pi-trash"
          :loading="deleting"
          @click="handleDelete"
        />
      </template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import {
  AlertCircle,
  AlertTriangle,
  Book,
  CheckCircle,
  Circle,
  CloudUpload,
  Info,
  Loader2,
  Star,
  Wand2,
} from 'lucide-vue-next'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import type {
  DraftListItem,
  EnrichmentResult,
  UploadResponse,
} from '@/services/api/ingestion/types'

import AdminSectionHeader from '@/components/admin/AdminSectionHeader.vue'
import { useEnrichmentPolling } from '@/composables/admin'
import { useIngestionApi } from '@/services/api/ingestion/routes'
import { formatDuration } from '@/utils/format'

const router = useRouter()
const toast = useToast()
const ingestionApi = useIngestionApi()

const fileInputRef = ref<HTMLInputElement | null>(null)
const isDragOver = ref(false)
const uploading = ref(false)
let uploadAbort: AbortController | null = null
const uploadProgress = ref('')
const uploadError = ref<null | string>(null)
const uploadResult = ref<null | UploadResponse>(null)

const enrichMaxAttempts = 30
const {
  attempts: enrichAttempt,
  polling: enrichPollActive,
  start: startPolling,
  stop: stopPolling,
} = useEnrichmentPolling()

const enrichmentResult = ref<EnrichmentResult | null>(null)

const statusOptions = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'Enriching', value: 'enriching' },
  { label: 'Review', value: 'review' },
  { label: 'Accepted', value: 'accepted' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Published', value: 'published' },
  { label: 'Enrich. Failed', value: 'enrichment_failed' },
]
const statusFilter = ref('')
const drafts = ref<DraftListItem[]>([])
const loadingDrafts = ref(false)
const draftsError = ref<null | string>(null)
const currentPage = ref(1)
const pageSize = ref(20)
const totalItems = ref(0)

const enrichPercent = computed(() => (enrichAttempt.value / enrichMaxAttempts) * 100)

const bulkReviewHint = computed(() => draftsInReview.value >= 10)
const draftsInReview = computed(() => drafts.value.filter((d) => d.status === 'review').length)

// ── Delete draft ──
const deleteDialogVisible = ref(false)
const deleteTargetId = ref<null | string>(null)
const deleting = ref(false)

const lyricsSnippet = computed(() => {
  const lyrics = uploadResult.value?.extractedMetadata?.lyrics
  if (!lyrics) return ''
  return lyrics.split('\n').slice(0, 5).join('\n')
})

const metadataGroups = computed(() => [
  [
    { label: 'Title', value: uploadResult.value?.extractedMetadata?.title },
    { label: 'Artist', value: uploadResult.value?.extractedMetadata?.artist },
    { label: 'Album', value: uploadResult.value?.extractedMetadata?.album },
    { label: 'Album Artist', value: uploadResult.value?.extractedMetadata?.albumArtist },
  ],
  [
    {
      label: 'Year',
      value: uploadResult.value?.extractedMetadata?.year
        ? String(uploadResult.value.extractedMetadata.year)
        : '',
    },
    { label: 'Genre', value: uploadResult.value?.extractedMetadata?.genre },
    {
      label: 'Track',
      value: formatTrack(
        uploadResult.value?.extractedMetadata?.trackNumber,
        uploadResult.value?.extractedMetadata?.trackTotal,
      ),
    },
    {
      label: 'Disc',
      value: formatTrack(
        uploadResult.value?.extractedMetadata?.discNumber,
        uploadResult.value?.extractedMetadata?.discTotal,
      ),
    },
  ],
  [
    { label: 'Duration', value: formatDuration(uploadResult.value?.durationSeconds) },
    {
      label: 'Bitrate',
      value: uploadResult.value?.bitrate ? `${uploadResult.value.bitrate} kbps` : '',
    },
    { label: 'Format', value: uploadResult.value?.format },
    { label: 'Composer', value: uploadResult.value?.extractedMetadata?.composer },
  ],
])

const suggestions = computed(() => enrichmentResult.value?.suggestions || [])
const showSuggestions = computed(() => suggestions.value.length > 0)

const spotifyAlbumCover = computed(() => enrichmentResult.value?.spotify?.albumCoverUrl || null)
const spotifyArtistImage = computed(() => enrichmentResult.value?.spotify?.artistImageUrl || null)

const hasEmbeddedCover = computed(() => uploadResult.value?.extractedMetadata?.hasCoverArt || false)

const musicBrainzInfo = computed(() => {
  const mb = enrichmentResult.value?.musicbrainz
  if (!mb) return null
  if (mb.artistName! && mb.albumName! && mb.releaseYear!) return null
  const parts: string[] = []
  if (mb.artistName) parts.push(`Artist: ${mb.artistName}`)
  if (mb.albumName) parts.push(`Album: ${mb.albumName}`)
  if (mb.releaseYear) parts.push(`Year: ${mb.releaseYear}`)
  if (mb.genres?.length) parts.push(`Genres: ${mb.genres.slice(0, 4).join(', ')}`)
  return parts.join(' \u00B7 ')
})

const lastFmInfo = computed(() => {
  const lf = enrichmentResult.value?.lastfm
  if (!lf) return null
  if (lf.playCount! && lf.listenerCount! && lf.tags?.length) return null
  const parts: string[] = []
  if (lf.playCount) parts.push(`${lf.playCount.toLocaleString()} plays`)
  if (lf.listenerCount) parts.push(`${lf.listenerCount.toLocaleString()} listeners`)
  if (lf.tags?.length) parts.push(`Tags: ${lf.tags.slice(0, 4).join(', ')}`)
  return parts.join(' \u00B7 ')
})

function cancelUpload() {
  uploadAbort?.abort()
  uploadAbort = null
  uploading.value = false
  enrichPollingStop()
}

function confidenceLabel(confidence: string): string {
  switch (confidence) {
    case 'exact_match':
      return 'Exact'
    case 'fallback':
      return 'Fallback'
    case 'fuzzy':
      return 'Fuzzy'
    default:
      return confidence
  }
}

function confidenceSeverity(confidence: string) {
  switch (confidence) {
    case 'exact_match':
      return 'success'
    case 'fallback':
      return 'danger'
    case 'fuzzy':
      return 'warn'
    default:
      return undefined
  }
}

function confirmDelete(draftId: string) {
  deleteTargetId.value = draftId
  deleteDialogVisible.value = true
}

function enrichPollingStart(draftId: string) {
  startPolling(draftId, {
    maxAttempts: enrichMaxAttempts,
    onComplete: (detail) => {
      if (detail.enrichedMetadata?.enrichment_attempted) {
        enrichmentResult.value = detail.enrichedMetadata
      }
      uploadResult.value = { ...uploadResult.value!, status: detail.status }
      loadDrafts()
    },
    onTimeout: () => {
      uploadError.value = 'Enrichment timed out after 60s.'
    },
  })
}

function enrichPollingStop() {
  stopPolling()
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    return d.toLocaleDateString('en-US', {
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      month: 'short',
    })
  } catch (err) {
    console.error('Date formatting failed:', err)
    return dateStr
  }
}

function formatTrack(num?: number, total?: number): string {
  if (!num && !total) return ''
  if (num && total) return `${num} / ${total}`
  if (num) return String(num)
  return ''
}

function goBulkReview() {
  const reviewId = drafts.value.find((d) => d.status === 'review')?.id
  if (reviewId) {
    router.push({ name: 'admin.ingestion.review', params: { id: reviewId } })
  }
}

async function handleDelete() {
  if (!deleteTargetId.value) return
  deleting.value = true
  try {
    await ingestionApi.deleteDraft(deleteTargetId.value)
    drafts.value = drafts.value.filter((d) => d.id !== deleteTargetId.value)
    totalItems.value = Math.max(0, totalItems.value - 1)
    toast.add({
      detail: 'The draft has been permanently deleted.',
      life: 3000,
      severity: 'success',
      summary: 'Draft deleted',
    })
    deleteDialogVisible.value = false
    deleteTargetId.value = null
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status
    if (status === 403) {
      toast.add({
        detail: "You don't have permission to delete this draft.",
        life: 5000,
        severity: 'error',
        summary: 'Permission denied',
      })
    } else if (status === 404) {
      toast.add({
        detail: 'This draft may have already been deleted.',
        life: 4000,
        severity: 'warn',
        summary: 'Not found',
      })
      // Remove from local list since it's gone
      drafts.value = drafts.value.filter((d) => d.id !== deleteTargetId.value)
      totalItems.value = Math.max(0, totalItems.value - 1)
      deleteDialogVisible.value = false
      deleteTargetId.value = null
    } else {
      toast.add({
        detail: err instanceof Error ? err.message : 'Failed to delete draft.',
        life: 5000,
        severity: 'error',
        summary: 'Delete failed',
      })
    }
  } finally {
    deleting.value = false
  }
}

function handleDrop(e: DragEvent) {
  isDragOver.value = false
  if (uploading.value) return
  const files = e.dataTransfer?.files
  if (files && files.length > 0 && files[0]) {
    uploadFile(files[0])
  }
}

function handleFileSelect(e: Event) {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    uploadFile(file)
  }
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

function handlePageChange(event: { first: number; rows: number }) {
  currentPage.value = Math.floor(event.first / event.rows) + 1
  pageSize.value = event.rows
  loadDrafts()
}

function hasFeatArtists(artist: string): boolean {
  return /feat\.|ft\.|featuring/i.test(artist)
}

async function loadDrafts() {
  loadingDrafts.value = true
  draftsError.value = null
  try {
    const response = await ingestionApi.listDrafts({
      limit: pageSize.value,
      page: currentPage.value,
      status: statusFilter.value || undefined,
    })
    drafts.value = response.items || []
    totalItems.value = response.total || 0
  } catch (err) {
    console.error('Failed to load drafts:', err)
    drafts.value = []
    totalItems.value = 0
    draftsError.value = 'Failed to load drafts.'
  } finally {
    loadingDrafts.value = false
  }
}

function onFilterChange() {
  currentPage.value = 1
  loadDrafts()
}

function openReview(id: string) {
  router.push({ name: 'admin.ingestion.review', params: { id } })
}

function sourceLabel(source: string): string {
  switch (source) {
    case 'file':
      return 'Embedded'
    case 'lastfm':
      return 'Last.fm'
    case 'musicbrainz':
      return 'MusicBrainz'
    case 'spotify':
      return 'Spotify'
    default:
      return source
  }
}

function sourceSeverity(source: string) {
  switch (source) {
    case 'file':
      return 'info'
    case 'lastfm':
      return 'help'
    case 'musicbrainz':
      return 'warn'
    case 'spotify':
      return 'success'
    default:
      return undefined
  }
}

function statusSeverity(status: string) {
  switch (status) {
    case 'accepted':
      return 'success'
    case 'enriching':
      return 'info'
    case 'enrichment_failed':
      return 'danger'
    case 'pending':
      return 'warn'
    case 'published':
      return 'success'
    case 'rejected':
      return 'danger'
    case 'review':
      return 'info'
    default:
      return undefined
  }
}

async function triggerEnrich(draftId: string) {
  try {
    await ingestionApi.enrichDraft(draftId)
    enrichPollingStart(draftId)
  } catch (err) {
    console.error('Failed to start enrichment:', err)
    uploadError.value = 'Failed to start enrichment.'
  }
}

function triggerFileInput() {
  if (!uploading.value) {
    fileInputRef.value?.click()
  }
}

async function uploadFile(file: File) {
  uploading.value = true
  enrichPollingStop()
  uploadError.value = null
  uploadResult.value = null
  enrichmentResult.value = null

  uploadAbort = new AbortController()

  // Use presigned direct S3 upload for large files (>4MB) to avoid
  // Vercel serverless body limits. Smaller files use the legacy multipart route.
  const LARGE_FILE_THRESHOLD = 4 * 1024 * 1024 // 4 MB

  try {
    let result
    if (file.size > LARGE_FILE_THRESHOLD) {
      // Phase 1: get presigned PUT URL
      const prepared = await ingestionApi.prepareUpload(
        file.name,
        file.type,
        file.size,
        undefined, // config
        { signal: uploadAbort.signal }, // requestConfig
      )

      try {
        // Phase 2: PUT file directly to S3
        const putRes = await fetch(prepared.uploadUrl, {
          body: file,
          headers: { 'Content-Type': file.type },
          method: 'PUT',
          signal: uploadAbort.signal,
        })
        if (!putRes.ok) {
          throw new Error(`S3 upload failed: ${putRes.statusText}`)
        }

        // Phase 3: tell backend to verify and create draft
        result = await ingestionApi.completeUpload(
          prepared.draftId,
          prepared.key,
          undefined, // config
          { signal: uploadAbort.signal }, // requestConfig
        )
      } catch {
        // Direct S3 PUT blocked (e.g. CORS from Vercel). Fall back to backend
        // multipart upload which proxies to S3 server-side (no CORS issue).
        uploadProgress.value = 'S3 direct upload blocked, falling back to backend upload...'
        result = await ingestionApi.uploadAudio(file, undefined, {
          onUploadProgress(progressEvent) {
            if (progressEvent.total) {
              const pct = Math.round((progressEvent.loaded / progressEvent.total) * 100)
              const mbLoaded = (progressEvent.loaded / 1024 / 1024).toFixed(1)
              const mbTotal = (progressEvent.total / 1024 / 1024).toFixed(1)
              uploadProgress.value = `${pct}% (${mbLoaded} MB / ${mbTotal} MB)`
            }
          },
          signal: uploadAbort.signal,
        })
      }
    } else {
      result = await ingestionApi.uploadAudio(file, undefined, {
        onUploadProgress(progressEvent) {
          if (progressEvent.total) {
            const pct = Math.round((progressEvent.loaded / progressEvent.total) * 100)
            const mbLoaded = (progressEvent.loaded / 1024 / 1024).toFixed(1)
            const mbTotal = (progressEvent.total / 1024 / 1024).toFixed(1)
            uploadProgress.value = `${pct}% (${mbLoaded} MB / ${mbTotal} MB)`
          }
        },
        signal: uploadAbort.signal,
      })
    }

    uploadResult.value = result
    if (result.status === 'enriching') {
      enrichPollingStart(result.draftId)
    }
    await loadDrafts()
  } catch (err) {
    const errObj = err as null | { code?: string; message?: string }
    if (errObj?.code !== 'ERR_CANCELED' && errObj?.message !== 'canceled') {
      uploadError.value = errObj?.message || 'Upload failed. Please try again.'
    }
  } finally {
    uploading.value = false
    uploadAbort = null
  }
}

onMounted(() => {
  loadDrafts()
})

onUnmounted(() => {
  enrichPollingStop()
  uploadAbort?.abort()
})
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
