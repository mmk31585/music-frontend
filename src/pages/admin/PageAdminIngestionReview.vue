<template>
  <div class="mx-auto w-full max-w-5xl px-3 py-5 sm:px-4 md:px-6 lg:px-8 lg:py-6" dir="rtl">
    <AdminSectionHeader
      :description="headerDescription"
      eyebrow="مدیریت محتوا"
      title="بررسی پیش‌نویس ورود موسیقی"
    >
      <template #actions>
        <Button
          v-if="
            !enriching &&
            (draftDetail?.status === 'pending' || draftDetail?.status === 'enrichment_failed')
          "
          class="bg-warning-subtle! text-warning! border-warning/25! hover:bg-warning/20! min-h-11! rounded-xl! border! px-4! motion-reduce:transition-none"
          icon="pi pi-sparkles"
          label="غنی‌سازی الان"
          severity="warn"
          size="small"
          type="button"
          @click="triggerEnrich"
        />
        <Button
          v-if="enriching"
          class="min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
          disabled
          icon="pi pi-spin pi-spinner"
          label="در حال غنی‌سازی…"
          severity="warn"
          size="small"
          type="button"
        />
        <Button
          class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
          icon="pi pi-arrow-right"
          label="بازگشت به فهرست"
          severity="secondary"
          text
          type="button"
          @click="goBack"
        />
      </template>
    </AdminSectionHeader>

    <div v-if="reviewQueue.length > 1" class="glass-panel border-border-subtle mb-4 space-y-2.5 rounded-2xl border px-4 py-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 text-xs">
          <span class="bg-accent-subtle text-accent rounded-full px-2.5 py-0.5 font-bold tabular-nums">
            {{ toPersianDigits(currentQueueIndex + 1) }} از {{ toPersianDigits(reviewQueue.length) }}
          </span>
          <span class="text-secondary font-medium">در حال بررسی صف بارگذاری دسته‌ای</span>
          <span class="text-tertiary hidden text-[11px] sm:inline">(Alt + ← / →)</span>
        </div>
        <div class="flex items-center gap-1.5">
          <Button
            :disabled="!prevQueueDraftId"
            class="min-h-8! rounded-lg! px-2.5! text-xs!"
            icon="pi pi-chevron-right"
            label="قبلی"
            outlined
            severity="secondary"
            size="small"
            type="button"
            @click="prevQueueDraftId && goToQueueDraft(prevQueueDraftId)"
          />
          <Button
            :disabled="!nextQueueDraftId"
            class="min-h-8! rounded-lg! px-2.5! text-xs!"
            icon="pi pi-chevron-left"
            icon-pos="right"
            label="بعدی"
            severity="info"
            size="small"
            type="button"
            @click="nextQueueDraftId && goToQueueDraft(nextQueueDraftId)"
          />
        </div>
      </div>
      <div class="bg-surface-2 h-1.5 w-full overflow-hidden rounded-full">
        <div
          class="bg-accent h-full rounded-full transition-all duration-300"
          :style="{ width: `${Math.round(((currentQueueIndex + 1) / reviewQueue.length) * 100)}%` }"
        />
      </div>
    </div>

    <div v-if="loading" class="py-20 text-center">
      <Loader2
        aria-hidden="true"
        class="text-tertiary mx-auto h-8 w-8 animate-spin motion-reduce:animate-none"
      />
      <p class="text-secondary mt-4 text-sm">در حال بارگذاری پیش‌نویس…</p>
    </div>

    <div v-else-if="error" class="mb-8">
      <Message :closable="false" severity="error">{{ error }}</Message>
    </div>

    <div v-else-if="published && publishResult" class="space-y-4">
      <IngestionReviewSuccess
        :filename="draftDetail?.originalFilename || ''"
        :final-metadata="finalMetadata"
        :publish-result="publishResult"
        @back="goBack"
      />
      <div v-if="nextQueueDraftId" class="flex justify-center">
        <Button
          class="min-h-11! rounded-xl! px-6! text-sm! font-bold!"
          icon="pi pi-chevron-left"
          icon-pos="right"
          :label="`بررسی قطعه بعدی (${toPersianDigits(currentQueueIndex + 2)} از ${toPersianDigits(reviewQueue.length)})`"
          severity="success"
          type="button"
          @click="goToQueueDraft(nextQueueDraftId)"
        />
      </div>
    </div>

    <template v-else>
      <!-- Extracted metadata summary -->
      <div
        v-if="extractedTitle || extractedArtist || extractedAlbum"
        class="glass-panel border-border-subtle mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border px-4 py-3"
      >
        <div v-if="extractedTitle" class="flex min-w-0 items-center gap-1.5 text-xs">
          <Music aria-hidden="true" class="text-tertiary h-3.5 w-3.5 shrink-0" />
          <span class="text-tertiary">عنوان:</span>
          <span class="text-primary truncate font-medium">{{ extractedTitle }}</span>
        </div>
        <div v-if="extractedArtist" class="flex min-w-0 items-center gap-1.5 text-xs">
          <User aria-hidden="true" class="text-tertiary h-3.5 w-3.5 shrink-0" />
          <span class="text-tertiary">هنرمند:</span>
          <span class="text-primary truncate font-medium">{{ extractedArtist }}</span>
        </div>
        <div v-if="extractedAlbum" class="flex min-w-0 items-center gap-1.5 text-xs">
          <Book aria-hidden="true" class="text-tertiary h-3.5 w-3.5 shrink-0" />
          <span class="text-tertiary">آلبوم:</span>
          <span class="text-primary truncate font-medium">{{ extractedAlbum }}</span>
        </div>
      </div>

      <!-- Stepper -->
      <nav aria-label="مراحل بررسی پیش‌نویس" class="mb-6 overflow-x-auto pb-1 sm:mb-8">
        <div class="flex items-center gap-1.5 sm:gap-2">
          <div v-for="(s, i) in steps" :key="s.key" class="flex shrink-0 items-center">
            <button
              :aria-current="step === i ? 'step' : undefined"
              class="flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors motion-reduce:transition-none"
              :class="stepperClass(i)"
              type="button"
              @click="step = i"
            >
              <span
                class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums"
                :class="stepIconClass(i)"
              >
                <Check v-if="i < step" aria-hidden="true" class="h-3 w-3" />
                <span v-else>{{ toPersianDigits(i + 1) }}</span>
              </span>
              {{ s.label }}
            </button>
            <ChevronLeft
              v-if="i < steps.length - 1"
              aria-hidden="true"
              class="text-tertiary mx-1 h-4 w-4 shrink-0 sm:mx-2"
            />
          </div>
        </div>
      </nav>

      <div v-if="enriching" class="mb-6">
        <Message :closable="false" severity="info">
          <div class="flex items-center gap-2 text-xs sm:text-sm">
            <Loader2
              aria-hidden="true"
              class="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none"
            />
            <span>
              غنی‌سازی در حال انجام است؛ پس از اتمام، کاورها، زندگی‌نامه و پیشنهادها نمایش داده می‌شوند.
            </span>
          </div>
        </Message>
      </div>

      <div v-if="enrichmentComplete" class="mb-6">
        <Message :closable="true" severity="success" @close="enrichmentComplete = false">
          <div class="flex items-start gap-2 text-xs leading-relaxed sm:text-sm">
            <CheckCircle aria-hidden="true" class="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              غنی‌سازی کامل شد.
              <template v-if="enrichmentSourcesText">
                اطلاعات از {{ enrichmentSourcesText }} دریافت و در فیلدهای خالی اعمال شد.
              </template>
              <template v-else>
                اطلاعاتی از منابع خارجی یافت نشد؛ می‌توانید فیلدها را به‌صورت دستی تکمیل کنید.
              </template>
              برای استفاده از هر پیشنهاد، روی تصویر یا دکمه «اعمال» کلیک کنید.
            </span>
          </div>
        </Message>
      </div>

      <div
        v-if="
          !enriching &&
          (draftDetail?.status === 'pending' || draftDetail?.status === 'enrichment_failed')
        "
        class="mb-6"
      >
        <Message :closable="false" severity="warn">
          <div class="flex items-start gap-2 text-xs leading-relaxed sm:text-sm">
            <AlertTriangle aria-hidden="true" class="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <template v-if="draftDetail?.status === 'pending'">
                این پیش‌نویس هنوز غنی‌سازی نشده است. پیش از انتشار نهایی، دکمه «غنی‌سازی الان» را بزنید تا پیش‌نویس به وضعیت آماده بررسی منتقل شود.
              </template>
              <template v-else>
                غنی‌سازی قبلی ناموفق بود. می‌توانید دوباره «غنی‌سازی الان» را بزنید یا اطلاعات را به‌صورت دستی تکمیل و منتشر کنید.
              </template>
            </span>
          </div>
        </Message>
      </div>

      <Transition mode="out-in" name="fade">
        <div :key="step">
          <IngestionReviewArtistStep v-if="step === 0" />
          <IngestionReviewAlbumStep v-if="step === 1" />
          <IngestionReviewTrackStep v-if="step === 2" />
          <IngestionReviewConfirmStep
            v-if="step === 3"
            :final-metadata="finalMetadata"
            :publishing-error="publishingError"
          />
        </div>
      </Transition>

      <div
        class="border-border-subtle mt-8 flex flex-col gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <Button
            v-if="step > 0"
            class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
            icon="pi pi-chevron-right"
            label="مرحله قبل"
            severity="secondary"
            text
            type="button"
            @click="step--"
          />
        </div>
        <div class="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <Button
            v-if="step < 3"
            :disabled="!canProceed"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! border-0! px-4! motion-reduce:transition-none"
            icon="pi pi-chevron-left"
            icon-pos="right"
            label="مرحله بعد"
            type="button"
            @click="step++"
          />
          <Button
            v-if="step === 3"
            :disabled="!isValid"
            :loading="publishing"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! border-0! px-5! motion-reduce:transition-none"
            icon="pi pi-check"
            label="انتشار در کاتالوگ"
            type="button"
            @click="publish"
          />
          <Button
            :loading="rejecting"
            class="text-danger! hover:bg-danger-subtle! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
            icon="pi pi-times"
            label="رد پیش‌نویس"
            severity="danger"
            text
            type="button"
            @click="confirmReject"
          />
        </div>
      </div>
    </template>

    <IngestionReviewRejectDialog
      v-model:visible="rejectDialogVisible"
      :rejecting="rejecting"
      @confirm="rejectDraft"
    />
  </div>
