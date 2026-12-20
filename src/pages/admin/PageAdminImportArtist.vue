<template>
  <div class="mx-auto w-full max-w-5xl px-3 py-5 sm:px-4 md:px-6 lg:px-8 lg:py-6" dir="rtl">
    <AdminSectionHeader
      description="نام هنرمند را وارد کنید تا تمام آلبوم‌ها و قطعات او کشف شوند و موارد دلخواه را برای ورود انتخاب کنید."
      eyebrow="ورود بر اساس هنرمند"
      title="ورود دیسکوگرافی هنرمند"
    />

    <!-- Search bar -->
    <div class="mt-6">
      <div class="flex flex-col gap-2.5 sm:flex-row sm:gap-3">
        <IconField class="min-w-0 flex-1">
          <InputIcon>
            <Search aria-hidden="true" class="h-4 w-4" />
          </InputIcon>
          <InputText
            v-model="artistName"
            aria-label="نام هنرمند برای جستجوی دیسکوگرافی"
            class="min-h-11 w-full"
            dir="auto"
            placeholder="نام هنرمند را وارد کنید — مثال: «شجریان» یا «Arctic Monkeys»"
            @keydown.enter="doSearch"
          />
        </IconField>
        <Button
          :disabled="!artistName.trim()"
          :loading="searching"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! shrink-0! rounded-xl! border-0! px-5! motion-reduce:transition-none"
          icon="pi pi-search"
          label="جستجوی هنرمند"
          type="button"
          @click="doSearch"
        />
      </div>
    </div>

    <!-- Loading -->
    <div v-if="searching" class="mt-12 text-center">
      <Loader2
        aria-hidden="true"
        class="text-tertiary mx-auto h-8 w-8 animate-spin motion-reduce:animate-none"
      />
      <p class="text-secondary mt-3 text-sm">
        در حال جستجوی دیسکوگرافی در <span dir="ltr">Deezer</span> و
        <span dir="ltr">MusicBrainz</span>…
      </p>
    </div>

    <!-- Error -->
    <div v-else-if="searchError" class="mt-6">
      <Message :closable="false" severity="error">{{ searchError }}</Message>
    </div>

    <!-- Batch in progress -->
    <div v-else-if="batchId" class="mt-6">
      <div class="glass-panel border-border-subtle rounded-2xl border p-5 sm:p-6">
        <div class="text-center">
          <Loader2
            v-if="batchProgressPct < 100"
            aria-hidden="true"
            class="text-accent mx-auto h-8 w-8 animate-spin motion-reduce:animate-none"
          />
          <p class="text-primary mt-3 text-sm font-semibold tabular-nums">
            {{
              batchProgressPct >= 100
                ? `ورود ${toPersianDigits(batchTotal)} قطعه به پایان رسید`
                : `در حال ورود ${toPersianDigits(batchTotal)} قطعه…`
            }}
          </p>
          <p class="text-secondary mt-1 text-xs tabular-nums">
            {{ toPersianDigits(batchCompleted + batchFailed) }} از
            {{ toPersianDigits(batchTotal) }} پردازش‌شده
            <span v-if="batchFailed > 0" class="text-danger">
              ({{ toPersianDigits(batchFailed) }} ناموفق)
            </span>
          </p>
          <div class="bg-surface-active mx-auto mt-4 h-2 w-full max-w-md overflow-hidden rounded-full">
            <div
              class="bg-accent h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
              :style="{ width: `${batchProgressPct}%` }"
            />
          </div>
          <p class="text-tertiary mt-2 text-xs tabular-nums">
            {{ toPersianDigits(batchProgressPct) }}٪
          </p>
        </div>

        <!-- Per-track status list -->
        <div class="border-border-subtle mt-6 space-y-2 border-t pt-4">
          <p class="text-tertiary text-xs font-semibold">قطعات</p>
          <div
            v-for="job in batchJobs"
            :key="`${job.title}:${job.artist}`"
            class="bg-surface-1/70 flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5"
          >
            <div class="min-w-0 flex-1">
              <p class="text-primary truncate text-sm font-medium">{{ job.title }}</p>
              <p class="text-tertiary truncate text-xs">{{ job.artist }}</p>
            </div>
            <span class="shrink-0 text-xs font-medium" :class="batchJobStatusClass(job)">
              {{ batchJobStatusLabel(job) }}
            </span>
          </div>
        </div>

        <!-- Completed actions -->
        <div v-if="batchProgressPct >= 100" class="mt-6 flex flex-wrap justify-center gap-3">
          <Button
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! border-0! px-4! motion-reduce:transition-none"
            icon="pi pi-eye"
            label="بررسی در پیش‌نویس‌ها"
            type="button"
            @click="goToIngestion"
          />
          <Button
            class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
            icon="pi pi-refresh"
            label="جستجوی هنرمند دیگر"
            outlined
            severity="secondary"
            type="button"
            @click="resetAll"
          />
        </div>
      </div>
    </div>

    <!-- Results -->
    <template v-else-if="discography">
      <!-- Artist header -->
      <div class="mt-6 flex items-center gap-4">
        <img
          v-if="discography.artist_info.image"
          :src="discography.artist_info.image"
          :alt="discography.artist_info.name"
          class="ring-border-subtle h-16 w-16 shrink-0 rounded-full object-cover ring-2"
        />
        <div
          v-else
          class="bg-surface-2 flex h-16 w-16 shrink-0 items-center justify-center rounded-full"
        >
          <User aria-hidden="true" class="text-tertiary h-7 w-7" />
        </div>
        <div class="min-w-0">
          <h2 class="text-primary truncate text-xl font-bold">
            {{ discography.artist_info.name }}
          </h2>
          <p class="text-secondary mt-0.5 text-sm tabular-nums">
            {{ toPersianDigits(visibleTrackCount) }} قطعه
            <template v-if="hasActiveFilter">
              (فیلترشده از {{ toPersianDigits(totalTracks) }})
            </template>
            در {{ toPersianDigits(visibleAlbumCount) }} آلبوم
          </p>
        </div>
      </div>

      <!-- Filter bar -->
      <div
        class="glass-panel border-border-subtle mt-5 flex flex-col gap-3 rounded-2xl border px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center"
      >
        <IconField class="min-w-0 flex-1">
          <InputIcon>
            <Filter aria-hidden="true" class="h-4 w-4" />
          </InputIcon>
          <InputText
            v-model="filterQuery"
            aria-label="فیلتر قطعات بر اساس نام"
            class="min-h-11 w-full"
            dir="auto"
            placeholder="فیلتر قطعات بر اساس نام…"
          />
        </IconField>
        <Select
          v-model="filterSource"
          :options="sourceOptions"
          aria-label="فیلتر بر اساس منبع"
          class="min-h-11 w-full sm:w-44"
          option-label="label"
          option-value="value"
          placeholder="همه منابع"
          show-clear
        />
        <span class="text-tertiary text-xs tabular-nums">
          {{ toPersianDigits(visibleSelectedCount) }} از {{ toPersianDigits(visibleTrackCount) }}
          انتخاب‌شده
        </span>
        <Button
          v-if="hasActiveFilter"
          class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-3.5! motion-reduce:transition-none"
          icon="pi pi-times"
          label="پاک کردن"
          outlined
          severity="secondary"
          size="small"
          type="button"
          @click="clearFilters"
        />
      </div>

      <!-- Batch actions bar -->
      <div
        class="glass-panel border-border-subtle mt-3 flex flex-col gap-3 rounded-2xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <label
          class="text-primary flex min-h-11 cursor-pointer items-center gap-2.5 text-sm"
          for="select-all-tracks"
        >
          <Checkbox
            :binary="true"
            :indeterminate="someTracksSelected && !allTracksSelected"
            :model-value="allTracksSelected"
            input-id="select-all-tracks"
            @update:model-value="toggleSelectAll"
          />
          <span class="tabular-nums">
            انتخاب همه ({{ toPersianDigits(visibleTrackCount) }} قطعه)
          </span>
        </label>
        <Button
          :disabled="selectedCount === 0"
          :loading="importing"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! w-full shrink-0! rounded-xl! border-0! px-4! sm:w-auto! motion-reduce:transition-none"
          icon="pi pi-download"
          label="ورود انتخاب‌شده‌ها"
          size="small"
          type="button"
          @click="doBatchImport"
        />
      </div>

      <!-- Albums -->
      <div class="mt-4 space-y-4">
        <template v-for="(album, ai) in discography.albums" :key="`${album.title}:${ai}`">
          <section
            v-if="albumHasVisibleTracks(ai)"
            class="glass-panel border-border-subtle overflow-hidden rounded-2xl border"
          >
            <!-- Album header (clickable collapse) -->
            <button
              :aria-expanded="isAlbumOpen(ai)"
              class="hover:bg-surface-hover/50 flex min-h-16 w-full cursor-pointer items-center gap-3.5 px-4 py-3 text-start transition-colors motion-reduce:transition-none"
              type="button"
              @click="toggleAlbum(ai)"
            >
              <img
                v-if="album.cover"
                :src="album.cover"
                :alt="album.title || 'کاور آلبوم'"
                class="h-12 w-12 shrink-0 rounded-xl object-cover"
              />
              <div
                v-else
                class="bg-surface-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
              >
                <Disc3 aria-hidden="true" class="text-tertiary h-5 w-5" />
              </div>

              <div class="min-w-0 flex-1">
                <p class="text-primary truncate text-sm font-semibold">
                  {{ album.title || 'آلبوم ناشناس' }}
                </p>
                <p class="text-tertiary mt-0.5 text-xs tabular-nums">
                  {{ toPersianDigits(visibleAlbumTrackCount(ai)) }} از
                  {{ toPersianDigits(album.tracks.length) }} قطعه
                  <template v-if="hasActiveFilter">قابل مشاهده</template>
                </p>
              </div>

              <div class="flex shrink-0 items-center gap-2.5">
                <label
                  :for="`select-album-${ai}`"
                  class="text-secondary flex min-h-11 cursor-pointer items-center gap-1.5 px-1 text-xs"
                  @click.stop
                >
                  <Checkbox
                    :binary="true"
                    :indeterminate="albumPartiallySelected(ai)"
                    :input-id="`select-album-${ai}`"
                    :model-value="albumTracksSelected(ai)"
                    @update:model-value="(v: boolean) => toggleAlbumTracks(ai, v)"
                  />
                  <span>آلبوم</span>
                </label>
                <ChevronUp
                  v-if="isAlbumOpen(ai)"
                  aria-hidden="true"
                  class="text-tertiary h-4 w-4 shrink-0"
                />
                <ChevronDown v-else aria-hidden="true" class="text-tertiary h-4 w-4 shrink-0" />
              </div>
            </button>

            <!-- Tracks (collapsible) -->
            <div v-if="isAlbumOpen(ai)" class="border-border-subtle divide-border-subtle divide-y border-t">
              <template v-for="(track, ti) in album.tracks" :key="`${track.title}:${ti}`">
                <div
                  v-if="trackMatchesFilter(track)"
                  class="hover:bg-surface-hover/40 flex min-h-12 items-center gap-3 px-4 py-2.5 transition-colors motion-reduce:transition-none"
                >
                  <Checkbox
                    :aria-label="`انتخاب قطعه ${track.title}`"
                    :binary="true"
                    :model-value="isTrackSelected(ai, ti)"
                    @update:model-value="(v: boolean) => toggleTrack(ai, ti, v)"
                  />
                  <div class="min-w-0 flex-1">
                    <p class="text-primary truncate text-sm">{{ track.title }}</p>
                    <p class="text-tertiary text-xs tabular-nums">
                      {{ formatTimePersian(track.duration) }}
                      <span v-if="track.source" class="ms-2">
                        از <span dir="ltr">{{ track.source }}</span>
                      </span>
                    </p>
                  </div>
                  <span
                    class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase"
                    :class="sourceBadge(track.source)"
                    dir="ltr"
                  >
                    {{ track.source }}
                  </span>
                </div>
              </template>
              <div
                v-if="isAlbumOpen(ai) && visibleAlbumTrackCount(ai) === 0"
                class="text-tertiary px-4 py-4 text-center text-sm"
              >
                هیچ قطعه‌ای با فیلتر فعلی مطابقت ندارد.
              </div>
            </div>
          </section>
        </template>
      </div>

      <AdminEmptyState
        v-if="visibleAlbumCount === 0"
        class="mt-8"
        description="فیلترهای فعلی را پاک کنید یا تغییر دهید."
        icon="pi pi-filter-slash"
        title="آلبومی مطابق فیلتر یافت نشد"
      />
    </template>

    <!-- Empty state -->
    <AdminEmptyState
      v-else-if="searched"
      class="mt-8"
      description="نتیجه‌ای یافت نشد؛ نام هنرمند دیگری را امتحان کنید."
      icon="pi pi-search"
      title="نتیجه‌ای پیدا نشد"
    />

    <AdminEmptyState
      v-else
      class="mt-8"
      description="نام هنرمند را وارد کنید تا دیسکوگرافی او نمایش داده شود."
      icon="pi pi-cloud-download"
      title="کشف دیسکوگرافی"
    />
  </div>
