<template>
  <div dir="rtl">
    <div class="mb-6">
      <h2 class="text-primary text-lg font-semibold">هنرمندان</h2>
      <p class="text-secondary mt-1 text-sm leading-relaxed">
        تمام هنرمندان مرتبط با این قطعه را وارد کنید.
        <span class="text-tertiary">
          هنرمند اول، هنرمند اصلی است و هنرمندان بعدی به‌عنوان مهمان ثبت می‌شوند.
        </span>
      </p>
    </div>

    <!-- Fetch artist data -->
    <div class="mb-6">
      <Button
        :disabled="ctx.enriching.value"
        :loading="ctx.enrichingArtist.value"
        aria-label="دریافت اطلاعات هنرمند از اینترنت"
        class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
        icon="pi pi-cloud-download"
        label="دریافت اطلاعات از اینترنت"
        outlined
        severity="secondary"
        size="small"
        @click="ctx.fetchSection('artist')"
      />
      <p class="text-tertiary mt-1.5 text-xs">
        دریافت تصویر، زندگی‌نامه و اطلاعات هنرمند از <span dir="ltr">Last.fm</span> و
        <span dir="ltr">Spotify</span>.
      </p>
    </div>

    <!-- Artist cards loop -->
    <div class="space-y-4">
      <section
        v-for="(artist, aIdx) in ctx.finalMetadata.artists"
        :key="aIdx"
        class="glass-panel overflow-hidden rounded-2xl border transition-colors duration-200 motion-reduce:transition-none"
        :class="aIdx === 0 ? 'border-accent/35' : 'border-border-subtle'"
      >
        <!-- Card header -->
        <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
          <div class="flex min-w-0 items-center gap-3">
            <span
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums"
              :class="
                aIdx === 0
                  ? 'bg-accent-subtle text-accent'
                  : 'bg-surface-active text-secondary'
              "
            >
              {{ toPersianDigits(aIdx + 1) }}
            </span>
            <div class="min-w-0">
              <p class="text-primary truncate text-sm font-semibold">
                {{ artist.name || 'هنرمند بدون نام' }}
              </p>
              <div class="mt-1 flex flex-wrap items-center gap-1.5">
                <span
                  class="rounded-full px-2 py-0.5 text-[10px] font-bold"
                  :class="aIdx === 0 ? 'bg-accent-subtle text-accent' : 'bg-info-subtle text-info'"
                >
                  {{ aIdx === 0 ? 'اصلی' : 'مهمان' }}
                </span>
                <span
                  class="rounded-full px-2 py-0.5 text-[10px] font-medium"
                  :class="
                    artist.action === 'link'
                      ? 'bg-info-subtle text-info'
                      : 'bg-warning-subtle text-warning'
                  "
                >
                  {{ artist.action === 'link' ? 'موجود' : 'جدید' }}
                </span>
              </div>
            </div>
          </div>

          <div v-if="aIdx > 0" class="flex items-center gap-1">
            <button
              :aria-label="`انتقال ${artist.name || 'هنرمند'} به بالا`"
              :disabled="aIdx <= 1"
              class="text-tertiary hover:bg-surface-hover hover:text-primary flex min-h-11 min-w-11 items-center justify-center rounded-xl transition-colors disabled:opacity-30 motion-reduce:transition-none"
              title="انتقال به بالا"
              type="button"
              @click="moveArtist(aIdx, -1)"
            >
              <ChevronUp aria-hidden="true" class="h-4 w-4" />
            </button>
            <button
              v-if="aIdx < ctx.finalMetadata.artists.length - 1"
              :aria-label="`انتقال ${artist.name || 'هنرمند'} به پایین`"
              class="text-tertiary hover:bg-surface-hover hover:text-primary flex min-h-11 min-w-11 items-center justify-center rounded-xl transition-colors motion-reduce:transition-none"
              title="انتقال به پایین"
              type="button"
              @click="moveArtist(aIdx, 1)"
            >
              <ChevronDown aria-hidden="true" class="h-4 w-4" />
            </button>
            <button
              :aria-label="`حذف ${artist.name || 'هنرمند'}`"
              class="text-danger/80 hover:bg-danger-subtle hover:text-danger flex min-h-11 min-w-11 items-center justify-center rounded-xl transition-colors motion-reduce:transition-none"
              title="حذف هنرمند"
              type="button"
              @click="removeArtist(aIdx)"
            >
              <Trash2 aria-hidden="true" class="h-4 w-4" />
            </button>
          </div>
        </div>

        <!-- Card body -->
        <div class="border-border-subtle border-t px-4 py-4 sm:px-5">
          <!-- Artist image picker -->
          <div class="mb-5">
            <p class="text-tertiary mb-2.5 text-xs font-medium">
              {{ aIdx === 0 ? 'تصویر هنرمند اصلی' : 'تصویر هنرمند' }}
            </p>
            <div class="flex flex-wrap gap-3">
              <button
                v-if="spotifyArtistImageUrl"
                :aria-label="'انتخاب تصویر از Spotify'"
                class="focus-visible:ring-accent/50 flex flex-col items-center gap-1 rounded-xl p-1 transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none"
                type="button"
                @click="setArtistImage(aIdx, spotifyArtistImageUrl)"
              >
                <span class="text-tertiary flex items-center gap-1 text-[10px] font-medium">
                  <Music2 aria-hidden="true" class="text-success h-3 w-3" />
                  <span dir="ltr">Spotify</span>
                </span>
                <img
                  :src="spotifyArtistImageUrl"
                  alt="تصویر هنرمند از Spotify"
                  class="h-16 w-16 rounded-lg object-cover ring-2"
                  :class="artist.imageUrl === spotifyArtistImageUrl ? 'ring-accent' : 'ring-transparent'"
                  @error="hideBrokenImage"
                />
              </button>

              <button
                v-if="lastfmArtistImageUrl"
                :aria-label="'انتخاب تصویر از Last.fm'"
                class="focus-visible:ring-accent/50 flex flex-col items-center gap-1 rounded-xl p-1 transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none"
                type="button"
                @click="setArtistImage(aIdx, lastfmArtistImageUrl)"
              >
                <span class="text-tertiary flex items-center gap-1 text-[10px] font-medium">
                  <Star aria-hidden="true" class="text-warning h-3 w-3" />
                  <span dir="ltr">Last.fm</span>
                </span>
                <img
                  :src="lastfmArtistImageUrl"
                  alt="تصویر هنرمند از Last.fm"
                  class="h-16 w-16 rounded-lg object-cover ring-2"
                  :class="artist.imageUrl === lastfmArtistImageUrl ? 'ring-accent' : 'ring-transparent'"
                  @error="hideBrokenImage"
                />
              </button>

              <button
                v-if="mlArtistImageUrl"
                :aria-label="'انتخاب تصویر از سرور ML'"
                class="focus-visible:ring-accent/50 flex flex-col items-center gap-1 rounded-xl p-1 transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none"
                type="button"
                @click="setArtistImage(aIdx, mlArtistImageUrl)"
              >
                <span class="text-tertiary flex items-center gap-1 text-[10px] font-medium">
                  <Bot aria-hidden="true" class="text-info h-3 w-3" />
                  <span dir="ltr">ML</span>
                </span>
                <img
                  :src="mlArtistImageUrl"
                  alt="تصویر هنرمند از سرور ML"
                  class="h-16 w-16 rounded-lg object-cover ring-2"
                  :class="artist.imageUrl === mlArtistImageUrl ? 'ring-accent' : 'ring-transparent'"
                  @error="hideBrokenImage"
                />
              </button>

              <div
                v-if="isCustomImage(artist.imageUrl)"
                class="flex flex-col items-center gap-1 p-1"
              >
                <span class="text-success flex items-center gap-1 text-[10px] font-medium">
                  <CheckCircle aria-hidden="true" class="h-3 w-3" />
                  انتخاب‌شده
                </span>
                <img
                  :src="artist.imageUrl"
                  alt="تصویر انتخاب‌شده هنرمند"
                  class="ring-accent h-16 w-16 rounded-lg object-cover ring-2"
                  @error="hideBrokenImage"
                />
              </div>

              <label
                :for="`upload-artist-${aIdx}`"
                class="border-border-default bg-surface-2/60 text-tertiary hover:border-accent/50 hover:text-accent mt-5 flex h-16 w-16 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors motion-reduce:transition-none"
              >
                <Upload aria-hidden="true" class="h-4 w-4" />
                <span class="mt-0.5 text-[10px]">بارگذاری</span>
                <input
                  :id="`upload-artist-${aIdx}`"
                  accept="image/jpeg,image/png,image/webp"
                  class="hidden"
                  type="file"
                  @change="ctx.uploadArtistImage($event, aIdx)"
                />
              </label>
            </div>
          </div>

          <!-- Action (create vs link) -->
          <div class="mb-4">
            <p class="text-tertiary mb-2 text-xs font-medium">عملیات</p>
            <div class="flex flex-wrap gap-2">
              <Button
                :outlined="artist.action !== 'create'"
                :severity="artist.action === 'create' ? 'primary' : 'secondary'"
                class="min-h-11! rounded-xl! px-3.5! motion-reduce:transition-none"
                size="small"
                @click="setArtistAction(aIdx, 'create')"
              >
                <Plus aria-hidden="true" class="me-1.5 h-4 w-4" />
                <span>ایجاد جدید</span>
              </Button>
              <Button
                :outlined="artist.action !== 'link'"
                :severity="artist.action === 'link' ? 'primary' : 'secondary'"
                class="min-h-11! rounded-xl! px-3.5! motion-reduce:transition-none"
                size="small"
                @click="setArtistAction(aIdx, 'link')"
              >
                <LinkIcon aria-hidden="true" class="me-1.5 h-4 w-4" />
                <span>استفاده از موجود</span>
              </Button>
            </div>
          </div>

          <!-- Search existing (when linking) -->
          <div v-if="artist.action === 'link'" class="mb-4">
            <label
              :for="`artist-search-${aIdx}`"
              class="text-tertiary mb-1.5 block text-xs font-medium"
            >
              جستجوی هنرمندان موجود
            </label>
            <IconField>
              <InputIcon>
                <Search aria-hidden="true" class="h-4 w-4" />
              </InputIcon>
              <InputText
                :id="`artist-search-${aIdx}`"
                :model-value="artistSearchQuery[aIdx] ?? ''"
                class="min-h-11 w-full"
                dir="auto"
                placeholder="نام هنرمند را وارد کنید…"
                @update:model-value="(v) => onArtistSearchUpdate(aIdx, v)"
              />
            </IconField>

            <div
              v-if="(artistSearchResults[aIdx]?.length ?? 0) > 0"
              class="border-border-subtle bg-surface-1 mt-2 max-h-44 overflow-y-auto rounded-xl border"
            >
              <button
                v-for="a in artistSearchResults[aIdx]"
                :key="a.id"
                :aria-label="`انتخاب ${a.name}`"
                class="hover:bg-surface-hover flex min-h-11 w-full items-center gap-3 px-3 py-2 text-start text-sm transition-colors motion-reduce:transition-none"
                :class="{
                  'bg-accent-subtle': (selectedArtistId[aIdx] ?? artist.existingId) === a.id,
                }"
                type="button"
                @click="selectArtist(a, aIdx)"
              >
                <img
                  v-if="a.imageUrl"
                  :src="a.imageUrl"
                  :alt="`تصویر ${a.name}`"
                  class="h-8 w-8 shrink-0 rounded-full object-cover"
                />
                <div
                  v-else
                  class="bg-surface-active text-tertiary flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                >
                  <User aria-hidden="true" class="h-4 w-4" />
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-primary truncate font-medium">{{ a.name }}</p>
                  <p v-if="a.country" class="text-tertiary text-[11px]" dir="ltr">
                    {{ a.country }}
                  </p>
                </div>
              </button>
            </div>
            <p
              v-else-if="artistSearchQuery[aIdx] && !artistSearching[aIdx]"
              class="text-tertiary mt-1.5 text-xs"
            >
              هنرمند مشابهی یافت نشد.
            </p>
          </div>

          <!-- Fields grid -->
          <div class="grid gap-3.5 md:grid-cols-2">
            <div>
              <label
                :for="`artist-name-${aIdx}`"
                class="text-tertiary mb-1.5 flex flex-wrap items-center gap-1.5 text-xs font-medium"
              >
                <span>نام هنرمند</span>
                <Badge
                  v-if="aIdx === 0 && ctx.findSuggestion('artist')"
                  :severity="ctx.sourceSeverity(ctx.findSuggestion('artist')!.source)"
                  :value="ctx.sourceLabel(ctx.findSuggestion('artist')!.source)"
                  size="small"
                />
              </label>
              <InputText
                :id="`artist-name-${aIdx}`"
                :model-value="artist.name"
                :placeholder="aIdx === 0 ? 'نام هنرمند اصلی' : 'نام هنرمند مهمان'"
                class="min-h-11 w-full"
                dir="auto"
                @update:model-value="(v) => updateArtistField(aIdx, 'name', v)"
              />
            </div>

            <div>
              <label
                :for="`artist-country-${aIdx}`"
                class="text-tertiary mb-1.5 block text-xs font-medium"
              >
                کد کشور (۲ حرفی)
              </label>
              <InputText
                :id="`artist-country-${aIdx}`"
                :model-value="artist.country"
                class="min-h-11 w-24 uppercase"
                dir="ltr"
                maxlength="2"
                placeholder="IR"
                @update:model-value="(v) => updateArtistField(aIdx, 'country', v)"
              />
            </div>
          </div>

          <div class="mt-3.5">
            <label
              :for="`artist-bio-${aIdx}`"
              class="text-tertiary mb-1.5 block text-xs font-medium"
            >
              زندگی‌نامه
            </label>
            <Textarea
              :id="`artist-bio-${aIdx}`"
              :auto-resize="true"
              :model-value="artist.bio"
              class="w-full"
              dir="auto"
              placeholder="زندگی‌نامه کوتاه هنرمند…"
              rows="2"
              @update:model-value="(v) => updateArtistField(aIdx, 'bio', v)"
            />
          </div>

          <div class="mt-3.5">
            <label
              :for="`artist-image-url-${aIdx}`"
              class="text-tertiary mb-1.5 block text-xs font-medium"
            >
              نشانی تصویر
            </label>
            <InputText
              :id="`artist-image-url-${aIdx}`"
              :model-value="artist.imageUrl"
              class="min-h-11 w-full font-mono text-xs"
              dir="ltr"
              placeholder="https://…"
              @update:model-value="(v) => updateArtistField(aIdx, 'imageUrl', v)"
            />
          </div>

          <div v-if="aIdx === 0 && artistMbid" class="mt-3.5">
            <label
              :for="`artist-mbid-${aIdx}`"
              class="text-tertiary mb-1.5 block text-xs font-medium"
            >
              شناسه <span dir="ltr">MusicBrainz MBID</span>
            </label>
            <div class="flex flex-wrap items-center gap-2">
              <InputText
                :id="`artist-mbid-${aIdx}`"
                :model-value="artistMbid"
                class="text-secondary min-h-11 min-w-0 flex-1 font-mono text-xs"
                dir="ltr"
                disabled
              />
              <Button
                v-if="artist.musicbrainzMbid !== artistMbid"
                aria-label="اعمال شناسه MusicBrainz"
                class="min-h-11! rounded-xl! px-3.5! motion-reduce:transition-none"
                icon="pi pi-check"
                label="اعمال"
                outlined
                severity="success"
                size="small"
                @click="applyArtistMbid(aIdx, artistMbid)"
              />
              <CheckCircle
                v-else
                aria-hidden="true"
                class="text-success h-5 w-5 shrink-0"
              />
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- Add Featured Artist button -->
    <div class="mt-5">
      <Button
        aria-label="افزودن هنرمند مهمان"
        class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
        icon="pi pi-plus"
        label="افزودن هنرمند مهمان"
        outlined
        severity="secondary"
        size="small"
        @click="ctx.addFeaturedArtist"
      />
      <p class="text-tertiary mt-1.5 text-xs">
        برای آثار مشترک (همخوانی و همکاری)، هنرمندان مهمان را اضافه کنید.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  Bot,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Link as LinkIcon,
  Music2,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  User,
} from 'lucide-vue-next'
import { computed, onUnmounted, ref } from 'vue'