</template>

<script setup lang="ts">
import {
  AlertTriangle,
  Book,
  Check,
  CheckCircle,
  ChevronLeft,
  Loader2,
  Music,
  User,
} from 'lucide-vue-next'
import { useToast } from 'primevue/usetoast'
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'

import type {
  AlbumSearchResult,
  ArtistSearchResult,
  DraftDetailResponse,
  EnrichedSuggestion,
  EnrichmentResult,
  FinalizeResult,
  SaveFinalMetadataRequest,
} from '@/services/api/ingestion/types'

import AdminSectionHeader from '@/components/admin/AdminSectionHeader.vue'
import IngestionReviewAlbumStep from '@/components/admin/IngestionReviewAlbumStep.vue'
import IngestionReviewArtistStep from '@/components/admin/IngestionReviewArtistStep.vue'
import IngestionReviewConfirmStep from '@/components/admin/IngestionReviewConfirmStep.vue'
import IngestionReviewRejectDialog from '@/components/admin/IngestionReviewRejectDialog.vue'
import IngestionReviewSuccess from '@/components/admin/IngestionReviewSuccess.vue'
import IngestionReviewTrackStep from '@/components/admin/IngestionReviewTrackStep.vue'
import { useEnrichmentPolling } from '@/composables/admin'
import { provideIngestionReviewContext } from '@/composables/useIngestionReviewContext'
import { useIngestionApi } from '@/services/api/ingestion/routes'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

// TODO LOW: Album upsert in finalization doesn't use embedded cover as fallback when user doesn't provide one.
defineOptions({ name: 'PageAdminIngestionReview' })

const route = useRoute()
const router = useRouter()
const toast = useToast()
const ingestionApi = useIngestionApi()
const { start: startPolling } = useEnrichmentPolling()

