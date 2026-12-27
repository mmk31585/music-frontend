<script setup lang="ts">
import { Image, Loader2, Tag, User, UserPlus } from 'lucide-vue-next'
import AutoComplete from 'primevue/autocomplete'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import { useToast } from 'primevue/usetoast'
import { computed, onUnmounted, reactive, ref, watch } from 'vue'

import { client } from '@/composables/useRequest'
import { useArtistsApi } from '@/services/api/catalog/artists'
import { type TrackStatus, useTracksApi } from '@/services/api/catalog/tracks'
import { useLyricsApi } from '@/services/api/lyrics'
import { LyricsApiRoutes } from '@/services/api/lyrics/enums'
import { useUserAuthStore } from '@/stores/user-auth'
import { formatTimePersian } from '@/utils/persian'

let _parseBlob: null | typeof import('music-metadata-browser').parseBlob = null

export type TrackFormPayload = {
  album_artist_id: CatalogId | null
  album_id: CatalogId | null
  artist_ids: CatalogId[]

  audio_url: null | string
  composer: null | string
  cover_url: null | string
  credits: CreditPayload[]

  disc_number: null | number
  duration_seconds: null | number
  explicit: boolean
  featured_artist_ids: CatalogId[]

  genre_ids: CatalogId[]
  isrc: null | string
  label: null | string
  language: null | string

  lyrics: null | string
  lyrics_language: null | string
  lyrics_type: 'plain' | 'synced'
  release_date: null | string
  status?: TrackStatus
  title: string

  track_number: null | number
  year: null | number
}

interface ArtistRaw {
  artist_id?: CatalogId | null
  artist_name?: null | string
  avatar_url?: null | string
  cover_url?: null | string
  id?: CatalogId | null
  image_url?: null | string
  name?: null | string
  slug?: null | string
}

type AutoCompleteModel = CatalogOption | null | string

type CatalogId = number | string

type CatalogOption = {
  avatar_url?: null | string
  cover_url?: null | string
  id: CatalogId
  image_url?: null | string
  name: string
  slug?: string
}

type CreditFormRow = {
  artist: CatalogOption | null
  role: CreditRole
}

type CreditPayload = {
  artist_id: CatalogId
  position?: number
  role: CreditRole
}

type CreditRole =
  | 'arranger'
  | 'composer'
  | 'featured'
  | 'lyricist'
  | 'primary'
  | 'producer'
  | 'publisher'
  | 'remixer'
  | 'writer'
  | string

type ExistingTrack = Partial<{
  album_artist_id: CatalogId | null
  album_id: CatalogId | null
  artist_id: CatalogId | null
  artist_ids: CatalogId[]

  artists: Array<{
    artist_id: CatalogId | null
    is_primary?: boolean
    position?: number
    role?: string
  }>
  audio_media_id: null | string
  audio_url: null | string
  composer: null | string
  cover_url: null | string
  credits: Array<{
    artist_id: CatalogId
    position?: number
    role: string
  }>

  disc_number: null | number
  duration_seconds: null | number
  explicit: boolean
  featured_artist_ids: CatalogId[]

  genre_ids: CatalogId[]
  genres: Array<{ id: CatalogId }>
  id: CatalogId
  isrc: null | string
  label: null | string
  language: null | string
  lyrics: null | string

  lyrics_language: null | string
  lyrics_type: 'plain' | 'synced'
  release_date: null | string
  status: TrackStatus
  title: string

  track_number: null | number

  year: null | number
}>

interface iTunesResponse {
  results: iTunesResult[]
}

interface iTunesResult {
  artworkUrl100?: null | string
}

interface LrclibResult {
  albumName?: null | string
  artistName?: null | string
  plainLyrics?: null | string
  syncedLyrics?: null | string
}

type TrackMetadataResult = {
  album?: string
  albumArtist?: string
  artists?: string[]
  composer?: string
  coverFile?: File
  coverPreviewUrl?: string
  discNumber?: number
  durationSeconds?: number
  genres?: string[]
  lyrics?: string
  title?: string
  trackNumber?: number
  year?: number
}

const LYRICS_TIMEOUT_MS = 8000

async function getParseBlob() {
  if (!_parseBlob) {
    const mod = await import('music-metadata-browser')
    _parseBlob = mod.parseBlob
  }
  return _parseBlob!
}

const props = defineProps<{
  albumsOptions: CatalogOption[]
  artistsOptions: CatalogOption[]
  genresOptions: CatalogOption[]
  loading?: boolean

  mode?: 'create' | 'edit'
  track?: ExistingTrack | null
  visible: boolean
}>()

const emit = defineEmits<{
  cancel: []
  'create-album': [title: string]
  'create-artist': [name: string]
  submit: [payload: TrackFormPayload]
  'update:visible': [value: boolean]
}>()

const internalVisible = computed({
  get: () => props.visible,
  set: (value) => emit('update:visible', value),
})

const isEditMode = computed(() => props.mode === 'edit')

function stripLRCTimestamps(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) =>
      line
        // Drop LRC metadata headers like [ar:...], [ti:...], [al:...], [by:...], [offset:...]
        .replace(/^\s*\[(ar|ti|al|by|offset|length|re|ve):[^\]]*\]\s*$/i, '')
        // Strip line timestamps [mm:ss.xx] / [mm:ss] and word-level <mm:ss.xx>
        .replace(/\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]/g, '')
        .replace(/<\d{1,2}:\d{2}(?:[.:]\d{1,3})?>/g, '')
        .trimEnd(),
    )
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

const form = reactive({
  audio_url: null as null | string,
  /** Selected audio file (uploaded on submit, not sent in JSON payload) */
  audioFile: null as File | null,
  composer: '' as null | string,
  cover_url: null as null | string,

  /** Selected cover file (uploaded on submit, not sent in JSON payload) */
  coverFile: null as File | null,
  disc_number: null as null | number,
  duration_seconds: null as null | number,
  explicit: false,

  isrc: '' as null | string,
  label: '' as null | string,
  language: '' as null | string,

  lyrics: '' as null | string,
  lyrics_language: 'fa' as null | string,
  lyrics_type: 'plain' as 'plain' | 'synced',
  release_date: '' as null | string,
  status: 'draft' as TrackStatus,
  title: '',

  track_number: null as null | number,

  /** Blob URL for uploaded audio preview (create mode) */
  uploadedAudioPreviewUrl: null as null | string,

  year: null as null | number,
})

watch(
  () => form.lyrics_type,
  (nextType, prevType) => {
    if (nextType === 'plain' && prevType === 'synced' && form.lyrics) {
      const stripped = stripLRCTimestamps(form.lyrics)
      if (stripped !== form.lyrics.trim()) {
        form.lyrics = stripped
      }
    }
  },
)

const primaryArtistModels = ref<CatalogOption[]>([])
const featuredArtistModels = ref<CatalogOption[]>([])
const albumModel = ref<AutoCompleteModel>(null)
const albumArtistModel = ref<AutoCompleteModel>(null)
const genreModels = ref<CatalogOption[]>([])

const creditRows = ref<CreditFormRow[]>([])

const filteredArtists = ref<CatalogOption[]>([])
const filteredAlbums = ref<CatalogOption[]>([])
const filteredGenres = ref<CatalogOption[]>([])

const audioInputRef = ref<HTMLInputElement | null>(null)
const coverInputRef = ref<HTMLInputElement | null>(null)

const audioFileName = ref('')
const coverPreviewUrl = ref<null | string>(null)
const coverFailed = ref(false)
const metadataLoading = ref(false)
const metadataError = ref('')
const uploadingFiles = ref(false)
const fetchingCover = ref(false)
const formSubmitted = ref(false)
const aiGenerating = ref(false)
let aiPollTimer: null | ReturnType<typeof setInterval> = null
const aiSyncing = ref(false)
const aiReviewing = ref(false)

const toast = useToast()
const lyricsApi = useLyricsApi()
const artistsApi = useArtistsApi()
const tracksApi = useTracksApi()
const authStore = useUserAuthStore()

const detectedArtistNames = ref<string[]>([])
const detectedAlbumName = ref('')
const detectedGenreNames = ref<string[]>([])
const detectedAlbumArtistName = ref('')

// ── API-backed artist search ──
const artistSearchLoading = ref(false)
let artistSearchTimer: null | ReturnType<typeof setTimeout> = null
let lastArtistSearchTerm = ''

// Track IDs whose artist data we've already fetched (hydration dedup)
const hydratedArtistIds = ref<Set<string>>(new Set())

// ── Audio preview (edit mode) ──
const audioPreviewUrl = ref<null | string>(null)
const audioPreviewPlaying = ref(false)
const audioPreviewRef = ref<HTMLAudioElement | null>(null)
const audioPreviewDuration = ref(0)
const audioPreviewCurrent = ref(0)

const creditRoleOptions = [
  { label: 'تهیه‌کننده', value: 'producer' },
  { label: 'آهنگ‌ساز', value: 'composer' },
  { label: 'ترانه‌سرا', value: 'lyricist' },
  { label: 'نویسنده', value: 'writer' },
  { label: 'تنظیم‌کننده', value: 'arranger' },
  { label: 'ریمیکس‌کننده', value: 'remixer' },
  { label: 'ناشر', value: 'publisher' },
]

const lyricsLanguageOptions = [
  { label: 'فارسی (fa)', value: 'fa' },
  { label: 'انگلیسی (en)', value: 'en' },
  { label: 'عربی (ar)', value: 'ar' },
  { label: 'ترکی (tr)', value: 'tr' },
]