import type { ArtistSearchResult } from '@/services/api/ingestion/types'

import { useIngestionReviewContext } from '@/composables/useIngestionReviewContext'
import { useIngestionApi } from '@/services/api/ingestion/routes'
import { toPersianDigits } from '@/utils/persian'

const ctx = useIngestionReviewContext()
const ingestionApi = useIngestionApi()

const artistSearchQuery = ref<Record<number, string>>({})
const artistSearchResults = ref<Record<number, ArtistSearchResult[]>>({})
const artistSearching = ref<Record<number, boolean>>({})
const selectedArtistId = ref<Record<number, string | undefined>>({})
const artistSearchTimers: Record<number, ReturnType<typeof setTimeout>> = {}
const artistSearchSeq: Record<number, number> = {}

const artistMbid = computed(() => ctx.enrichment.value?.musicbrainz?.artistMbid || '')
const lastfmArtistImageUrl = computed(() => ctx.enrichment.value?.lastfm?.artistImageUrl || '')
const mlArtistImageUrl = computed(() => ctx.enrichment.value?.ml?.artistImageUrl || '')
const spotifyArtistImageUrl = computed(() => ctx.enrichment.value?.spotify?.artistImageUrl || '')

function applyArtistMbid(index: number, mbid: string) {
  const artist = ctx.finalMetadata.artists[index]
  if (!artist) return
  artist.musicbrainzMbid = mbid
  ctx.hasUnsavedChanges.value = true
}