const draftId = computed(() => String(route.params.id || ''))
const reviewQueue = computed<string[]>(() => {
  const raw = route.query.queue
  const str = typeof raw === 'string' ? raw : Array.isArray(raw) && typeof raw[0] === 'string' ? raw[0] : ''
  return str
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
})
const currentQueueIndex = computed(() => reviewQueue.value.indexOf(draftId.value))
const prevQueueDraftId = computed(() =>
  currentQueueIndex.value > 0 ? (reviewQueue.value[currentQueueIndex.value - 1] ?? null) : null,
)
const nextQueueDraftId = computed(() =>
  currentQueueIndex.value >= 0 && currentQueueIndex.value < reviewQueue.value.length - 1
    ? (reviewQueue.value[currentQueueIndex.value + 1] ?? null)
    : null,
)

function goToQueueDraft(nextId: string) {
  void router.push({
    name: 'admin.ingestion.review',
    params: { id: nextId },
    query: reviewQueue.value.length > 1 ? { queue: reviewQueue.value.join(',') } : undefined,
  })
}

const loading = ref(true)
const error = ref<null | string>(null)
const publishing = ref(false)
const publishingError = ref<null | string>(null)
const rejecting = ref(false)
const published = ref(false)
const publishResult = ref<FinalizeResult | null>(null)
const rejectDialogVisible = ref(false)
const lyricsExpanded = ref(false)

const audioPlaying = ref(false)
const audioCurrentTime = ref(0)
const audioDuration = ref(0)
const showSyncedLyrics = ref(false)

const enriching = ref(false)
const enrichmentComplete = ref(false)
const enrichingArtist = ref(false)
const enrichingAlbum = ref(false)
const enrichingTrack = ref(false)

const draftDetail = ref<DraftDetailResponse | null>(null)
const enrichment = ref<EnrichmentResult | null>(null)
const step = ref(0)
const hasUnsavedChanges = ref(false)
let suppressDirtyWatch = false

const finalMetadata = reactive<SaveFinalMetadataRequest>({
  album: {
    action: 'create',
    coverUrl: '',
    genre: '',
    musicbrainzReleaseId: '',
    releaseYear: undefined,
    title: '',
  },
  artists: [
    { action: 'create', bio: '', country: '', imageUrl: '', musicbrainzMbid: '', name: '' },
  ],
  track: {
    coverUrl: '',
    durationSeconds: 0,
    explicit: false,
    genre: '',
    language: 'fa',
    lyrics: '',
    spotifyPreviewUrl: '',
    title: '',
    trackNumber: undefined,
  },
})

const headerDescription = computed(() => {
  const name = draftDetail.value?.originalFilename || ''
  const duration = formatTimePersian(draftDetail.value?.durationSeconds)
  return name ? `${name} — ${duration}` : `مدت زمان: ${duration}`
})

const trackAudioUrl = computed(() => {
  return draftDetail.value?.assets?.find((a) => a.assetType === 'audio')?.url || null
})

const lyricsType = computed(() => {
  const val = findSuggestion('lyrics_type')?.value
  return typeof val === 'string' && val ? val : 'plain'
})

const steps = [
  { key: 'artist', label: 'هنرمند' },
  { key: 'album', label: 'آلبوم' },
  { key: 'track', label: 'قطعه' },
  { key: 'confirm', label: 'تأیید نهایی' },
]

const embeddedCover = computed(() => {
  return (
    draftDetail.value?.assets?.find((a) => a.assetType === 'cover' || a.assetType === 'track_cover')
      ?.url || null
  )
})

const artistImageAsset = computed(() => {
  return draftDetail.value?.assets?.find((a) => a.assetType === 'artist_image')?.url || null
})

const albumCoverAsset = computed(() => {
  return draftDetail.value?.assets?.find((a) => a.assetType === 'album_cover')?.url || null
})

const suggestedAlbumCover = computed(() => {
  return (
    enrichment.value?.spotify?.albumCoverUrl ||
    enrichment.value?.lastfm?.albumCoverUrl ||
    enrichment.value?.ml?.albumCoverUrl ||
    null
  )
})

const suggestedLastfmAlbumCover = computed(() => {
  return enrichment.value?.lastfm?.albumCoverUrl || null
})

const enrichmentSourcesText = computed(() => {
  const e = enrichment.value
  const sources: string[] = []
  if (e?.spotify) sources.push('Spotify')
  if (e?.lastfm) sources.push('Last.fm')
  if (e?.musicbrainz) sources.push('MusicBrainz')
  if (e?.ml) sources.push('سرویس ML')
  return sources.join('، ')
})

const selectedArtistId = ref<string | undefined>()
const selectedAlbumId = ref<string | undefined>()
const artistSearchQuery = ref('')
const albumSearchQuery = ref('')
const artistSearchResults = ref<ArtistSearchResult[]>([])
const albumSearchResults = ref<AlbumSearchResult[]>([])
const artistSearching = ref(false)
const albumSearching = ref(false)
let artistSearchTimer: null | ReturnType<typeof setTimeout> = null
let albumSearchTimer: null | ReturnType<typeof setTimeout> = null

const albumValid = computed(
  () => finalMetadata.album.action === 'skip' || finalMetadata.album.title.trim().length > 0,
)

const canProceed = computed(() => {
  if (step.value === 0) {
    return (
      (finalMetadata.artists[0]?.name?.trim().length ?? 0) > 0 &&
      finalMetadata.artists.every((a) => a.action !== 'link' || Boolean(a.existingId))
    )
  }
  if (step.value === 1) return albumValid.value
  if (step.value === 2) return finalMetadata.track.title.trim().length > 0
  return true
})

const extractedTitle = computed(() => draftDetail.value?.extractedMetadata?.title || '')
const extractedArtist = computed(() => draftDetail.value?.extractedMetadata?.artist || '')
const extractedAlbum = computed(() => draftDetail.value?.extractedMetadata?.album || '')

const isValid = computed(() => {
  return (
    (finalMetadata.artists[0]?.name?.trim().length ?? 0) > 0 &&
    albumValid.value &&
    finalMetadata.track.title.trim().length > 0
  )
})

// ── Featured artists management ──
const featuredArtistDefaults = () => ({
  action: 'create' as const,
  bio: '',
  country: '',
  imageUrl: '',
  musicbrainzMbid: '',
  name: '',
})