const lyricsTypeOptions = [
  { label: 'متن ساده', value: 'plain' },
  { label: 'همگام‌شده (LRC)', value: 'synced' },
]

const statusOptions: Array<{ label: string; value: TrackStatus }> = [
  { label: 'پیش‌نویس', value: 'draft' },
  { label: 'نیاز به بررسی', value: 'needs_review' },
  { label: 'تأیید شده', value: 'approved' },
  { label: 'منتشر شده', value: 'published' },
]

const effectiveLyricsLanguageOptions = computed(() => {
  const current = form.lyrics_language?.trim()
  if (!current || lyricsLanguageOptions.some((o) => o.value === current)) {
    return lyricsLanguageOptions
  }
  return [...lyricsLanguageOptions, { label: current, value: current }]
})

const selectedAlbum = computed(() => optionFromModel(albumModel.value))
const selectedAlbumArtist = computed(() => optionFromModel(albumArtistModel.value))

const canSubmit = computed(() => {
  return form.title.trim().length > 0 && primaryArtistModels.value.length > 0
})

const isBusy = computed(() => Boolean(props.loading || uploadingFiles.value))

const unresolvedAlbumName = computed(() => {
  const typed = getModelText(albumModel.value) || detectedAlbumName.value
  if (!typed) return ''
  if (selectedAlbum.value) return ''
  if (findOptionByName(props.albumsOptions, typed)) return ''
  return typed
})

const unresolvedAlbumArtistName = computed(() => {
  const typed = getModelText(albumArtistModel.value) || detectedAlbumArtistName.value
  if (!typed) return ''
  if (selectedAlbumArtist.value) return ''
  if (findOptionByName(props.artistsOptions, typed)) return ''
  return typed
})

const unresolvedPrimaryArtistNames = computed(() => {
  const selectedNames = new Set(
    [...primaryArtistModels.value, ...featuredArtistModels.value].map((artist) =>
      normalizeForSearch(artist.name),
    ),
  )
  return detectedArtistNames.value.filter(
    (name) =>
      !findOptionByName(props.artistsOptions, name) &&
      !selectedNames.has(normalizeForSearch(name)),
  )
})

watch(coverPreviewUrl, () => {
  coverFailed.value = false
})

watch(
  () => props.visible,
  (visible) => {
    if (!visible) {
      stopAiPolling()
      if (artistSearchTimer) clearTimeout(artistSearchTimer)
      return
    }

    resetForm()

    if (props.track) {
      hydrateFromTrack(props.track)
    }
  },
  { immediate: true },
)

watch(selectedAlbum, (album) => {
  if (album && !coverPreviewUrl.value && !form.coverFile) {
    const albumCover = album.cover_url || album.image_url || null
    if (albumCover) {
      form.cover_url = albumCover
      coverPreviewUrl.value = albumCover
    }
  }
})

watch(
  () => props.artistsOptions,
  () => {
    filteredArtists.value = props.artistsOptions.slice(0, 20)
  },
  { immediate: true },
)

watch(
  () => props.albumsOptions,
  () => {
    filteredAlbums.value = props.albumsOptions.slice(0, 20)
  },
  { immediate: true },
)

watch(
  () => props.genresOptions,
  () => {
    filteredGenres.value = props.genresOptions.slice(0, 20)
  },
  { immediate: true },
)

onUnmounted(() => {
  stopAiPolling()
  if (artistSearchTimer) clearTimeout(artistSearchTimer)
  revokeBlobUrls()
})

function addCreditRow() {
  creditRows.value.push({
    artist: null,
    role: 'producer',
  })
}

async function autoFillFromAudioFile(file: File) {
  metadataLoading.value = true
  metadataError.value = ''

  try {
    const metadata = await readAudioMetadata(file)

    if (metadata.title && !form.title) {
      form.title = metadata.title
    }
    if (metadata.durationSeconds && form.duration_seconds == null) {
      form.duration_seconds = metadata.durationSeconds
    }
    if (metadata.trackNumber && form.track_number == null) {
      form.track_number = metadata.trackNumber
    }
    if (metadata.discNumber && form.disc_number == null) {
      form.disc_number = metadata.discNumber
    }
    if (metadata.year && form.year == null) {
      form.year = metadata.year
    }
    if (metadata.composer && !form.composer) {
      form.composer = metadata.composer
    }
    if (metadata.lyrics && !form.lyrics) {
      form.lyrics = metadata.lyrics
    }
    if (metadata.albumArtist) {
      detectedAlbumArtistName.value = metadata.albumArtist
      albumArtistModel.value =
        findOptionByName(props.artistsOptions, metadata.albumArtist) ?? metadata.albumArtist
    }
    if (metadata.artists?.length) {
      detectedArtistNames.value = metadata.artists
      const [primaryName, ...featuredNames] = metadata.artists
      const matchedPrimary = findOptionByName(props.artistsOptions, primaryName)
      primaryArtistModels.value = matchedPrimary ? [matchedPrimary] : []
      featuredArtistModels.value = toOptionsByNames(props.artistsOptions, featuredNames)
    }
    if (metadata.album) {
      detectedAlbumName.value = metadata.album
      albumModel.value = findOptionByName(props.albumsOptions, metadata.album) ?? metadata.album
    }
    if (metadata.genres?.length) {
      detectedGenreNames.value = metadata.genres
      genreModels.value = toOptionsByNames(props.genresOptions, metadata.genres)
    }
    if (metadata.coverFile && metadata.coverPreviewUrl) {
      form.coverFile = metadata.coverFile
      if (coverPreviewUrl.value?.startsWith('blob:')) {
        URL.revokeObjectURL(coverPreviewUrl.value)
      }
      coverPreviewUrl.value = metadata.coverPreviewUrl
      coverFailed.value = false
    }
  } catch {
    metadataError.value = 'خواندن متادیتای این فایل صوتی ممکن نشد.'
  } finally {
    metadataLoading.value = false
  }
}

function buildCreditsPayload() {
  const primaryCredits: CreditPayload[] = primaryArtistModels.value.map((artist, index) => ({
    artist_id: artist.id,
    position: index,
    role: 'primary',
  }))

  const featuredCredits: CreditPayload[] = featuredArtistModels.value.map((artist, index) => ({
    artist_id: artist.id,
    position: index,
    role: 'featured',
  }))

  const extraCredits: CreditPayload[] = creditRows.value
    .filter((row) => row.artist && String(row.role).trim())
    .map((row, index) => ({
      artist_id: row.artist!.id,
      position: index,
      role: String(row.role).trim(),
    }))

  return uniqCredits([...primaryCredits, ...featuredCredits, ...extraCredits])
}

function closeDialog() {
  if (audioPreviewPlaying.value) {
    audioPreviewPlaying.value = false
  }
  audioPreviewUrl.value = null
  if (form.uploadedAudioPreviewUrl?.startsWith('blob:')) {
    URL.revokeObjectURL(form.uploadedAudioPreviewUrl)
  }
  form.uploadedAudioPreviewUrl = null
  stopAiPolling()
  emit('cancel')
  internalVisible.value = false
}