function clearTimer(index: number) {
  if (artistSearchTimers[index]) {
    clearTimeout(artistSearchTimers[index])
    delete artistSearchTimers[index]
  }
}

function hideBrokenImage(event: Event) {
  const target = event.target as HTMLImageElement | null
  if (target) target.style.display = 'none'
}

function isCustomImage(url?: string): boolean {
  if (!url) return false
  return ![lastfmArtistImageUrl.value, mlArtistImageUrl.value, spotifyArtistImageUrl.value].includes(
    url,
  )
}

function moveArtist(fromIndex: number, direction: -1 | 1) {
  const toIndex = fromIndex + direction
  if (toIndex < 1 || toIndex >= ctx.finalMetadata.artists.length) return
  clearTimer(fromIndex)
  clearTimer(toIndex)
  swapRecordEntries(artistSearchQuery.value, fromIndex, toIndex)
  swapRecordEntries(artistSearchResults.value, fromIndex, toIndex)
  swapRecordEntries(artistSearching.value, fromIndex, toIndex)
  swapRecordEntries(selectedArtistId.value, fromIndex, toIndex)
  ctx.moveFeaturedArtist(fromIndex, direction)
}

function onArtistSearchUpdate(index: number, value: string | undefined) {
  if (value === undefined) return
  artistSearchQuery.value[index] = value
  clearTimer(index)

  const q = value.trim()
  if (q.length < 2) {
    artistSearchResults.value[index] = []
    artistSearching.value[index] = false
    return
  }

  const seq = (artistSearchSeq[index] ?? 0) + 1
  artistSearchSeq[index] = seq
  artistSearchTimers[index] = setTimeout(async () => {
    artistSearching.value[index] = true
    try {
      const res = await ingestionApi.searchArtists(q)
      if (artistSearchSeq[index] !== seq) return
      artistSearchResults.value[index] = Array.isArray(res) ? res : []
    } catch (err) {
      if (artistSearchSeq[index] !== seq) return
      console.error('Artist search failed:', err)
      artistSearchResults.value[index] = []
    } finally {
      if (artistSearchSeq[index] === seq) {
        artistSearching.value[index] = false
      }
    }
  }, 300)
}