function addFeaturedArtist() {
  finalMetadata.artists.push(featuredArtistDefaults())
  hasUnsavedChanges.value = true
}

const PERSIAN_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/

function applyEnrichmentToEmptyFields() {
  const mb = enrichment.value?.musicbrainz
  const lfm = enrichment.value?.lastfm
  const lrc = enrichment.value?.lrclib
  const spot = enrichment.value?.spotify
  const ml = enrichment.value?.ml
  const sug = enrichment.value?.suggestions || []

  const sugMap = buildSuggestionMap(sug)

  const artist = finalMetadata.artists[0]
  if (artist) {
    if (!artist.bio) artist.bio = lfm?.artistBio || sugMap.get('artist_bio') || ''
    if (!artist.imageUrl) {
      artist.imageUrl =
        spot?.artistImageUrl ||
        lfm?.artistImageUrl ||
        ml?.artistImageUrl ||
        sugMap.get('artist_image_url') ||
        ''
    }
    if (!artist.musicbrainzMbid && mb?.artistMbid) artist.musicbrainzMbid = mb.artistMbid
  }
  if (!finalMetadata.album.musicbrainzReleaseId && mb?.albumMbid) {
    finalMetadata.album.musicbrainzReleaseId = mb.albumMbid
  }
  if (!finalMetadata.track.lyrics) {
    const candidateLyrics =
      lrc?.syncedLyrics || ml?.lyrics || lrc?.plainLyrics || sugMap.get('lyrics') || ''
    if (candidateLyrics) {
      finalMetadata.track.lyrics = candidateLyrics
    }
  }
}

function buildSuggestionMap(suggestions: EnrichedSuggestion[]): Map<string, string> {
  const map = new Map<string, string>()
  for (const s of suggestions) {
    if (s.value !== null && s.value !== undefined) {
      map.set(s.field, String(s.value))
    }
  }
  return map
}

function clearSectionEnriching() {
  enrichingArtist.value = false
  enrichingAlbum.value = false
  enrichingTrack.value = false
}

function confidenceLabel(c: string): string {
  const map: Record<string, string> = {
    exact_match: 'دقیق',
    fallback: 'جایگزین',
    fuzzy: 'تقریبی',
  }
  return map[c] || c
}

function confidenceSeverity(c: string) {
  const map: Record<string, string> = { exact_match: 'success', fallback: 'danger', fuzzy: 'warn' }
  return map[c] || undefined
}

function confirmReject() {
  rejectDialogVisible.value = true
}

function debouncedAlbumSearch() {
  if (albumSearchTimer) clearTimeout(albumSearchTimer)
  const q = albumSearchQuery.value.trim()
  if (q.length < 2) {
    albumSearchResults.value = []
    return
  }
  albumSearchTimer = setTimeout(async () => {
    albumSearching.value = true
    try {
      const res = await ingestionApi.searchAlbums(q)
      albumSearchResults.value = Array.isArray(res) ? res : []
    } catch (err) {
      console.error('Album search failed:', err)
      albumSearchResults.value = []
    } finally {
      albumSearching.value = false
    }
  }, 300)
}

function debouncedArtistSearch() {
  if (artistSearchTimer) clearTimeout(artistSearchTimer)
  const q = artistSearchQuery.value.trim()
  if (q.length < 2) {
    artistSearchResults.value = []
    return
  }
  artistSearchTimer = setTimeout(async () => {
    artistSearching.value = true
    try {
      const res = await ingestionApi.searchArtists(q)
      artistSearchResults.value = Array.isArray(res) ? res : []
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number }; status?: number })?.response?.status ?? (err as { status?: number })?.status
      if (status !== 401) {
        console.error('Artist search failed:', err)
      }
      artistSearchResults.value = []
    } finally {
      artistSearching.value = false
    }
  }, 300)
}

function detectDefaultLyricsLanguage(...samples: (string | undefined)[]): 'en' | 'fa' {
  return samples.some((s) => (s ? PERSIAN_SCRIPT_RE.test(s) : false)) ? 'fa' : 'en'
}

async function fetchSection(section: 'album' | 'artist' | 'track') {
  if (enriching.value) return
  enriching.value = true
  enrichmentComplete.value = false
  enrichingArtist.value = section === 'artist'
  enrichingAlbum.value = section === 'album'
  enrichingTrack.value = section === 'track'
  try {
    await ingestionApi.enrichDraft(draftId.value, sectionEnrichScope(section))
    if (draftDetail.value) {
      draftDetail.value = { ...draftDetail.value, status: 'enriching' }
    }
    pollEnrichment()
  } catch (err) {
    console.error(`Section enrichment failed (${section}):`, err)
    enriching.value = false
    clearSectionEnriching()
    toast.add({
      detail: 'دریافت اطلاعات از اینترنت با خطا مواجه شد. لطفاً دوباره تلاش کنید.',
      life: 4000,
      severity: 'error',
      summary: 'خطا در دریافت اطلاعات',
    })
  }
}

function findSuggestion(field: string): EnrichedSuggestion | undefined {
  return enrichment.value?.suggestions?.find((s) => s.field === field)
}

function goBack() {
  router.push({
    name: 'admin.ingestion',
    query: reviewQueue.value.length > 1 ? { status: 'review' } : undefined,
  })
}

function handleKeydown(e: KeyboardEvent) {
  if (rejectDialogVisible.value || loading.value) return
  if (e.altKey && reviewQueue.value.length > 1) {
    if (e.key === 'ArrowLeft' && nextQueueDraftId.value) {
      e.preventDefault()
      goToQueueDraft(nextQueueDraftId.value)
      return
    }
    if (e.key === 'ArrowRight' && prevQueueDraftId.value) {
      e.preventDefault()
      goToQueueDraft(prevQueueDraftId.value)
      return
    }
  }
  if (published.value) return
  const tag = (e.target as HTMLElement)?.tagName
  const isInteractive =
    tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A'
  if (e.key === 'Escape') {
    if (!isInteractive && step.value > 0) {
      e.preventDefault()
      step.value--
    }
  } else if (e.key === 'Enter') {
    if (!isInteractive) {
      e.preventDefault()
      if (step.value < 3 && canProceed.value) {
        step.value++
      } else if (step.value === 3 && isValid.value) {
        publish()
      }
    }
  }
}