async function fetchCoverFromiTunes(): Promise<boolean> {
  const trackName = form.title?.trim()
  const artistName = primaryArtistModels.value[0]?.name || detectedArtistNames.value[0] || ''
  const albumName = getModelText(albumModel.value) || detectedAlbumName.value || ''
  if (!trackName && !artistName) return false

  try {
    const terms = [artistName, albumName || trackName].filter(Boolean).join(' ')
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(terms)}&entity=song&limit=5`
    const resp = await fetch(url, { headers: { Accept: 'application/json' } })
    if (!resp.ok) return false

    const data: iTunesResponse = await resp.json()
    const result = data.results?.[0]
    if (!result?.artworkUrl100) return false

    const coverUrl = result.artworkUrl100.replace('/100x100bb.', '/600x600bb.')
    form.coverFile = null
    form.cover_url = coverUrl
    if (coverPreviewUrl.value?.startsWith('blob:')) {
      URL.revokeObjectURL(coverPreviewUrl.value)
    }
    coverPreviewUrl.value = coverUrl
    coverFailed.value = false
    return true
  } catch {
    return false
  }
}

async function fetchLRCLyrics() {
  const trackName = form.title?.trim()
  const artistName = primaryArtistModels.value[0]?.name || detectedArtistNames.value[0] || ''
  if (!trackName) {
    toast.add({ life: 2500, severity: 'warn', summary: 'ابتدا عنوان آهنگ را وارد کنید.' })
    return
  }

  metadataLoading.value = true

  // Prefer backend pipeline when editing an existing track
  if (props.track?.id) {
    try {
      await fetchLyricsViaPipeline(trackName)
    } finally {
      metadataLoading.value = false
    }
    return
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), LYRICS_TIMEOUT_MS)

  try {
    const params = new URLSearchParams({ track_name: trackName })
    if (artistName) params.set('artist_name', artistName)
    if (form.duration_seconds) params.set('duration', String(Math.round(form.duration_seconds)))

    let data: LrclibResult | null = null
    try {
      const resp = await fetch(`https://lrclib.net/api/get?${params}`, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      })
      if (resp.ok) {
        data = (await resp.json()) as LrclibResult
      }
    } catch {
      data = null
    }

    if (!data || (!data.syncedLyrics && !data.plainLyrics)) {
      const q = artistName ? `${artistName} ${trackName}` : trackName
      const searchController = new AbortController()
      const searchTimeout = setTimeout(() => searchController.abort(), LYRICS_TIMEOUT_MS)
      try {
        const resp = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`, {
          headers: { Accept: 'application/json' },
          signal: searchController.signal,
        })
        if (resp.ok) {
          const results: LrclibResult[] = await resp.json()
          data =
            results.find((r) => r.syncedLyrics) || results.find((r) => r.plainLyrics) || null
        } else {
          data = null
        }
      } catch {
        data = null
      } finally {
        clearTimeout(searchTimeout)
      }
    }

    if (data && (data.syncedLyrics || data.plainLyrics)) {
      if (data.syncedLyrics) {
        await fillLyricsFromResult(data.syncedLyrics, 'synced', trackName)
      } else if (data.plainLyrics) {
        await fillLyricsFromResult(data.plainLyrics, 'plain', trackName)
      }

      if (data.albumName) {
        const matchedAlbum = findOptionByName(props.albumsOptions, data.albumName)
        if (matchedAlbum) {
          albumModel.value = matchedAlbum
          if (!coverPreviewUrl.value && !form.coverFile) {
            const albumCover = matchedAlbum.cover_url || matchedAlbum.image_url || null
            if (albumCover) {
              form.cover_url = albumCover
              coverPreviewUrl.value = albumCover
            }
          }
        } else {
          detectedAlbumName.value = data.albumName
        }
      }

      if (data.artistName && !primaryArtistModels.value.length) {
        const matchedArtist = findOptionByName(props.artistsOptions, data.artistName)
        if (matchedArtist) {
          primaryArtistModels.value = [matchedArtist]
        } else if (!detectedArtistNames.value.length) {
          detectedArtistNames.value = [data.artistName]
        }
      }
      return
    }

    if (form.lyrics?.trim() && form.lyrics_type === 'plain') {
      const lrc = plainToApproximateLRC(
        form.lyrics,
        form.duration_seconds ? Math.round(form.duration_seconds) : 240,
      )
      if (lrc) {
        form.lyrics = lrc
        form.lyrics_type = 'synced'
        toast.add({
          life: 3000,
          severity: 'success',
          summary: `نسخه همگام‌شده (LRC) از روی متن برای «${trackName}» ساخته شد.`,
        })
        return
      }
    }

    await fetchLyricsViaPipeline(trackName)
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      await fetchLyricsViaPipeline(trackName)
    } else {
      toast.add({
        detail: err instanceof Error ? err.message : String(err),
        life: 3000,
        severity: 'error',
        summary: 'دریافت متن آهنگ ناموفق بود',
      })
    }
  } finally {
    clearTimeout(timeout)
    metadataLoading.value = false
  }
}

async function fetchLyricsViaPipeline(trackName: string) {
  const trackId = props.track?.id
  if (!trackId) {
    toast.add({
      life: 5000,
      severity: 'warn',
      summary: 'ابتدا آهنگ را ذخیره کنید و سپس برای تولید متن با هوش مصنوعی دوباره تلاش کنید.',
    })
    return
  }

  const language = form.lyrics_language?.trim() || 'fa'

  try {
    const response = await client.post<{
      data?: { content?: null | string; language?: null | string; type?: null | string }
      job_id?: string
      message?: string
      source: 'ai' | 'lrclib' | 'none' | 'openrouter'
      success: boolean
      track_id?: string
    }>(LyricsApiRoutes.ADMIN_FETCH_OR_GENERATE.replace(':trackId', String(trackId)), { language })
    const result = response.data

    if (result?.source === 'lrclib' || result?.source === 'openrouter') {
      const content = result?.data?.content
      if (content) {
        form.lyrics_language = result.data?.language?.trim() || language
        await fillLyricsFromResult(
          content,
          result.data?.type === 'lrc' || result.data?.type === 'synced' ? 'synced' : 'plain',
          trackName,
        )
        return
      }
      const fetched = await lyricsApi.getTrackLyrics(trackId, language, { silent: true })
      if (fetched?.content) {
        form.lyrics_language = fetched.language?.trim() || language
        await fillLyricsFromResult(
          fetched.content,
          fetched.type === 'lrc' || fetched.type === 'synced' ? 'synced' : 'plain',
          trackName,
        )
        return
      }
    }

    if (result?.source === 'ai' && result?.job_id) {
      aiGenerating.value = true
      toast.add({
        detail: 'این فرایند ممکن است ۳۰ تا ۶۰ ثانیه زمان ببرد. پس از اتمام، فرم به‌طور خودکار پر می‌شود.',
        life: 8000,
        severity: 'info',
        summary: 'تولید متن با هوش مصنوعی آغاز شد',
      })

      const aiTrackId = result.track_id || String(trackId)
      let attempts = 0
      const maxAttempts = 30

      stopAiPolling()
      aiPollTimer = setInterval(async () => {
        attempts++
        try {
          const statusResult = await lyricsApi.aiStatus(aiTrackId)

          if (statusResult?.status === 'completed') {
            stopAiPolling()
            aiGenerating.value = false
            let lyricsResult = await lyricsApi.getTrackLyrics(trackId, language, {
              silent: true,
            })
            if (!lyricsResult?.content) {
              lyricsResult = await lyricsApi.getTrackLyrics(trackId, undefined, {
                silent: true,
              })
            }
            if (lyricsResult?.content) {
              form.lyrics_language = lyricsResult.language?.trim() || language
              await fillLyricsFromResult(
                lyricsResult.content,
                lyricsResult.type === 'lrc' || lyricsResult.type === 'synced' ? 'synced' : 'plain',
                trackName,
              )
            }
            toast.add({
              life: 3000,
              severity: 'success',
              summary: 'متن آهنگ با هوش مصنوعی تولید شد',
            })
            return
          }

          if (statusResult?.status === 'failed') {
            stopAiPolling()
            aiGenerating.value = false
            toast.add({
              detail: statusResult?.message || 'خطای ناشناخته',
              life: 5000,
              severity: 'error',
              summary: 'تولید متن با هوش مصنوعی ناموفق بود',
            })
            return
          }
        } catch {
          // Status endpoint unavailable — keep polling
        }

        if (attempts >= maxAttempts) {
          stopAiPolling()
          aiGenerating.value = false
          toast.add({
            detail:
              'متن پس از آماده شدن به‌طور خودکار ذخیره می‌شود. می‌توانید این پنجره را ببندید و بعداً بررسی کنید.',
            life: 5000,
            severity: 'warn',
            summary: 'تولید متن با هوش مصنوعی بیش از حد انتظار طول کشید',
          })
        }
      }, 5000)
      return
    }

    toast.add({
      life: 3000,
      severity: 'error',
      summary: result?.message || 'متنی در LRCLIB یافت نشد و سرویس هوش مصنوعی در دسترس نیست.',
    })
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : String(err),
      life: 3000,
      severity: 'error',
      summary: 'دریافت یا تولید متن ناموفق بود',
    })
  }
}

async function fillLyricsFromResult(content: string, type: 'plain' | 'synced', trackName: string) {
  form.lyrics = content
  form.lyrics_type = type
  toast.add({
    life: 3000,
    severity: type === 'synced' ? 'success' : 'info',
    summary:
      type === 'synced'
        ? `متن همگام‌شده (LRC) برای «${trackName}» دریافت شد.`
        : `متن ساده برای «${trackName}» دریافت شد.`,
  })
}

function findOptionById(options: CatalogOption[], id?: CatalogId | null) {
  if (id === null || id === undefined) return null
  return options.find((item) => String(item.id) === String(id)) ?? null
}

function findOptionByName(options: CatalogOption[], name?: null | string) {
  if (name == null) return null
  const normalized = normalizeForSearch(name)
  return options.find((item) => normalizeForSearch(item.name) === normalized) ?? null
}

function getModelText(model: AutoCompleteModel) {
  if (model == null) return ''
  if (typeof model === 'string') return model.trim()
  return model.name.trim()
}

async function handleFetchCover() {
  if (props.track?.id) {
    fetchingCover.value = true
    try {
      const data = (await tracksApi.adminEnrichTrack(props.track.id, 'cover')) as null | {
        cover_url?: null | string
        suggestions?: Array<{ field?: string; value?: unknown }>
      }
      const suggestionCover = data?.suggestions?.find(
        (s) =>
          (s.field === 'album_cover_url' || s.field === 'album_cover_url_lastfm') &&
          typeof s.value === 'string' &&
          s.value.trim().length > 0,
      )?.value as string | undefined
      const coverUrl = data?.cover_url?.trim() || suggestionCover?.trim() || ''

      if (coverUrl && coverUrl !== (coverPreviewUrl.value?.trim() || '')) {
        form.coverFile = null
        form.cover_url = coverUrl
        if (coverPreviewUrl.value?.startsWith('blob:')) {
          URL.revokeObjectURL(coverPreviewUrl.value)
        }
        coverPreviewUrl.value = coverUrl
        coverFailed.value = false
        toast.add({
          detail: 'تصویر کاور از اینترنت دریافت و روی فرم اعمال شد.',
          life: 3000,
          severity: 'success',
          summary: 'کاور آهنگ دریافت شد',
        })
      } else {
        toast.add({
          detail: 'تصویر کاور جدیدی در منابع خارجی برای این آهنگ یافت نشد.',
          life: 3500,
          severity: 'info',
          summary: 'کاور جدیدی یافت نشد',
        })
      }
    } catch (err) {
      toast.add({
        detail: err instanceof Error ? err.message : 'دریافت کاور ممکن نشد.',
        life: 3500,
        severity: 'error',
        summary: 'دریافت کاور ناموفق بود',
      })
    } finally {
      fetchingCover.value = false
    }
    return
  }

  const trackName = form.title?.trim()
  if (!trackName) {
    toast.add({ life: 2500, severity: 'warn', summary: 'ابتدا عنوان آهنگ را وارد کنید.' })
    return
  }

  fetchingCover.value = true
  try {
    const found = await fetchCoverFromiTunes()
    if (found) {
      toast.add({
        detail: 'تصویر کاور از iTunes دریافت و روی فرم اعمال شد.',
        life: 3000,
        severity: 'success',
        summary: 'کاور آهنگ دریافت شد',
      })
    } else {
      toast.add({
        detail: 'تصویر کاوری در iTunes برای این آهنگ یافت نشد.',
        life: 3500,
        severity: 'info',
        summary: 'کاور جدیدی یافت نشد',
      })
    }
  } finally {
    fetchingCover.value = false
  }
}

function hydrateFromTrack(track: ExistingTrack) {
  form.title = track.title ?? ''
  form.duration_seconds = track.duration_seconds ?? null
  form.audio_url = track.audio_url ?? null
  form.cover_url = track.cover_url ?? null

  form.track_number = track.track_number ?? null
  form.disc_number = track.disc_number ?? null
  form.year = track.year ?? null
  form.composer = track.composer ?? ''

  form.lyrics = track.lyrics ?? ''
  form.lyrics_language = track.lyrics_language?.trim() || 'fa'
  form.lyrics_type = track.lyrics_type ?? 'plain'

  form.explicit = Boolean(track.explicit)
  form.isrc = track.isrc ?? ''
  form.language = track.language ?? ''
  form.release_date = track.release_date ?? ''
  form.label = track.label ?? ''
  form.status = track.status ?? 'draft'

  albumModel.value = findOptionById(props.albumsOptions, track.album_id ?? null)
  albumArtistModel.value = findOptionById(props.artistsOptions, track.album_artist_id ?? null)

  if (track.cover_url) {
    coverPreviewUrl.value = track.cover_url
    coverFailed.value = false
  }

  const credits = track.credits?.length ? track.credits : normalizeLegacyArtistsToCredits(track)

  primaryArtistModels.value = credits
    .filter((item) => item.role === 'primary')
    .sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0))
    .map((item) => findOptionById(props.artistsOptions, item.artist_id))
    .filter((item): item is CatalogOption => Boolean(item))

  featuredArtistModels.value = credits
    .filter((item) => item.role === 'featured')
    .sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0))
    .map((item) => findOptionById(props.artistsOptions, item.artist_id))
    .filter((item): item is CatalogOption => Boolean(item))

  creditRows.value = credits
    .filter((item) => item.role !== 'primary' && item.role !== 'featured')
    .map((item) => ({
      artist: findOptionById(props.artistsOptions, item.artist_id),
      role: item.role,
    }))
    .filter((item) => item.artist)

  const genreIds = track.genre_ids?.length
    ? track.genre_ids
    : (track.genres ?? []).map((g) => g.id)

  genreModels.value = genreIds
    .map((id) => findOptionById(props.genresOptions, id))
    .filter((item): item is CatalogOption => Boolean(item))

  const allCreditIds = credits.map((c) => c.artist_id)
  void hydrateMissingArtists(allCreditIds).then(() => {
    if (primaryArtistModels.value.length === 0) {
      primaryArtistModels.value = credits
        .filter((item) => item.role === 'primary')
        .sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0))
        .map((item) =>
          findOptionById([...props.artistsOptions, ...filteredArtists.value], item.artist_id),
        )
        .filter((item): item is CatalogOption => Boolean(item))
    }

    if (featuredArtistModels.value.length === 0) {
      featuredArtistModels.value = credits
        .filter((item) => item.role === 'featured')
        .sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0))
        .map((item) =>
          findOptionById([...props.artistsOptions, ...filteredArtists.value], item.artist_id),
        )
        .filter((item): item is CatalogOption => Boolean(item))
    }

    creditRows.value = credits
      .filter((item) => item.role !== 'primary' && item.role !== 'featured')
      .map((item) => {
        const existing = creditRows.value.find(
          (r) => r.artist && String(r.artist.id) === String(item.artist_id),
        )
        return (
          existing || {
            artist: findOptionById(
              [...props.artistsOptions, ...filteredArtists.value],
              item.artist_id,
            ),
            role: item.role,
          }
        )
      })
      .filter((item) => item.artist)
  })

  if (track.id && (track.audio_url || track.audio_media_id)) {
    const apiBase = String(import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')
    const streamUrl = `${apiBase}/admin/player/tracks/${encodeURIComponent(String(track.id))}/stream`
    const token = authStore.token
    audioPreviewUrl.value = token
      ? `${streamUrl}?token=${encodeURIComponent(token)}`
      : (track.audio_url ?? streamUrl)
    audioPreviewCurrent.value = 0
    audioPreviewDuration.value = 0
    audioPreviewPlaying.value = false
  } else if (track.audio_url) {
    audioPreviewUrl.value = track.audio_url
    audioPreviewCurrent.value = 0
    audioPreviewDuration.value = 0
    audioPreviewPlaying.value = false
  }
}

async function hydrateMissingArtists(creditArtistIds: CatalogId[]) {
  const missingIds = creditArtistIds.filter(
    (id) => !findOptionById(props.artistsOptions, id) && !hydratedArtistIds.value.has(String(id)),
  )

  if (missingIds.length === 0) return

  const fetched: CatalogOption[] = []
  for (const id of missingIds) {
    try {
      const artist = await artistsApi.getArtist(String(id), { silent: true })
      if (artist) {
        const opt = toCatalogOption(artist as unknown as ArtistRaw)
        if (opt) {
          fetched.push(opt)
          hydratedArtistIds.value.add(String(id))
        }
      }
    } catch {
      // Skip deleted/inaccessible artist
    }
  }

  if (fetched.length === 0) return

  const existing = new Set(filteredArtists.value.map((a) => String(a.id)))
  for (const opt of fetched) {
    if (!existing.has(String(opt.id))) {
      filteredArtists.value.push(opt)
      existing.add(String(opt.id))
    }
  }
}

function imageMimeToExtension(mime: string) {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg'
    case 'image/png':
      return 'png'
    case 'image/webp':
      return 'webp'
    default:
      return 'jpg'
  }
}

function normalizeForSearch(value: string) {
  return value.toLowerCase().trim().replace(/\s+/g, ' ')
}

function normalizeLegacyArtistsToCredits(track: ExistingTrack) {
  const result: CreditPayload[] = []

  if (track.artists?.length) {
    for (const item of track.artists) {
      const artistId = item.artist_id
      if (artistId == null) continue
      result.push({
        artist_id: artistId,
        position: item.position,
        role: item.role || (item.is_primary ? 'primary' : 'featured'),
      })
    }
    if (result.length > 0) return result
  }

  if (track.artist_ids?.length) {
    track.artist_ids.forEach((artistId, index) => {
      result.push({
        artist_id: artistId,
        position: index,
        role: 'primary',
      })
    })
  }

  if (track.featured_artist_ids?.length) {
    track.featured_artist_ids.forEach((artistId, index) => {
      result.push({
        artist_id: artistId,
        position: index,
        role: 'featured',
      })
    })
  }

  if (result.length === 0 && track.artist_id != null) {
    result.push({
      artist_id: track.artist_id,
      position: 0,
      role: 'primary',
    })
  }

  return result
}

function normalizeText(value?: null | string) {
  if (!value) return undefined
  const normalized = value.trim().replace(/\s+/g, ' ')
  return normalized.length ? normalized : undefined
}

async function onAudioFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  form.audioFile = file
  audioFileName.value = file.name

  if (form.uploadedAudioPreviewUrl?.startsWith('blob:')) {
    URL.revokeObjectURL(form.uploadedAudioPreviewUrl)
  }
  form.uploadedAudioPreviewUrl = URL.createObjectURL(file)

  await autoFillFromAudioFile(file)
  input.value = ''
}

function onAudioPreviewEnded() {
  audioPreviewPlaying.value = false
  audioPreviewCurrent.value = 0
}

function onAudioPreviewMetadata(event: Event) {
  const audio = event.target as HTMLAudioElement
  audioPreviewDuration.value = audio.duration || 0
}

function onAudioPreviewTimeUpdate(event: Event) {
  const audio = event.target as HTMLAudioElement
  audioPreviewCurrent.value = audio.currentTime
}

function onCoverFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  form.coverFile = file
  if (coverPreviewUrl.value?.startsWith('blob:')) {
    URL.revokeObjectURL(coverPreviewUrl.value)
  }
  coverPreviewUrl.value = URL.createObjectURL(file)
  coverFailed.value = false
  input.value = ''
}

function optionFromModel(model: AutoCompleteModel) {
  if (model == null || typeof model === 'string') return null
  return model
}

function plainToApproximateLRC(plain: string, durationSeconds: number): string {
  const lines = plain.split('\n')
  if (!lines.length) return ''
  while (lines.length > 0 && lines[lines.length - 1]!.trim() === '') {
    lines.pop()
  }
  if (!lines.length) return ''
  const nonEmptyLines = lines.filter((l) => l.trim() !== '')
  if (!nonEmptyLines.length) return ''

  const interval = durationSeconds / nonEmptyLines.length
  let result = ''
  let lineIdx = 0

  for (const line of lines) {
    const text = line.trim()
    if (!text) {
      result += '\n'
      continue
    }
    const sec = lineIdx * interval
    const min = Math.floor(sec / 60)
    const s = Math.floor(sec % 60)
    const cs = Math.floor((sec - Math.floor(sec)) * 100)
    result += `[${String(min).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}]${text}\n`
    lineIdx++
  }

  return result
}

async function readAudioMetadata(file: File): Promise<TrackMetadataResult> {
  const parseBlob = await getParseBlob()
  const metadata = await parseBlob(file)
  const common = metadata.common
  const format = metadata.format

  const firstPicture = common.picture?.[0]
  let coverFile: File | undefined
  let coverPreview: string | undefined

  if (firstPicture?.data?.length) {
    const extension = imageMimeToExtension(firstPicture.format)
    const coverBlob = new Blob([new Uint8Array(firstPicture.data)], {
      type: firstPicture.format,
    })
    coverFile = new File([coverBlob], `${file.name}-cover.${extension}`, {
      type: firstPicture.format,
    })
    coverPreview = URL.createObjectURL(coverFile)
  }

  const firstGenre = common.genre?.[0]

  return {
    album: normalizeText(common.album),
    albumArtist: normalizeText(common.albumartist),
    artists: splitArtists(normalizeText(common.artist)),
    composer: common.composer?.join(', '),
    coverFile,
    coverPreviewUrl: coverPreview,
    discNumber: common.disk?.no ?? undefined,
    durationSeconds: format.duration ? Math.round(format.duration) : undefined,
    genres: splitGenres(common.genre?.length ? common.genre : firstGenre ? [firstGenre] : []),
    lyrics: common.lyrics?.join('\n'),
    title: normalizeText(common.title),
    trackNumber: common.track?.no ?? undefined,
    year: common.year,
  }
}

function removeCover() {
  form.coverFile = null
  form.cover_url = null
  coverFailed.value = false
  if (coverPreviewUrl.value?.startsWith('blob:')) {
    URL.revokeObjectURL(coverPreviewUrl.value)
  }
  coverPreviewUrl.value = null
}

function removeCreditRow(index: number) {
  creditRows.value.splice(index, 1)
}

function resetForm() {
  revokeBlobUrls()

  form.title = ''
  form.duration_seconds = null
  form.audio_url = null
  form.audioFile = null
  form.cover_url = null
  form.coverFile = null

  form.track_number = null
  form.disc_number = null
  form.year = null
  form.composer = ''

  form.lyrics = ''
  form.lyrics_language = 'fa'
  form.lyrics_type = 'plain'

  form.explicit = false
  form.isrc = ''
  form.language = ''
  form.release_date = ''
  form.label = ''
  form.status = 'draft'
  form.uploadedAudioPreviewUrl = null

  primaryArtistModels.value = []
  featuredArtistModels.value = []
  albumModel.value = null
  albumArtistModel.value = null
  genreModels.value = []
  creditRows.value = []

  audioFileName.value = ''
  coverPreviewUrl.value = null
  coverFailed.value = false
  metadataLoading.value = false
  metadataError.value = ''
  fetchingCover.value = false
  formSubmitted.value = false

  detectedArtistNames.value = []
  detectedAlbumName.value = ''
  detectedGenreNames.value = []
  detectedAlbumArtistName.value = ''

  audioPreviewUrl.value = null
  audioPreviewPlaying.value = false
  audioPreviewCurrent.value = 0
  audioPreviewDuration.value = 0

  hydratedArtistIds.value = new Set()
}

function resolveAlbumArtistInput() {
  const typed = getModelText(albumArtistModel.value)
  if (!typed) return
  const found = findOptionByName(props.artistsOptions, typed)
  if (found) {
    albumArtistModel.value = found
  }
}

function resolveAlbumInput() {
  const typed = getModelText(albumModel.value)
  if (!typed) return
  const found = findOptionByName(props.albumsOptions, typed)
  if (found) {
    albumModel.value = found
  }
}

async function reviewLyricsWithAI() {
  const trackId = props.track?.id
  if (!trackId) {
    toast.add({
      life: 5000,
      severity: 'warn',
      summary: 'پیش از بازبینی با هوش مصنوعی، ابتدا آهنگ را ذخیره کنید.',
    })
    return
  }

  const currentLRC = form.lyrics?.trim()
  if (!currentLRC) {
    toast.add({
      life: 5000,
      severity: 'warn',
      summary: 'ابتدا متن آهنگ را وارد کنید، سپس بازبینی با هوش مصنوعی را بزنید.',
    })
    return
  }

  aiReviewing.value = true
  try {
    const result = await lyricsApi.reviewWithAI({
      artist_name: primaryArtistModels.value[0]?.name || detectedArtistNames.value[0] || undefined,
      existing_lrc: currentLRC,
      track_id: String(trackId),
      track_title: form.title?.trim() || undefined,
    })

    if (result?.success && result?.data?.content) {
      form.lyrics = result.data.content
      form.lyrics_type = 'synced'
      toast.add({ life: 3000, severity: 'success', summary: 'متن آهنگ بازبینی و اصلاح شد' })
    } else {
      toast.add({
        life: 5000,
        severity: 'error',
        summary: result?.message || 'بازبینی با هوش مصنوعی ناموفق بود',
      })
    }
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : String(err),
      life: 5000,
      severity: 'error',
      summary: 'بازبینی با هوش مصنوعی ناموفق بود',
    })
  } finally {
    aiReviewing.value = false
  }
}

function revokeBlobUrls() {
  if (coverPreviewUrl.value?.startsWith('blob:')) {
    URL.revokeObjectURL(coverPreviewUrl.value)
  }
  if (form.uploadedAudioPreviewUrl?.startsWith('blob:')) {
    URL.revokeObjectURL(form.uploadedAudioPreviewUrl)
  }
}

function searchAlbums(event: { query: string }) {
  filteredAlbums.value = searchOptions(props.albumsOptions, event.query)
}

function searchArtists(event: { query: string }) {
  const q = (event.query || '').trim()
  const normalized = normalizeForSearch(q)

  const local = q
    ? props.artistsOptions.filter((a) => normalizeForSearch(a.name).includes(normalized))
    : props.artistsOptions

  filteredArtists.value = local.slice(0, 30)

  if (q.length >= 2 || (local.length === 0 && q.length > 0)) {
    if (artistSearchTimer) clearTimeout(artistSearchTimer)
    lastArtistSearchTerm = q
    artistSearchTimer = setTimeout(async () => {
      artistSearchLoading.value = true
      try {
        const results = await artistsApi.searchArtists(q)
        if (lastArtistSearchTerm !== q) return
        if (Array.isArray(results)) {
          const merged = [...filteredArtists.value]
          const seen = new Set(merged.map((a) => String(a.id)))
          for (const artist of results) {
            const opt = toCatalogOption(artist)
            if (opt && !seen.has(String(opt.id))) {
              merged.push(opt)
              seen.add(String(opt.id))
            }
          }
          filteredArtists.value = merged.slice(0, 30)
        }
      } catch {
        // Keep local results
      } finally {
        if (lastArtistSearchTerm === q) artistSearchLoading.value = false
      }
    }, 300)
  }
}

function searchGenres(event: { query: string }) {
  filteredGenres.value = searchOptions(props.genresOptions, event.query)
}

function searchOptions(options: CatalogOption[], query?: string) {
  const normalized = normalizeForSearch(query ?? '')
  if (!normalized) return options.slice(0, 20)
  return options.filter((item) => normalizeForSearch(item.name).includes(normalized)).slice(0, 30)
}

function seekAudioPreview(event: Event) {
  const input = event.target as HTMLInputElement
  const value = Number(input.value)
  const audio = audioPreviewRef.value
  if (audio) {
    audio.currentTime = value
    audioPreviewCurrent.value = value
  }
}

function splitArtists(value?: null | string): string[] {
  if (!value) return []
  const unwrapped = value
    .replace(
      /\(\s*(?:feat\.?|ft\.?|featuring|فیت|با\s+همراهی|همراه\s+با|با\s+حضور)\s+([^)]+)\)/gi,
      ' feat. $1 ',
    )
    .replace(
      /\[\s*(?:feat\.?|ft\.?|featuring|فیت|با\s+همراهی|همراه\s+با|با\s+حضور)\s+([^\]]+)\]/gi,
      ' feat. $1 ',
    )

  const parts = unwrapped
    .split(
      /\s+(?:feat\.?|ft\.?|featuring|با\s+همراهی|همراه\s+با|با\s+حضور|فیت|و|and|x)\s+|[,،&;/+]/gi,
    )
    .map((item) =>
      item
        .replace(/^(?:feat\.?|ft\.?|featuring|با\s+همراهی|همراه\s+با|با\s+حضور|فیت)\s+/gi, '')
        .trim(),
    )
    .filter(Boolean)

  const seen = new Set<string>()
  return parts.filter((name) => {
    const key = normalizeForSearch(name)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function splitGenres(values?: null | string | string[]): string[] {
  if (values == null) return []
  if (Array.isArray(values)) {
    return values
      .flatMap((item) => splitGenres(item))
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return values
    .split(/,|;|\/|\|/g)
    .map((item) => item.trim())
    .filter(Boolean)
}

function stopAiPolling() {
  if (aiPollTimer) {
    clearInterval(aiPollTimer)
    aiPollTimer = null
  }
}

async function submitForm() {
  formSubmitted.value = true
  const title = form.title.trim()
  if (!title || !primaryArtistModels.value.length) return

  const credits = buildCreditsPayload()
  let coverUrl = form.cover_url
  let audioUrl = form.audio_url ?? null
  let durationSeconds = form.duration_seconds

  uploadingFiles.value = true
  try {
    if (form.coverFile) {
      try {
        const uploadRes = await tracksApi.adminUploadTrackCover(form.coverFile)
        coverUrl = uploadRes.url ?? null
      } catch {
        toast.add({
          detail: 'لطفاً دوباره تلاش کنید یا تصویر کاور دیگری انتخاب نمایید.',
          life: 3000,
          severity: 'error',
          summary: 'آپلود تصویر کاور ناموفق بود',
        })
        return
      }
    }

    if (form.audioFile) {
      try {
        const uploadRes = await tracksApi.adminUploadTrackAudio(form.audioFile)
        audioUrl = uploadRes.url ?? null
        if (durationSeconds == null) {
          durationSeconds = uploadRes.durationSeconds ?? uploadRes.duration_seconds ?? null
        }
      } catch {
        toast.add({
          detail: 'لطفاً دوباره تلاش کنید یا فایل صوتی دیگری انتخاب نمایید.',
          life: 3000,
          severity: 'error',
          summary: 'آپلود فایل صوتی ناموفق بود',
        })
        return
      }
    }
  } finally {
    uploadingFiles.value = false
  }

  const payload: TrackFormPayload = {
    album_artist_id: selectedAlbumArtist.value?.id ?? null,
    album_id: selectedAlbum.value?.id ?? null,
    artist_ids: primaryArtistModels.value.map((item) => item.id),

    audio_url: audioUrl,
    composer: form.composer?.trim() || null,
    cover_url: coverUrl,
    credits,

    disc_number: form.disc_number,
    duration_seconds: durationSeconds,
    explicit: form.explicit,
    featured_artist_ids: featuredArtistModels.value.map((item) => item.id),

    genre_ids: genreModels.value.map((item) => item.id),
    isrc: form.isrc?.trim() || null,
    label: form.label?.trim() || null,
    language: form.language?.trim() || null,

    lyrics:
      form.lyrics_type === 'plain' && form.lyrics
        ? stripLRCTimestamps(form.lyrics) || null
        : form.lyrics?.trim() || null,
    lyrics_language: form.lyrics_language?.trim() || 'fa',
    lyrics_type: form.lyrics_type ?? 'plain',
    release_date: form.release_date?.trim() || null,
    status: form.status,
    title,

    track_number: form.track_number,
    year: form.year,
  }

  emit('submit', payload)
}

async function syncLyricsWithAI() {
  const trackId = props.track?.id
  if (!trackId) {
    toast.add({
      life: 5000,
      severity: 'warn',
      summary: 'پیش از همگام‌سازی با هوش مصنوعی، ابتدا آهنگ را ذخیره کنید.',
    })
    return
  }

  const plainText = form.lyrics?.trim() ? stripLRCTimestamps(form.lyrics) : ''

  aiSyncing.value = true
  try {
    const result = await lyricsApi.syncWithAI({
      artist_name: primaryArtistModels.value[0]?.name || detectedArtistNames.value[0] || undefined,
      plain_text: plainText,
      track_id: String(trackId),
      track_title: form.title?.trim() || undefined,
    })

    if (result?.success && result?.data?.content) {
      form.lyrics = result.data.content
      form.lyrics_type = 'synced'
      const sourceLabel = result.source === 'lrclib'
        ? ' (تطبیق دقیق از LRCLIB)'
        : result.source === 'asr_forced_align'
          ? ' (همگام‌سازی صوتی دقیق با Whisper)'
          : result.source === 'audio_envelope_sync'
            ? ' (تحلیل موج صوتی فایل)'
            : result.source === 'estimated_sync'
              ? ' (تخمین هوشمند متنی)'
              : ''
      toast.add({
        life: 3500,
        severity: 'success',
        summary: `متن آهنگ با موفقیت همگام‌سازی شد${sourceLabel}`,
      })
    } else {
      toast.add({
        life: 5000,
        severity: 'error',
        summary: result?.message || 'همگام‌سازی با هوش مصنوعی ناموفق بود',
      })
    }
  } catch (err) {
    toast.add({
      detail: err instanceof Error ? err.message : String(err),
      life: 5000,
      severity: 'error',
      summary: 'همگام‌سازی با هوش مصنوعی ناموفق بود',
    })
  } finally {
    aiSyncing.value = false
  }
}

function toCatalogOption(artist: ArtistRaw): CatalogOption | null {
  const id = artist.id ?? artist.artist_id
  const name = artist.name ?? artist.artist_name
  if (id == null || !name) return null
  return {
    avatar_url: artist.avatar_url ?? artist.image_url ?? null,
    cover_url: artist.cover_url ?? artist.image_url ?? null,
    id,
    image_url: artist.image_url ?? artist.avatar_url ?? artist.cover_url ?? null,
    name,
    slug: artist.slug ?? undefined,
  }
}

function toggleAudioPreview() {
  const audio = audioPreviewRef.value
  const previewUrl = form.uploadedAudioPreviewUrl || audioPreviewUrl.value
  if (!audio || !previewUrl) return

  if (audio.paused) {
    void audio.play().catch(() => {
      audioPreviewPlaying.value = false
    })
    audioPreviewPlaying.value = true
  } else {
    audio.pause()
    audioPreviewPlaying.value = false
  }
}

function toOptionsByNames(options: CatalogOption[], names: string[]) {
  return uniqById(
    names
      .map((name) => findOptionByName(options, name))
      .filter((item): item is CatalogOption => Boolean(item)),
  )
}

function triggerAudioInput() {
  audioInputRef.value?.click()
}

function triggerCoverInput() {
  coverInputRef.value?.click()
}

function uniqById(items: CatalogOption[]) {
  const seen = new Set<string>()
  return items.filter((item) => {
    const key = String(item.id)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function uniqCredits(items: CreditPayload[]) {
  const seen = new Set<string>()
  return items.filter((item) => {
    const key = `${String(item.artist_id)}:${item.role}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
</script>

<template>
  <Dialog
    v-model:visible="internalVisible"
    modal
    :closable="!isBusy"
    :draggable="false"
    :header="isEditMode ? 'ویرایش آهنگ' : 'ایجاد آهنگ جدید'"
    :style="{ width: 'min(960px, calc(100vw - 2rem))' }"
    :pt="{
      root: {
        dir: 'rtl',
        class:
          'glass-elevated! rounded-2xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
      },
      header: { class: 'bg-transparent! border-0! px-5! pt-5! pb-3! text-primary!' },
      content: { class: 'bg-transparent! px-5! pt-0! pb-5! max-h-[80vh] overflow-y-auto' },
      mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
    }"
  >
    <form class="space-y-6" dir="rtl" @submit.prevent="submitForm">
      <!-- Uploads + Audio Preview -->
      <section class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <!-- Audio file upload -->
        <div class="glass-panel border-border-subtle rounded-2xl border p-4">
          <label class="text-secondary mb-2 block text-xs font-medium"> فایل صوتی </label>

          <input
            ref="audioInputRef"
            type="file"
            accept="audio/*"
            hidden
            @change="onAudioFileChange"
          />

          <Button
            type="button"
            icon="pi pi-upload"
            :label="audioFileName || 'انتخاب فایل صوتی'"
            :aria-label="audioFileName || 'انتخاب فایل صوتی'"
            outlined
            class="border-border-subtle! bg-surface-hover! text-primary! hover:bg-surface-active! min-h-11! max-w-full! rounded-xl! [&_.p-button-label]:truncate"
            @click="triggerAudioInput"
          />

          <p v-if="metadataLoading" class="text-tertiary mt-2 text-xs">
            در حال خواندن متادیتا…
          </p>

          <p v-if="metadataError" class="text-danger mt-2 text-xs">
            {{ metadataError }}
          </p>

          <!-- Audio preview -->
          <div
            v-if="audioPreviewUrl || form.uploadedAudioPreviewUrl"
            class="border-border-subtle mt-4 border-t pt-3"
            dir="ltr"
          >
            <div class="mb-2 flex items-center gap-2">
              <Button
                type="button"
                :icon="audioPreviewPlaying ? 'pi pi-pause-circle' : 'pi pi-play-circle'"
                severity="secondary"
                text
                rounded
                aria-label="پیش‌نمایش صدای آهنگ"
                class="text-accent! hover:bg-accent-subtle! min-h-11! min-w-11! text-xl!"
                @click="toggleAudioPreview"
              />
              <span class="text-tertiary text-xs">پیش‌نمایش</span>
              <span class="text-tertiary ms-auto text-xs tabular-nums">
                {{ formatTimePersian(audioPreviewCurrent) }} /
                {{ formatTimePersian(audioPreviewDuration) }}
              </span>
            </div>

            <input
              type="range"
              :min="0"
              :max="audioPreviewDuration || 0"
              :value="audioPreviewCurrent"
              aria-label="جستجو در زمان پیش‌نمایش صدا"
              class="bg-surface-active accent-accent h-1.5 w-full cursor-pointer appearance-none rounded-full"
              @input="seekAudioPreview"
            />

            <audio
              ref="audioPreviewRef"
              :src="form.uploadedAudioPreviewUrl ?? audioPreviewUrl ?? undefined"
              preload="metadata"
              hidden
              @timeupdate="onAudioPreviewTimeUpdate"
              @loadedmetadata="onAudioPreviewMetadata"
              @ended="onAudioPreviewEnded"
            />
          </div>
        </div>

        <!-- Cover image -->
        <div class="glass-panel border-border-subtle rounded-2xl border p-4">
          <label class="text-secondary mb-2 block text-xs font-medium"> تصویر کاور </label>

          <input
            ref="coverInputRef"
            type="file"
            accept="image/*"
            hidden
            @change="onCoverFileChange"
          />

          <div class="flex flex-wrap items-center gap-4">
            <div
              class="border-border-subtle bg-surface-2 flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border"
            >
              <img
                v-if="coverPreviewUrl && !coverFailed"
                :src="coverPreviewUrl"
                alt="کاور آهنگ"
                class="h-full w-full object-cover"
                @error="coverFailed = true"
              />
              <Image v-else aria-hidden="true" class="text-tertiary h-7 w-7" />
            </div>

            <div class="flex flex-col gap-2">
              <Button
                type="button"
                icon="pi pi-image"
                label="انتخاب کاور"
                aria-label="انتخاب تصویر کاور"
                outlined
                class="border-border-subtle! bg-surface-hover! text-primary! hover:bg-surface-active! min-h-11! rounded-xl!"
                @click="triggerCoverInput"
              />

              <Button
                type="button"
                icon="pi pi-cloud-download"
                label="دریافت کاور از اینترنت"
                aria-label="دریافت کاور از اینترنت"
                outlined
                :loading="fetchingCover"
                class="border-border-subtle! bg-surface-hover! text-accent! hover:bg-surface-active! min-h-11! rounded-xl!"
                @click="handleFetchCover"
              />

              <Button
                v-if="coverPreviewUrl"
                type="button"
                icon="pi pi-trash"
                label="حذف تصویر"
                aria-label="حذف تصویر کاور"
                text
                class="text-danger! hover:bg-danger-subtle! min-h-11! rounded-xl!"
                @click="removeCover"
              />
            </div>
          </div>
        </div>
      </section>

      <!-- Main metadata -->
      <section class="space-y-4">
        <div>
          <label for="track-title-input" class="text-secondary mb-1.5 block text-xs font-medium">
            عنوان آهنگ <span class="text-danger">*</span>
          </label>
          <InputText
            id="track-title-input"
            v-model="form.title"
            dir="auto"
            placeholder="عنوان آهنگ"
            :invalid="formSubmitted && !form.title.trim()"
            class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! w-full! rounded-xl!"
          />
          <small v-if="formSubmitted && !form.title.trim()" class="text-danger mt-1 block text-xs">
            وارد کردن عنوان آهنگ الزامی است.
          </small>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label class="text-secondary mb-1.5 flex items-center gap-2 text-xs font-medium">
              هنرمندان اصلی <span class="text-danger">*</span>
              <Loader2
                v-if="artistSearchLoading"
                aria-hidden="true"
                class="text-accent h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
              />
            </label>

            <AutoComplete
              v-model="primaryArtistModels"
              :suggestions="filteredArtists"
              option-label="name"
              multiple
              dropdown
              complete-on-focus
              placeholder="جستجوی هنرمند اصلی"
              :invalid="formSubmitted && !primaryArtistModels.length"
              class="w-full"
              input-class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! min-h-11! w-full! rounded-xl!"
              panel-class="bg-surface-popover! border-border-strong!"
              @complete="searchArtists"
            >
              <template #option="{ option }">
                <div class="text-primary flex items-center gap-2 text-sm">
                  <User aria-hidden="true" class="text-tertiary h-3.5 w-3.5" />
                  <span>{{ option.name }}</span>
                </div>
              </template>
            </AutoComplete>

            <small
              v-if="formSubmitted && !primaryArtistModels.length"
              class="text-danger mt-1 block text-xs"
            >
              انتخاب حداقل یک هنرمند اصلی الزامی است.
            </small>

            <div
              v-if="
                (detectedArtistNames.length && !primaryArtistModels.length) ||
                unresolvedPrimaryArtistNames.length
              "
              class="mt-1.5 flex flex-wrap items-center gap-2"
            >
              <span class="text-warning text-xs">
                شناسایی‌شده: {{ detectedArtistNames.join('، ') }}
              </span>
              <Button
                v-for="name in unresolvedPrimaryArtistNames"
                :key="name"
                type="button"
                icon="pi pi-plus"
                size="small"
                severity="success"
                text
                :label="`ایجاد «${name}»`"
                :aria-label="`ایجاد هنرمند ${name}`"
                class="text-accent! hover:bg-accent-subtle! min-h-11! rounded-lg! px-2.5! text-xs!"
                @click="emit('create-artist', name)"
              />
            </div>
          </div>

          <div>
            <label class="text-secondary mb-1.5 flex items-center gap-2 text-xs font-medium">
              هنرمندان مهمان
              <Loader2
                v-if="artistSearchLoading"
                aria-hidden="true"
                class="text-accent h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
              />
            </label>

            <AutoComplete
              v-model="featuredArtistModels"
              :suggestions="filteredArtists"
              option-label="name"
              multiple
              dropdown
              complete-on-focus
              placeholder="جستجوی هنرمندان مهمان"
              class="w-full"
              input-class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! min-h-11! w-full! rounded-xl!"
              panel-class="bg-surface-popover! border-border-strong!"
              @complete="searchArtists"
            >
              <template #option="{ option }">
                <div class="text-primary flex items-center gap-2 text-sm">
                  <UserPlus aria-hidden="true" class="text-tertiary h-3.5 w-3.5" />
                  <span>{{ option.name }}</span>
                </div>
              </template>
            </AutoComplete>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label class="text-secondary mb-1.5 block text-xs font-medium"> آلبوم </label>

            <AutoComplete
              v-model="albumModel"
              :suggestions="filteredAlbums"
              option-label="name"
              placeholder="جستجوی آلبوم"
              dropdown
              complete-on-focus
              class="w-full"
              input-class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! min-h-11! w-full! rounded-xl!"
              panel-class="bg-surface-popover! border-border-strong!"
              @complete="searchAlbums"
              @blur="resolveAlbumInput"
            />

            <div v-if="unresolvedAlbumName" class="mt-1.5 flex flex-wrap items-center gap-2">
              <span class="text-warning text-xs">
                آلبوم یافت نشد: {{ unresolvedAlbumName }}
              </span>
              <Button
                type="button"
                icon="pi pi-plus"
                size="small"
                severity="success"
                text
                label="ایجاد آلبوم"
                aria-label="ایجاد آلبوم"
                class="text-accent! hover:bg-accent-subtle! min-h-11! rounded-lg! px-2.5! text-xs!"
                @click="emit('create-album', unresolvedAlbumName)"
              />
            </div>
          </div>

          <div>
            <label class="text-secondary mb-1.5 flex items-center gap-2 text-xs font-medium">
              هنرمند آلبوم
              <Loader2
                v-if="artistSearchLoading"
                aria-hidden="true"
                class="text-accent h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
              />
            </label>

            <AutoComplete
              v-model="albumArtistModel"
              :suggestions="filteredArtists"
              option-label="name"
              placeholder="جستجوی هنرمند آلبوم"
              dropdown
              complete-on-focus
              class="w-full"
              input-class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! min-h-11! w-full! rounded-xl!"
              panel-class="bg-surface-popover! border-border-strong!"
              @complete="searchArtists"
              @blur="resolveAlbumArtistInput"
            />

            <div v-if="unresolvedAlbumArtistName" class="mt-1.5 flex flex-wrap items-center gap-2">
              <span class="text-warning text-xs">
                هنرمند آلبوم یافت نشد: {{ unresolvedAlbumArtistName }}
              </span>
              <Button
                type="button"
                icon="pi pi-plus"
                size="small"
                severity="success"
                text
                label="ایجاد هنرمند"
                aria-label="ایجاد هنرمند"
                class="text-accent! hover:bg-accent-subtle! min-h-11! rounded-lg! px-2.5! text-xs!"
                @click="emit('create-artist', unresolvedAlbumArtistName)"
              />
            </div>
          </div>
        </div>

        <div>
          <label class="text-secondary mb-1.5 block text-xs font-medium"> ژانرها </label>

          <AutoComplete
            v-model="genreModels"
            :suggestions="filteredGenres"
            option-label="name"
            multiple
            dropdown
            complete-on-focus
            placeholder="جستجوی ژانرها"
            class="w-full"
            input-class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! min-h-11! w-full! rounded-xl!"
            panel-class="bg-surface-popover! border-border-strong!"
            @complete="searchGenres"
          >
            <template #option="{ option }">
              <div class="text-primary flex items-center gap-2 text-sm">
                <Tag aria-hidden="true" class="text-tertiary h-3.5 w-3.5" />
                <span>{{ option.name }}</span>
              </div>
            </template>
          </AutoComplete>

          <p
            v-if="detectedGenreNames.length && !genreModels.length"
            class="text-warning mt-1.5 text-xs"
          >
            شناسایی‌شده: {{ detectedGenreNames.join('، ') }}
          </p>
        </div>
      </section>

      <!-- Numbers -->
      <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
        <div>
          <label class="text-secondary mb-1.5 block text-xs font-medium"> مدت (ثانیه) </label>
          <InputNumber
            v-model="form.duration_seconds"
            :min="0"
            class="w-full"
            input-class="border-border-subtle! bg-surface-hover! text-primary! min-h-11! w-full! rounded-xl! tabular-nums"
          />
        </div>

        <div>
          <label class="text-secondary mb-1.5 block text-xs font-medium"> شماره قطعه </label>
          <InputNumber
            v-model="form.track_number"
            :min="0"
            class="w-full"
            input-class="border-border-subtle! bg-surface-hover! text-primary! min-h-11! w-full! rounded-xl! tabular-nums"
          />
        </div>

        <div>
          <label class="text-secondary mb-1.5 block text-xs font-medium"> شماره دیسک </label>
          <InputNumber
            v-model="form.disc_number"
            :min="0"
            class="w-full"
            input-class="border-border-subtle! bg-surface-hover! text-primary! min-h-11! w-full! rounded-xl! tabular-nums"
          />
        </div>

        <div>
          <label class="text-secondary mb-1.5 block text-xs font-medium"> سال انتشار </label>
          <InputNumber
            v-model="form.year"
            :use-grouping="false"
            class="w-full"
            input-class="border-border-subtle! bg-surface-hover! text-primary! min-h-11! w-full! rounded-xl! tabular-nums"
          />
        </div>
      </section>

      <!-- Industry metadata -->
      <section class="space-y-4">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label for="track-isrc" class="text-secondary mb-1.5 block text-xs font-medium">
              کد ISRC
            </label>
            <InputText
              id="track-isrc"
              v-model="form.isrc"
              dir="ltr"
              placeholder="مثلاً USRC17607839"
              class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! min-h-11! w-full! rounded-xl! text-start!"
            />
          </div>

          <div>
            <label for="track-lang" class="text-secondary mb-1.5 block text-xs font-medium">
              زبان آهنگ
            </label>
            <InputText
              id="track-lang"
              v-model="form.language"
              dir="ltr"
              placeholder="fa, en, fr…"
              class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! min-h-11! w-full! rounded-xl! text-start!"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label for="track-release-date" class="text-secondary mb-1.5 block text-xs font-medium">
              تاریخ انتشار
            </label>
            <InputText
              id="track-release-date"
              v-model="form.release_date"
              dir="ltr"
              placeholder="YYYY-MM-DD"
              class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! min-h-11! w-full! rounded-xl! text-start!"
            />
          </div>

          <div>
            <label for="track-label" class="text-secondary mb-1.5 block text-xs font-medium">
              ناشر / لیبل
            </label>
            <InputText
              id="track-label"
              v-model="form.label"
              dir="auto"
              placeholder="نام شرکت ناشر"
              class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! min-h-11! w-full! rounded-xl!"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label for="track-status-select" class="text-secondary mb-1.5 block text-xs font-medium">
              وضعیت انتشار
            </label>
            <Select
              input-id="track-status-select"
              v-model="form.status"
              :options="statusOptions"
              option-label="label"
              option-value="value"
              class="border-border-subtle! bg-surface-hover! text-primary! min-h-11! w-full! rounded-xl!"
              panel-class="bg-surface-popover! border-border-strong!"
            />
          </div>

          <div class="flex min-h-11 items-end pb-1.5">
            <div class="flex items-center gap-2.5">
              <Checkbox v-model="form.explicit" binary input-id="track-explicit-checkbox" />
              <label for="track-explicit-checkbox" class="text-secondary cursor-pointer text-sm">
                دارای محتوای صریح (Explicit)
              </label>
            </div>
          </div>
        </div>
      </section>

      <!-- Composer -->
      <section>
        <label for="track-composer" class="text-secondary mb-1.5 block text-xs font-medium">
          آهنگ‌ساز
        </label>
        <InputText
          id="track-composer"
          v-model="form.composer"
          dir="auto"
          placeholder="نام آهنگ‌ساز یا آهنگ‌سازان"
          class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! min-h-11! w-full! rounded-xl!"
        />
      </section>

      <!-- Credits -->
      <section class="glass-panel border-border-subtle space-y-3 rounded-2xl border p-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-primary text-sm font-semibold">عوامل اثر</h3>
            <p class="text-tertiary text-xs">
              تهیه‌کننده، آهنگ‌ساز، ترانه‌سرا، ریمیکس‌کننده و سایر همکاران را اضافه کنید.
            </p>
          </div>

          <Button
            type="button"
            icon="pi pi-plus"
            label="افزودن عامل"
            aria-label="افزودن عامل"
            size="small"
            outlined
            class="border-border-subtle! bg-surface-hover! text-primary! hover:bg-surface-active! min-h-11! rounded-xl!"
            @click="addCreditRow"
          />
        </div>

        <div
          v-for="(row, index) in creditRows"
          :key="index"
          class="border-border-subtle bg-surface-2 grid grid-cols-1 gap-3 rounded-xl border p-3 md:grid-cols-[1fr_220px_44px]"
        >
          <AutoComplete
            v-model="row.artist"
            :suggestions="filteredArtists"
            option-label="name"
            placeholder="نام هنرمند"
            dropdown
            complete-on-focus
            class="w-full"
            input-class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! min-h-11! w-full! rounded-xl!"
            panel-class="bg-surface-popover! border-border-strong!"
            @complete="searchArtists"
          />

          <Select
            v-model="row.role"
            :options="creditRoleOptions"
            option-label="label"
            option-value="value"
            editable
            placeholder="نقش"
            class="border-border-subtle! bg-surface-hover! text-primary! min-h-11! w-full! rounded-xl!"
            panel-class="bg-surface-popover! border-border-strong!"
          />

          <Button
            type="button"
            icon="pi pi-trash"
            text
            aria-label="حذف عامل"
            class="text-tertiary! hover:bg-danger-subtle! hover:text-danger! min-h-11! min-w-11! rounded-xl!"
            @click="removeCreditRow(index)"
          />
        </div>

        <p v-if="!creditRows.length" class="text-tertiary text-xs">
          هنوز عامل دیگری اضافه نشده است.
        </p>
      </section>

      <!-- Lyrics -->
      <section class="space-y-4">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label for="track-lyrics-lang" class="text-secondary mb-1.5 block text-xs font-medium">
              زبان متن آهنگ
            </label>
            <Select
              input-id="track-lyrics-lang"
              v-model="form.lyrics_language"
              :options="effectiveLyricsLanguageOptions"
              option-label="label"
              option-value="value"
              class="border-border-subtle! bg-surface-hover! text-primary! min-h-11! w-full! rounded-xl!"
              panel-class="bg-surface-popover! border-border-strong!"
            />
          </div>

          <div>
            <label class="text-secondary mb-1.5 block text-xs font-medium"> نوع متن آهنگ </label>
            <Select
              v-model="form.lyrics_type"
              :options="lyricsTypeOptions"
              option-label="label"
              option-value="value"
              class="border-border-subtle! bg-surface-hover! text-primary! min-h-11! w-full! rounded-xl!"
              panel-class="bg-surface-popover! border-border-strong!"
            />
          </div>
        </div>

        <div>
          <div class="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <label for="track-lyrics-input" class="text-secondary block text-xs font-medium">
              متن آهنگ
            </label>

            <div class="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                icon="pi pi-sync"
                label="همگام‌سازی هوشمند"
                aria-label="همگام‌سازی متن با هوش مصنوعی"
                size="small"
                text
                :loading="aiSyncing"
                :disabled="aiSyncing || !props.track?.id"
                class="text-info! hover:bg-info-subtle! min-h-11! rounded-xl! px-3!"
                @click="syncLyricsWithAI"
              />

              <Button
                type="button"
                icon="pi pi-pencil"
                label="بازبینی هوشمند"
                aria-label="بازبینی متن با هوش مصنوعی"
                size="small"
                text
                :loading="aiReviewing"
                :disabled="!form.lyrics?.trim() || aiReviewing || !props.track?.id"
                class="text-warning! hover:bg-warning-subtle! min-h-11! rounded-xl! px-3!"
                @click="reviewLyricsWithAI"
              />

              <Button
                type="button"
                icon="pi pi-cloud-download"
                :label="aiGenerating ? 'در حال تولید با هوش مصنوعی…' : 'دریافت LRC'"
                :aria-label="aiGenerating ? 'در حال تولید متن با هوش مصنوعی' : 'دریافت متن همگام‌شده LRC'"
                size="small"
                text
                :loading="metadataLoading || aiGenerating"
                class="text-accent! hover:bg-accent-subtle! min-h-11! rounded-xl! px-3!"
                @click="fetchLRCLyrics"
              />
            </div>
          </div>

          <Textarea
            id="track-lyrics-input"
            v-model="form.lyrics"
            dir="auto"
            rows="6"
            auto-resize
            placeholder="متن آهنگ…"
            class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! w-full! rounded-xl!"
          />
        </div>
      </section>

      <!-- Actions -->
      <footer
        class="border-border-subtle flex flex-wrap items-center justify-end gap-2.5 border-t pt-4"
      >
        <Button
          type="button"
          label="انصراف"
          text
          :disabled="isBusy"
          class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4!"
          @click="closeDialog"
        />

        <Button
          type="submit"
          icon="pi pi-check"
          :label="isEditMode ? 'ذخیره تغییرات' : 'ایجاد آهنگ'"
          :aria-label="isEditMode ? 'ذخیره تغییرات آهنگ' : 'ایجاد آهنگ'"
          :loading="isBusy"
          :disabled="!canSubmit || isBusy"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-5! disabled:opacity-50!"
        />
      </footer>
    </form>
  </Dialog>
</template>