</template>

<script setup lang="ts">
import { ChevronDown, ChevronUp, Disc3, Filter, Loader2, Search, User } from 'lucide-vue-next'
import { useToast } from 'primevue/usetoast'
import { computed, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import type { AlbumGroup, BatchJobResult, TrackResult } from '@/services/api/importcmd'

import { AdminEmptyState, AdminSectionHeader } from '@/components/admin'
import { useImportApi } from '@/services/api/importcmd'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

const router = useRouter()
const toast = useToast()
const importApi = useImportApi()

// Search state
const artistName = ref('')
const discography = ref<null | {
  albums: AlbumGroup[]
  artist_info: { image: string; name: string }
}>(null)
const searched = ref(false)
const searchError = ref('')
const searching = ref(false)

// Filter state
const filterQuery = ref('')
const filterSource = ref<null | string>(null)

// UI state
const openAlbums = ref<Record<number, boolean>>({})
const selectedTracks = ref<Set<string>>(new Set())

// Batch import state
const batchCompleted = ref(0)
const batchFailed = ref(0)
const batchId = ref('')
const batchJobs = ref<BatchJobResult[]>([])
const batchProgressPct = ref(0)
const batchTotal = ref(0)
const importing = ref(false)
let progressTimer: null | ReturnType<typeof setInterval> = null

const sourceOptions = computed(() => {
  if (!discography.value) return []
  const sources = new Set<string>()
  for (const album of discography.value.albums) {
    for (const track of album.tracks) {
      if (track.source) sources.add(track.source.toLowerCase())
    }
  }
  return Array.from(sources).map((s) => ({
    label: s === 'local' ? 'داخلی' : s.charAt(0).toUpperCase() + s.slice(1),
    value: s,
  }))
})

const hasActiveFilter = computed(() => Boolean(filterQuery.value || filterSource.value))

const totalTracks = computed(() => {
  if (!discography.value) return 0
  return discography.value.albums.reduce((sum, a) => sum + a.tracks.length, 0)
})

const selectedCount = computed(() => selectedTracks.value.size)

const visibleTrackCount = computed(() => {
  if (!discography.value) return 0
  let count = 0
  for (const album of discography.value.albums) {
    count += album.tracks.filter((t) => trackMatchesFilter(t)).length
  }
  return count
})

const visibleAlbumCount = computed(() => {
  if (!discography.value) return 0
  let count = 0
  for (let ai = 0; ai < discography.value.albums.length; ai++) {
    if (albumHasVisibleTracks(ai)) count++
  }
  return count
})

const visibleSelectedCount = computed(() => {
  if (!discography.value) return 0
  let count = 0
  for (const key of selectedTracks.value) {
    const [ai, ti] = key.split(':').map(Number)
    if (ai === undefined || ti === undefined) continue
    const track = discography.value.albums[ai]?.tracks[ti]
    if (track && trackMatchesFilter(track)) count++
  }
  return count
})

const allTracksSelected = computed(() => {
  if (!discography.value || visibleTrackCount.value === 0) return false
  return visibleSelectedCount.value === visibleTrackCount.value
})

const someTracksSelected = computed(() => {
  return visibleSelectedCount.value > 0 && !allTracksSelected.value
})

function albumHasVisibleTracks(albumIdx: number): boolean {
  const album = discography.value?.albums[albumIdx]
  if (!album) return false
  return album.tracks.some((t) => trackMatchesFilter(t))
}

function albumPartiallySelected(albumIdx: number): boolean {
  if (!discography.value) return false
  const album = discography.value.albums[albumIdx]
  if (!album) return false
  let count = 0
  for (let ti = 0; ti < album.tracks.length; ti++) {
    if (isTrackSelected(albumIdx, ti)) count++
  }
  return count > 0 && count < album.tracks.length
}

function albumTracksSelected(albumIdx: number): boolean {
  if (!discography.value) return false
  const album = discography.value.albums[albumIdx]
  if (!album || album.tracks.length === 0) return false
  for (let ti = 0; ti < album.tracks.length; ti++) {
    if (!isTrackSelected(albumIdx, ti)) return false
  }
  return true
}

function batchJobStatusClass(job: BatchJobResult & { status?: string }): string {
  if (job.error) return 'text-danger'
  if (!job.jobId) return 'text-tertiary'
  if (job.status === 'complete') return 'text-success'
  if (job.status === 'failed') return 'text-danger'
  if (job.status === 'downloading' || job.status === 'uploading') return 'text-warning'
  if (job.status === 'queued' || job.status === 'resolving') return 'text-info'
  return 'text-secondary'
}

function batchJobStatusLabel(job: BatchJobResult & { status?: string }): string {
  if (job.error) return 'ناموفق'
  if (!job.jobId) return 'رد‌شده'
  const map: Record<string, string> = {
    complete: 'تکمیل شد',
    downloading: 'در حال دانلود',
    extracting: 'در حال استخراج',
    failed: 'ناموفق',
    queued: 'در صف',
    resolving: 'جستجوی منبع',
    uploading: 'در حال بارگذاری',
  }
  if (job.status) return map[job.status] || job.status
  return 'در صف'
}

function clearFilters() {
  filterQuery.value = ''
  filterSource.value = null
}

async function doBatchImport() {
  if (!discography.value || selectedCount.value === 0) return

  const tracks: Array<{
    album: string | undefined
    artist: string
    duration: number
    external_ids: Record<string, string> | undefined
    source: string
    title: string
  }> = []

  for (const key of selectedTracks.value) {
    const [ai, ti] = key.split(':').map(Number)
    if (ai === undefined || ti === undefined) continue
    const album = discography.value.albums[ai]
    const track = album?.tracks[ti]
    if (album && track) {
      tracks.push({
        album: album.title,
        artist: discography.value.artist_info.name,
        duration: track.duration,
        external_ids: track.external_ids,
        source: track.source || 'deezer',
        title: track.title,
      })
    }
  }

  if (tracks.length === 0) return

  importing.value = true

  try {
    const res = await importApi.batchImport(tracks)
    batchId.value = res.batchId
    batchTotal.value = tracks.length
    batchJobs.value = res.jobs

    const initialCompleted = res.jobs.filter((j) => j.status === 'complete').length
    const initialFailed = res.jobs.filter((j) => Boolean(j.error)).length
    batchCompleted.value = initialCompleted
    batchFailed.value = initialFailed
    batchProgressPct.value =
      tracks.length > 0 ? Math.round(((initialCompleted + initialFailed) * 100) / tracks.length) : 0

    toast.add({
      detail: `ورود ${toPersianDigits(tracks.length)} قطعه آغاز شد.`,
      life: 3000,
      severity: 'info',
      summary: 'شروع ورود دسته‌ای',
    })

    if (batchProgressPct.value >= 100) {
      importing.value = false
    } else {
      startBatchProgressPolling(res.batchId)
    }
  } catch (err: unknown) {
    importing.value = false
    const msg =
      typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : ''
    toast.add({
      detail: msg || 'شروع ورود دسته‌ای با خطا مواجه شد.',
      life: 5000,
      severity: 'error',
      summary: 'خطا در ورود دسته‌ای',
    })
  }
}

async function doSearch() {
  const name = artistName.value.trim()
  if (!name) return

  searching.value = true
  searchError.value = ''
  searched.value = false
  discography.value = null
  selectedTracks.value = new Set()
  openAlbums.value = {}

  try {
    const result = await importApi.searchArtist(name)
    discography.value = result
    searched.value = true

    for (let i = 0; i < result.albums.length; i++) {
      openAlbums.value[i] = true
    }
  } catch (err: unknown) {
    const msg =
      typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : ''
    searchError.value = msg || 'جستجوی دیسکوگرافی با خطا مواجه شد.'
    searched.value = true
  } finally {
    searching.value = false
  }
}

function goToIngestion() {
  router.push({ name: 'admin.ingestion' })
}

function isAlbumOpen(ai: number): boolean {
  return openAlbums.value[ai] ?? false
}

function isTrackSelected(albumIdx: number, trackIdx: number): boolean {
  return selectedTracks.value.has(trackKey(albumIdx, trackIdx))
}

function resetAll() {
  stopProgressPolling()
  batchId.value = ''
  batchTotal.value = 0
  batchCompleted.value = 0
  batchFailed.value = 0
  batchProgressPct.value = 0
  batchJobs.value = []
  importing.value = false
  discography.value = null
  searched.value = false
  artistName.value = ''
  selectedTracks.value = new Set()
  clearFilters()
}

function sourceBadge(source: string): string {
  const map: Record<string, string> = {
    deezer: 'bg-info-subtle text-info',
    musicbrainz: 'bg-info-subtle text-info',
    spotify: 'bg-success-subtle text-success',
  }
  return map[source?.toLowerCase()] || 'bg-surface-active text-secondary'
}

function startBatchProgressPolling(batchIdVal: string) {
  stopProgressPolling()

  progressTimer = setInterval(async () => {
    try {
      const progress = await importApi.getBatchProgress(batchIdVal)
      if (!progress) return

      batchCompleted.value = progress.completed
      batchFailed.value = progress.failed
      batchProgressPct.value = progress.progressPct

      if (batchJobs.value.length > 0) {
        const updatedJobs = [...batchJobs.value]
        for (let i = 0; i < updatedJobs.length; i++) {
          const job = updatedJobs[i]
          if (
            !job ||
            !job.jobId ||
            job.error ||
            job.status === 'complete' ||
            job.status === 'failed'
          ) {
            continue
          }
          try {
            const jobProgress = await importApi.getProgress(job.jobId)
            if (jobProgress) {
              updatedJobs[i] = { ...job, status: jobProgress.status }
            }
          } catch {
            // Keep trying on subsequent ticks
          }
        }
        batchJobs.value = updatedJobs
      }

      if (progress.progressPct >= 100) {
        stopProgressPolling()
        importing.value = false

        if (progress.failed === 0) {
          toast.add({
            detail: `${toPersianDigits(progress.completed)} قطعه به بخش پیش‌نویس‌ها اضافه شد.`,
            life: 6000,
            severity: 'success',
            summary: 'همه قطعات وارد شدند',
          })
        } else {
          toast.add({
            detail: `${toPersianDigits(progress.completed)} موفق، ${toPersianDigits(progress.failed)} ناموفق.`,
            life: 6000,
            severity: 'warn',
            summary: 'ورود با خطا به پایان رسید',
          })
        }
      }
    } catch {
      // Ignore transient polling errors
    }
  }, 2000)
}

function stopProgressPolling() {
  if (progressTimer) {
    clearInterval(progressTimer)
    progressTimer = null
  }
}

function toggleAlbum(ai: number) {
  openAlbums.value = {
    ...openAlbums.value,
    [ai]: !isAlbumOpen(ai),
  }
}

function toggleAlbumTracks(albumIdx: number, val: boolean) {
  if (!discography.value) return
  const album = discography.value.albums[albumIdx]
  if (!album) return
  const next = new Set(selectedTracks.value)
  for (let ti = 0; ti < album.tracks.length; ti++) {
    const key = trackKey(albumIdx, ti)
    if (val) {
      next.add(key)
    } else {
      next.delete(key)
    }
  }
  selectedTracks.value = next
}

function toggleSelectAll(val: boolean) {
  if (!discography.value) return
  const next = new Set<string>()
  if (val) {
    for (let ai = 0; ai < discography.value.albums.length; ai++) {
      const album = discography.value.albums[ai]
      if (!album) continue
      for (let ti = 0; ti < album.tracks.length; ti++) {
        const track = album.tracks[ti]
        if (track && trackMatchesFilter(track)) {
          next.add(trackKey(ai, ti))
        }
      }
    }
  }
  selectedTracks.value = next
}

function toggleTrack(albumIdx: number, trackIdx: number, val: boolean) {
  const next = new Set(selectedTracks.value)
  const key = trackKey(albumIdx, trackIdx)
  if (val) {
    next.add(key)
  } else {
    next.delete(key)
  }
  selectedTracks.value = next
}

function trackKey(albumIdx: number, trackIdx: number): string {
  return `${albumIdx}:${trackIdx}`
}

function trackMatchesFilter(track: TrackResult): boolean {
  const q = filterQuery.value.toLowerCase().trim()
  if (q && !track.title.toLowerCase().includes(q)) return false
  if (filterSource.value && track.source?.toLowerCase() !== filterSource.value) return false
  return true
}

function visibleAlbumTrackCount(albumIdx: number): number {
  const album = discography.value?.albums[albumIdx]
  if (!album) return 0
  return album.tracks.filter((t) => trackMatchesFilter(t)).length
}

onUnmounted(() => {
  stopProgressPolling()
})
</script>