async function loadDraft() {
  loading.value = true
  error.value = null
  enrichmentComplete.value = false
  try {
    const detail = await ingestionApi.getDraftDetail(draftId.value)
    if (!detail) {
      error.value = 'پیش‌نویس مورد نظر یافت نشد.'
      return
    }
    draftDetail.value = detail
    enrichment.value = detail.enrichedMetadata || null
    if (detail.status === 'enriching' || detail.status === 'refetching') {
      enriching.value = true
      pollEnrichment()
    }
    suppressDirtyWatch = true
    prefillForm(detail)
    await nextTick()
    hasUnsavedChanges.value = false
    suppressDirtyWatch = false
  } catch (err) {
    error.value =
      err instanceof Error ? err.message : 'بارگذاری اطلاعات پیش‌نویس با خطا مواجه شد.'
  } finally {
    loading.value = false
  }
}

function moveFeaturedArtist(fromIndex: number, direction: -1 | 1) {
  const toIndex = fromIndex + direction
  if (toIndex < 1 || toIndex >= finalMetadata.artists.length) return
  const temp = finalMetadata.artists[fromIndex]!
  finalMetadata.artists[fromIndex] = finalMetadata.artists[toIndex]!
  finalMetadata.artists[toIndex] = temp
  hasUnsavedChanges.value = true
}

function onEnrichmentComplete(detail: DraftDetailResponse) {
  draftDetail.value = detail
  enrichmentComplete.value = true
  enrichingArtist.value = false
  enrichingAlbum.value = false
  enrichingTrack.value = false
  enrichment.value = detail.enrichedMetadata || null
  applyEnrichmentToEmptyFields()
  if (!hasUnsavedChanges.value) {
    suppressDirtyWatch = true
    prefillForm(detail)
    void nextTick(() => {
      hasUnsavedChanges.value = false
      suppressDirtyWatch = false
    })
  }
  const parts: string[] = []
  const e = enrichment.value
  if (e?.spotify?.artistImageUrl) parts.push('تصویر هنرمند (Spotify)')
  if (e?.lastfm?.artistImageUrl) parts.push('تصویر هنرمند (Last.fm)')
  if (e?.lastfm?.artistBio) parts.push('زندگی‌نامه هنرمند')
  if (e?.ml?.artistImageUrl) parts.push('تصویر هنرمند (ML)')
  if (e?.ml?.albumCoverUrl) parts.push('کاور آلبوم (ML)')
  if (e?.ml?.lyrics) parts.push('متن ترانه')
  if (e?.spotify?.albumCoverUrl) parts.push('کاور آلبوم (Spotify)')
  if (e?.lastfm?.albumCoverUrl) parts.push('کاور آلبوم (Last.fm)')
  if (e?.musicbrainz?.artistMbid || e?.musicbrainz?.albumMbid) parts.push('شناسه‌های MusicBrainz')
  const summary = parts.length > 0 ? parts.join('، ') : 'اطلاعات جدیدی یافت نشد.'
  toast.add({
    detail: summary,
    life: 4000,
    severity: 'success',
    summary: 'غنی‌سازی کامل شد',
  })
}

/** Parse collaboration patterns and separators from a raw artist string */
function parseFeatArtists(rawArtist: string): string[] {
  if (!rawArtist) return []
  const normalized = rawArtist.replace(
    /\s*[[(]\s*(?:feat\.?|ft\.?|featuring|فیت|با\s+همراهی|همراه\s+با|با\s+حضور)\s+([^\])]+)[\])]/gi,
    ', $1',
  )
  const parts = normalized
    .split(
      /\s+(?:feat\.|ft\.)\s*|\s+(?:feat|ft|featuring|فیت|با\s+همراهی|همراه\s+با|با\s+حضور|and|x|×|و)\s+|\s*[,،&;/+]\s*/i,
    )
    .map((s) => s.trim())
    .filter(Boolean)

  const seen = new Set<string>()
  const result: string[] = []
  for (const part of parts) {
    const key = part.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      result.push(part)
    }
  }
  return result
}

function parseSavedFinalMetadata(raw: unknown): null | Partial<SaveFinalMetadataRequest> {
  if (!raw) return null
  if (typeof raw === 'string') {
    try {
      const parsed: unknown = JSON.parse(raw)
      return typeof parsed === 'object' && parsed !== null
        ? (parsed as Partial<SaveFinalMetadataRequest>)
        : null
    } catch {
      return null
    }
  }
  return typeof raw === 'object' ? (raw as Partial<SaveFinalMetadataRequest>) : null
}

function pollEnrichment() {
  startPolling(draftId.value, {
    onComplete: (detail) => {
      enriching.value = false
      onEnrichmentComplete(detail)
    },
    onTimeout: () => {
      enriching.value = false
      enrichingArtist.value = false
      enrichingAlbum.value = false
      enrichingTrack.value = false
      toast.add({
        detail: 'فرآیند غنی‌سازی بیشتر از حد معمول طول کشید. اطلاعات ممکن است کمی بعد آماده شود.',
        life: 5000,
        severity: 'warn',
        summary: 'پایان مهلت انتظار',
      })
    },
  })
}

function stripVersionSuffix(raw: string): string {
  const versionKeywords =
    /slow(?:ed)?|reverb|sped\s*up|speed\s*up|remix|acoustic|live|instrumental|karaoke|demo|radio\s*edit|extended|version|mix|remaster(?:ed)?|deluxe|آرام|اسلود|ریمیکس|آکوستیک|بی[‌\s]?کلام|زنده|نسخه|ورژن|دمو/i
  let cleaned = raw.trim()
  // Strip trailing (...) or [...] containing version keywords
  cleaned = cleaned.replace(
    /\s*[([]([^)\]]*)[)\]]\s*$/g,
    (match, inner: string) => (versionKeywords.test(inner) ? '' : match),
  )
  // Strip trailing "- ..." or "– ..." containing version keywords
  cleaned = cleaned.replace(
    /\s*[-–—]\s*([^-–—]*)$/g,
    (match, tail: string) => (versionKeywords.test(tail) ? '' : match),
  )
  return cleaned.trim() || raw.trim()
}