function removeArtist(index: number) {
  if (index === 0) return
  clearTimer(index)
  shiftRecordAfterRemoval(artistSearchQuery.value, index)
  shiftRecordAfterRemoval(artistSearchResults.value, index)
  shiftRecordAfterRemoval(artistSearching.value, index)
  shiftRecordAfterRemoval(selectedArtistId.value, index)
  ctx.removeFeaturedArtist(index)
}

function selectArtist(a: ArtistSearchResult, index: number) {
  selectedArtistId.value[index] = a.id
  ctx.selectExistingArtist(a, index)
}

function setArtistAction(index: number, action: 'create' | 'link') {
  const artist = ctx.finalMetadata.artists[index]
  if (!artist) return
  artist.action = action
  if (action === 'create') {
    artist.existingId = undefined
    selectedArtistId.value[index] = undefined
  }
  ctx.hasUnsavedChanges.value = true
}

function setArtistImage(index: number, url: string) {
  const artist = ctx.finalMetadata.artists[index]
  if (!artist || !url) return
  artist.imageUrl = url
  ctx.hasUnsavedChanges.value = true
}

function shiftRecordAfterRemoval<T>(record: Record<number, T>, removedIndex: number) {
  const maxKey = Math.max(-1, ...Object.keys(record).map(Number))
  delete record[removedIndex]
  for (let i = removedIndex + 1; i <= maxKey; i++) {
    if (i in record) {
      record[i - 1] = record[i]!
      delete record[i]
    }
  }
}

function swapRecordEntries<T>(record: Record<number, T>, a: number, b: number) {
  const hasA = a in record
  const hasB = b in record
  const valA = record[a]
  const valB = record[b]
  if (hasB) record[a] = valB!
  else delete record[a]
  if (hasA) record[b] = valA!
  else delete record[b]
}

function updateArtistField(index: number, field: 'bio' | 'country' | 'imageUrl' | 'name', value: string | undefined) {
  const artist = ctx.finalMetadata.artists[index]
  if (!artist || value === undefined) return
  artist[field] = value
  ctx.hasUnsavedChanges.value = true
}

onUnmounted(() => {
  for (const key of Object.keys(artistSearchTimers)) {
    clearTimer(Number(key))
  }
})
</script>