function prefillForm(detail: DraftDetailResponse) {
  const tags = detail.extractedMetadata
  const sug = enrichment.value?.suggestions || []
  const mb = enrichment.value?.musicbrainz
  const lfm = enrichment.value?.lastfm
  const lrc = enrichment.value?.lrclib
  const spot = enrichment.value?.spotify
  const ml = enrichment.value?.ml

  const sugMap = buildSuggestionMap(sug)

  // Hydrate previously saved final metadata for accepted/approved drafts so reopening preserves edits.
  const isAccepted = detail.status === 'accepted' || detail.status === 'approved'
  const saved = isAccepted ? parseSavedFinalMetadata(detail.finalMetadata) : null
  if (saved?.artists && saved.artists.length > 0 && saved.album && saved.track) {
    finalMetadata.artists = saved.artists.map((a) => ({
      action: a.action || 'create',
      bio: a.bio || '',
      country: a.country || '',
      existingId: a.existingId || undefined,
      imageUrl: a.imageUrl || '',
      musicbrainzMbid: a.musicbrainzMbid || '',
      name: a.name || '',
    }))
    finalMetadata.album.action = saved.album.action || 'create'
    finalMetadata.album.coverUrl = saved.album.coverUrl || ''
    finalMetadata.album.existingId = saved.album.existingId || undefined
    finalMetadata.album.genre = saved.album.genre || ''
    finalMetadata.album.musicbrainzReleaseId = saved.album.musicbrainzReleaseId || ''
    finalMetadata.album.releaseYear = toPositiveInt(saved.album.releaseYear)
    finalMetadata.album.title = saved.album.title || ''
    finalMetadata.track.coverUrl = saved.track.coverUrl || ''
    finalMetadata.track.durationSeconds = Math.round(
      saved.track.durationSeconds || detail.durationSeconds || tags?.duration || 0,
    )
    finalMetadata.track.explicit = Boolean(saved.track.explicit)
    finalMetadata.track.genre = saved.track.genre || ''
    finalMetadata.track.lyrics = saved.track.lyrics || ''
    finalMetadata.track.spotifyPreviewUrl = saved.track.spotifyPreviewUrl || ''
    finalMetadata.track.title = saved.track.title || ''
    finalMetadata.track.trackNumber = toPositiveInt(saved.track.trackNumber)
    finalMetadata.track.language =
      saved.track.language ||
      detectDefaultLyricsLanguage(
        finalMetadata.track.title,
        finalMetadata.artists.map((a) => a.name).join(' '),
        finalMetadata.track.lyrics,
      )
    return
  }

  // ── Artists (multi-artist with feat./extracted.artists support, always at least 1 primary artist) ──
  const rawArtist = tags?.artist || sugMap.get('artist') || ''
  const parsedArtists = resolveArtists(tags?.artists, rawArtist)

  finalMetadata.artists =
    parsedArtists.length > 0
      ? parsedArtists.map((name) => ({
          action: 'create' as const,
          bio: '',
          country: '',
          imageUrl: '',
          musicbrainzMbid: '',
          name,
        }))
      : [featuredArtistDefaults()]

  if (finalMetadata.artists[0]) {
    finalMetadata.artists[0].bio = lfm?.artistBio || sugMap.get('artist_bio') || ''
    finalMetadata.artists[0].imageUrl =
      artistImageAsset.value ||
      spot?.artistImageUrl ||
      lfm?.artistImageUrl ||
      ml?.artistImageUrl ||
      sugMap.get('artist_image_url') ||
      ''
    if (mb?.artistMbid) finalMetadata.artists[0].musicbrainzMbid = mb.artistMbid
  }

  // ── Album ──
  finalMetadata.album.action = 'create'
  finalMetadata.album.existingId = undefined
  const rawAlbumOrTitle = tags?.album || sugMap.get('album') || tags?.title || sugMap.get('title') || ''
  const baseAlbumTitle = stripVersionSuffix(rawAlbumOrTitle)
  finalMetadata.album.title = tags?.album || sugMap.get('album') || baseAlbumTitle
  finalMetadata.album.releaseYear = toPositiveInt(sugMap.get('year') ?? tags?.year)
  finalMetadata.album.genre = sugMap.get('genre') || tags?.genre || ''
  finalMetadata.album.coverUrl =
    albumCoverAsset.value ||
    spot?.albumCoverUrl ||
    lfm?.albumCoverUrl ||
    ml?.albumCoverUrl ||
    sugMap.get('album_cover_url') ||
    sugMap.get('album_cover_url_lastfm') ||
    embeddedCover.value ||
    ''
  if (mb?.albumMbid) finalMetadata.album.musicbrainzReleaseId = mb.albumMbid

  // Automatically check for an existing matching album (including version variants like "Song" vs "Song (Slowed)")
  if (baseAlbumTitle.length >= 2) {
    albumSearchQuery.value = baseAlbumTitle
    const expectedKey = baseAlbumTitle.toLowerCase()
    void ingestionApi
      .searchAlbums(baseAlbumTitle)
      .then((res) => {
        const list = Array.isArray(res) ? res : []
        albumSearchResults.value = list
        const exact = list.find(
          (a) => stripVersionSuffix(a.title).toLowerCase() === expectedKey,
        )
        if (exact && finalMetadata.album.action === 'create' && !finalMetadata.album.existingId) {
          suppressDirtyWatch = true
          finalMetadata.album.action = 'link'
          finalMetadata.album.existingId = exact.id
          finalMetadata.album.title = exact.title
          if (exact.coverUrl && !finalMetadata.album.coverUrl) {
            finalMetadata.album.coverUrl = exact.coverUrl
          }
          void nextTick(() => {
            suppressDirtyWatch = false
          })
        }
      })
      .catch(() => {
        // Silent best-effort auto-match; manual search remains available
      })
  }

  // ── Track ──
  finalMetadata.track.title = tags?.title || sugMap.get('title') || ''
  finalMetadata.track.trackNumber = toPositiveInt(tags?.trackNumber)
  finalMetadata.track.durationSeconds = Math.round(detail.durationSeconds || tags?.duration || 0)
  finalMetadata.track.genre = sugMap.get('genre') || tags?.genre || ''
  finalMetadata.track.lyrics =
    lrc?.syncedLyrics || ml?.lyrics || lrc?.plainLyrics || sugMap.get('lyrics') || tags?.lyrics || ''
  finalMetadata.track.language = detectDefaultLyricsLanguage(
    finalMetadata.track.title,
    finalMetadata.artists.map((a) => a.name).join(' '),
    finalMetadata.track.lyrics,
  )
  finalMetadata.track.explicit = false
  finalMetadata.track.spotifyPreviewUrl = spot?.previewUrl || ''
  finalMetadata.track.coverUrl =
    embeddedCover.value || spot?.albumCoverUrl || lfm?.albumCoverUrl || ml?.albumCoverUrl || ''
}

async function publish() {
  publishingError.value = null

  const missingArtistLink = finalMetadata.artists.some((a) => a.action === 'link' && !a.existingId)
  if (missingArtistLink) {
    publishingError.value =
      'برای هنرمندانی که روی گزینه «استفاده از موجود» هستند، لطفاً یک هنرمند از فهرست جستجو انتخاب کنید.'
    return
  }

  if (finalMetadata.album.action === 'link' && !finalMetadata.album.existingId) {
    publishingError.value =
      'گزینه «استفاده از آلبوم موجود» فعال است؛ لطفاً یک آلبوم از فهرست جستجو انتخاب کنید.'
    return
  }

  const payload: SaveFinalMetadataRequest = {
    album: {
      ...finalMetadata.album,
      existingId:
        finalMetadata.album.action === 'link' && finalMetadata.album.existingId
          ? finalMetadata.album.existingId
          : undefined,
      releaseYear: toPositiveInt(finalMetadata.album.releaseYear),
    },
    artists: finalMetadata.artists.map((a) => ({
      ...a,
      existingId: a.action === 'link' && a.existingId ? a.existingId : undefined,
    })),
    track: {
      ...finalMetadata.track,
      durationSeconds: Math.max(0, Math.round(finalMetadata.track.durationSeconds || 0)),
      language:
        finalMetadata.track.language && finalMetadata.track.language !== 'auto'
          ? finalMetadata.track.language
          : undefined,
      trackNumber: toPositiveInt(finalMetadata.track.trackNumber),
    },
  }

  const status = draftDetail.value?.status
  const alreadyAccepted = status === 'accepted' || status === 'approved'

  publishing.value = true
  try {
    if (!alreadyAccepted || hasUnsavedChanges.value) {
      await ingestionApi.saveFinalMetadata(draftId.value, payload)
      if (draftDetail.value) {
        draftDetail.value = { ...draftDetail.value, status: 'accepted' }
      }
      hasUnsavedChanges.value = false
    }
    const result = await ingestionApi.finalizeDraft(draftId.value)
    publishResult.value = result
    hasUnsavedChanges.value = false
    published.value = true
    toast.add({
      detail: 'پیش‌نویس با موفقیت در کاتالوگ منتشر شد.',
      life: 5000,
      severity: 'success',
      summary: 'منتشر شد',
    })
  } catch (err) {
    const msg =
      typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : ''
    publishingError.value = msg || 'انتشار پیش‌نویس با خطا مواجه شد.'
  } finally {
    publishing.value = false
  }
}

async function rejectDraft(reason: string) {
  rejecting.value = true
  try {
    await ingestionApi.rejectDraft(draftId.value, reason)
    hasUnsavedChanges.value = false
    rejectDialogVisible.value = false
    toast.add({
      detail: nextQueueDraftId.value
        ? 'پیش‌نویس رد شد؛ در حال رفتن به قطعه بعدی صف…'
        : 'پیش‌نویس رد شد.',
      life: 3500,
      severity: 'info',
      summary: 'رد پیش‌نویس',
    })
    if (nextQueueDraftId.value) {
      const nextId = nextQueueDraftId.value
      setTimeout(() => goToQueueDraft(nextId), 700)
    } else {
      setTimeout(() => router.push({ name: 'admin.ingestion' }), 900)
    }
  } catch (err) {
    const msg =
      typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : ''
    toast.add({
      detail: msg || 'رد پیش‌نویس با خطا مواجه شد.',
      life: 5000,
      severity: 'error',
      summary: 'خطا',
    })
  } finally {
    rejecting.value = false
  }
}

function removeFeaturedArtist(index: number) {
  if (index === 0) return
  finalMetadata.artists.splice(index, 1)
  hasUnsavedChanges.value = true
}

function resolveArtists(extractedArtists: string[] | undefined, rawArtist: string): string[] {
  if (Array.isArray(extractedArtists) && extractedArtists.length > 0) {
    const seen = new Set<string>()
    const result: string[] = []
    for (const entry of extractedArtists) {
      const trimmed = entry.trim()
      if (!trimmed) continue
      const key = trimmed.toLowerCase()
      if (!seen.has(key)) {
        seen.add(key)
        result.push(trimmed)
      }
    }
    if (result.length > 0) return result
  }
  return parseFeatArtists(rawArtist)
}

function sectionEnrichScope(section: 'album' | 'artist' | 'track'): string[] {
  if (section === 'artist') return ['artist']
  if (section === 'album') return ['cover']
  return ['lyrics', 'cover']
}

function seekAudio(seconds: number) {
  audioCurrentTime.value = seconds
}

function selectExistingAlbum(a: AlbumSearchResult) {
  selectedAlbumId.value = a.id
  finalMetadata.album.existingId = a.id
  finalMetadata.album.title = a.title
  finalMetadata.album.coverUrl = a.coverUrl || ''
  if (a.releaseYear) finalMetadata.album.releaseYear = a.releaseYear
  hasUnsavedChanges.value = true
}

function selectExistingArtist(a: ArtistSearchResult, index: number = 0) {
  selectedArtistId.value = a.id
  const artist = finalMetadata.artists[index]
  if (!artist) return
  artist.existingId = a.id
  artist.name = a.name
  artist.country = a.country || ''
  artist.imageUrl = a.imageUrl || ''
  artist.bio = a.bio || ''
  hasUnsavedChanges.value = true
}

function sourceLabel(source: string): string {
  const map: Record<string, string> = {
    file: 'فایل',
    lastfm: 'Last.fm',
    lrclib: 'LRCLIB',
    ml: 'ML',
    musicbrainz: 'MB',
    spotify: 'Spotify',
  }
  return map[source] || source
}

function sourceSeverity(source: string) {
  const map: Record<string, string> = {
    file: 'info',
    lastfm: 'help',
    musicbrainz: 'warn',
    spotify: 'success',
  }
  return map[source] || undefined
}

function stepIconClass(i: number): string {
  if (i === step.value) return 'bg-accent text-accent-text'
  if (i < step.value) return 'bg-success text-inverse'
  return 'bg-surface-active text-tertiary'
}

function stepperClass(i: number): string {
  if (i === step.value) return 'bg-accent-subtle text-accent ring-1 ring-accent/30'
  if (i < step.value) return 'bg-success-subtle text-success'
  return 'text-tertiary hover:text-primary hover:bg-surface-hover'
}

function toPositiveInt(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return undefined
  return Math.trunc(num)
}

async function triggerEnrich() {
  enriching.value = true
  enrichmentComplete.value = false
  try {
    await ingestionApi.enrichDraft(draftId.value)
    pollEnrichment()
  } catch (err) {
    console.error('Enrichment failed:', err)
    enriching.value = false
    toast.add({
      detail: 'امکان شروع غنی‌سازی متادیتا وجود نداشت.',
      life: 4000,
      severity: 'error',
      summary: 'خطا در شروع غنی‌سازی',
    })
  }
}

function truncateBio(bio: string): string {
  if (!bio) return ''
  return bio.length > 300 ? bio.slice(0, 300) + '…' : bio
}

async function uploadAlbumCover(e: Event) {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return
  try {
    const res = await ingestionApi.uploadDraftImage(draftId.value, 'album', file)
    if (res?.url) {
      finalMetadata.album.coverUrl = res.url
      hasUnsavedChanges.value = true
      toast.add({
        detail: 'کاور آلبوم با موفقیت بارگذاری شد.',
        life: 3000,
        severity: 'success',
        summary: 'کاور بارگذاری شد',
      })
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    toast.add({
      detail: msg || 'بارگذاری تصویر با خطا مواجه شد.',
      life: 5000,
      severity: 'error',
      summary: 'خطا در بارگذاری',
    })
  }
  target.value = ''
}

async function uploadArtistImage(e: Event, index: number = 0) {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return
  try {
    const res = await ingestionApi.uploadDraftImage(draftId.value, 'artist', file)
    if (res?.url) {
      const artist = finalMetadata.artists[index]
      if (artist) {
        artist.imageUrl = res.url
      }
      hasUnsavedChanges.value = true
      toast.add({
        detail: 'تصویر هنرمند با موفقیت بارگذاری شد.',
        life: 3000,
        severity: 'success',
        summary: 'تصویر بارگذاری شد',
      })
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    toast.add({
      detail: msg || 'بارگذاری تصویر با خطا مواجه شد.',
      life: 5000,
      severity: 'error',
      summary: 'خطا در بارگذاری',
    })
  }
  target.value = ''
}

provideIngestionReviewContext({
  addFeaturedArtist,
  albumCoverAsset,
  albumSearching,
  albumSearchQuery,
  albumSearchResults,
  artistImageAsset,
  artistSearching,
  artistSearchQuery,
  artistSearchResults,
  audioCurrentTime,
  audioDuration,
  audioPlaying,
  canProceed,
  confidenceLabel,
  confidenceSeverity,
  confirmReject,
  debouncedAlbumSearch,
  debouncedArtistSearch,
  draftDetail,
  get draftId() {
    return draftId.value
  },
  embeddedCover,
  enriching,
  enrichingAlbum,
  enrichingArtist,
  enrichingTrack,
  enrichment,
  enrichmentComplete,
  error,
  extractedAlbum,
  extractedArtist,
  extractedTitle,
  fetchSection,
  finalMetadata: finalMetadata as SaveFinalMetadataRequest,
  findSuggestion,
  goBack,
  hasUnsavedChanges,
  isValid,
  loading,
  lyricsExpanded,
  lyricsType,
  moveFeaturedArtist,
  publish,
  published,
  publishing,
  publishingError,
  publishResult,
  rejecting,
  removeFeaturedArtist,
  seekAudio,
  selectedAlbumId,
  selectedArtistId,
  selectExistingAlbum,
  selectExistingArtist,
  showSyncedLyrics,
  sourceLabel,
  sourceSeverity,
  step,
  stepIconClass,
  stepperClass,
  suggestedAlbumCover,
  suggestedLastfmAlbumCover,
  trackAudioUrl,
  triggerEnrich,
  truncateBio,
  uploadAlbumCover,
  uploadArtistImage,
})

watch(
  () => ({
    album: { ...finalMetadata.album },
    artists: finalMetadata.artists.map((a) => ({ ...a })),
    track: { ...finalMetadata.track },
  }),
  () => {
    if (!suppressDirtyWatch) {
      hasUnsavedChanges.value = true
    }
  },
  { deep: true },
)

watch(draftId, (nextId, prevId) => {
  if (!nextId || nextId === prevId) return
  step.value = 0
  published.value = false
  publishResult.value = null
  publishingError.value = null
  enriching.value = false
  enrichmentComplete.value = false
  draftDetail.value = null
  enrichment.value = null
  hasUnsavedChanges.value = false
  void loadDraft()
})

onMounted(() => {
  loadDraft()
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  if (artistSearchTimer) clearTimeout(artistSearchTimer)
  if (albumSearchTimer) clearTimeout(albumSearchTimer)
  window.removeEventListener('keydown', handleKeydown)
})

onBeforeRouteLeave((_to, _from, next) => {
  if (hasUnsavedChanges.value) {
    const answer = window.confirm('تغییرات ذخیره‌نشده دارید. آیا از خروج از این صفحه مطمئن هستید؟')
    if (!answer) {
      next(false)
      return
    }
  }
  next()
})
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .fade-enter-active,
  .fade-leave-active {
    transition: none;
  }
}
</style>
