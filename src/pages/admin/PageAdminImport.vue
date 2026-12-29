<template>
  <div class="mx-auto w-full max-w-5xl px-3 py-5 sm:px-4 md:px-6 lg:px-8 lg:py-6" dir="rtl">
    <AdminSectionHeader
      description="متادیتای قطعات و پلی‌لیست‌های اسپاتیفای را وارد صف بررسی کنید یا قطعات را از منابع دیگر جستجو کنید."
      eyebrow="ورود از اینترنت"
      title="ورود قطعه از اینترنت"
    >
      <template #actions>
        <Button
          class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-10! rounded-xl! px-3.5! motion-reduce:transition-none"
          icon="pi pi-users"
          label="دیسکوگرافی هنرمند"
          outlined
          severity="secondary"
          size="small"
          type="button"
          @click="router.push('/admin/import/artist')"
        />
      </template>
    </AdminSectionHeader>

    <!-- Spotify Metadata Import Card -->
    <section
      aria-labelledby="spotify-metadata-heading"
      class="glass-panel border-border-subtle relative mt-6 overflow-hidden rounded-2xl border p-4 sm:p-5"
    >
      <div class="bg-success/70 absolute inset-x-0 top-0 h-0.5" aria-hidden="true" />

      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex min-w-0 items-start gap-3">
          <div
            class="bg-success-subtle text-success flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          >
            <ListMusic aria-hidden="true" class="h-5 w-5" />
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h2
                id="spotify-metadata-heading"
                class="text-primary text-base font-semibold"
              >
                وارد کردن از اسپاتیفای (متادیتا)
              </h2>
              <span
                class="bg-success-subtle text-success shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
              >
                پلی‌لیست یا قطعه
              </span>
            </div>
            <p class="text-secondary mt-1 text-xs leading-relaxed">
              پیوند قطعه یا پلی‌لیست اسپاتیفای را بچسبانید تا اطلاعات قطعات مستقیماً وارد صف بررسی شود.
            </p>
          </div>
        </div>
      </div>

      <!-- Calm helper note -->
      <div
        class="border-border-subtle bg-surface-1/70 mt-4 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5"
      >
        <Info aria-hidden="true" class="text-accent mt-0.5 h-4 w-4 shrink-0" />
        <p class="text-secondary text-xs leading-relaxed">
          تنها متادیتا (عنوان، هنرمند، آلبوم، کاور و <span dir="ltr">ISRC</span>) به صف بررسی اضافه می‌شود تا در مرحله بعد فایل صوتی مجاز را روی <span dir="ltr">Vercel</span> ضمیمه و منتشر کنید.
        </p>
      </div>

      <form class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end" @submit.prevent="doSpotifyImport">
        <div class="min-w-0 flex-1">
          <label
            class="text-secondary mb-1.5 block text-xs font-medium"
            for="spotify-metadata-url"
          >
            پیوند قطعه یا پلی‌لیست اسپاتیفای
          </label>
          <IconField class="w-full">
            <InputIcon>
              <Link2 aria-hidden="true" class="h-4 w-4" />
            </InputIcon>
            <InputText
              id="spotify-metadata-url"
              v-model="spotifyUrl"
              :disabled="spotifyImporting"
              class="min-h-11 w-full"
              dir="ltr"
              placeholder="https://open.spotify.com/playlist/... یا .../track/..."
              type="url"
            />
          </IconField>
        </div>

        <div class="w-full shrink-0 sm:w-36">
          <label
            class="text-secondary mb-1.5 block text-xs font-medium"
            for="spotify-metadata-limit"
          >
            سقف تعداد
            <span v-if="isSpotifyTrackUrl" class="text-tertiary font-normal">(پلی‌لیست)</span>
          </label>
          <Select
            v-model="spotifyLimit"
            :disabled="spotifyImporting || isSpotifyTrackUrl"
            :options="spotifyLimitOptions"
            aria-label="سقف تعداد قطعات پلی‌لیست"
            class="min-h-11 w-full"
            input-id="spotify-metadata-limit"
            option-label="label"
            option-value="value"
          />
        </div>

        <Button
          :disabled="!spotifyUrl.trim() || spotifyImporting"
          :loading="spotifyImporting"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! w-full shrink-0! rounded-xl! border-0! px-5! font-semibold! sm:w-auto! motion-reduce:transition-none"
          icon="pi pi-download"
          label="وارد کردن متادیتا"
          type="submit"
        />
      </form>

      <div
        v-if="spotifyImporting"
        class="border-border-subtle bg-surface-1/60 mt-4 flex items-center gap-3 rounded-xl border px-4 py-3"
        role="status"
      >
        <Loader2
          aria-hidden="true"
          class="text-accent h-4.5 w-4.5 shrink-0 animate-spin motion-reduce:animate-none"
        />
        <p class="text-secondary text-xs leading-relaxed">
          در حال دریافت متادیتا از اسپاتیفای و ثبت موارد در صف بررسی…
        </p>
      </div>

      <Message
        v-if="spotifyError"
        :closable="false"
        class="mt-4"
        severity="error"
      >
        {{ spotifyError }}
      </Message>

      <!-- Import Summary -->
      <div
        v-if="spotifyResult && !spotifyImporting"
        class="border-border-subtle mt-5 border-t pt-4"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex min-w-0 flex-wrap items-center gap-2">
            <CheckCircle2 aria-hidden="true" class="text-success h-4.5 w-4.5 shrink-0" />
            <h3 class="text-primary text-sm font-semibold">
              نتیجه وارد کردن متادیتا
            </h3>
            <span
              class="bg-surface-active text-secondary rounded-full px-2.5 py-0.5 text-[11px] font-medium"
            >
              {{ spotifyResult.kind === 'playlist' ? 'پلی‌لیست' : 'قطعه تکی' }}
            </span>
            <span
              v-if="spotifyResult.name"
              class="text-secondary truncate text-xs font-medium"
              dir="auto"
            >
              «{{ spotifyResult.name }}»
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <Button
              class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-10! rounded-xl! border-0! px-4! font-semibold! motion-reduce:transition-none"
              icon="pi pi-arrow-left"
              label="باز کردن صف بررسی"
              size="small"
              type="button"
              @click="goToReviewQueue"
            />
            <Button
              class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-10! rounded-xl! px-3! motion-reduce:transition-none"
              label="پاک کردن"
              severity="secondary"
              size="small"
              text
              type="button"
              @click="clearSpotifyResult"
            />
          </div>
        </div>

        <!-- Crisp KPI summary -->
        <div class="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div class="border-border-subtle bg-surface-1/80 rounded-xl border p-3">
            <p class="text-tertiary text-[11px]">تعداد کل</p>
            <p class="text-primary mt-1 text-lg font-bold tabular-nums">
              {{ toPersianDigits(spotifyResult.total) }}
            </p>
          </div>
          <div class="border-success/20 bg-success-subtle rounded-xl border p-3">
            <p class="text-success/90 text-[11px]">اضافه شده به صف بررسی</p>
            <p class="text-success mt-1 text-lg font-bold tabular-nums">
              {{ toPersianDigits(spotifyResult.created) }}
            </p>
          </div>
          <div class="border-warning/20 bg-warning-subtle rounded-xl border p-3">
            <p class="text-warning/90 text-[11px]">تکراری و رد شده</p>
            <p class="text-warning mt-1 text-lg font-bold tabular-nums">
              {{ toPersianDigits(spotifyResult.skipped_duplicates) }}
            </p>
          </div>
          <div
            class="rounded-xl border p-3"
            :class="
              spotifyResult.failed > 0
                ? 'border-danger/20 bg-danger-subtle'
                : 'border-border-subtle bg-surface-1/80'
            "
          >
            <p
              class="text-[11px]"
              :class="spotifyResult.failed > 0 ? 'text-danger/90' : 'text-tertiary'"
            >
              خطا
            </p>
            <p
              class="mt-1 text-lg font-bold tabular-nums"
              :class="spotifyResult.failed > 0 ? 'text-danger' : 'text-primary'"
            >
              {{ toPersianDigits(spotifyResult.failed) }}
            </p>
          </div>
        </div>

        <!-- Imported / skipped items list -->
        <div v-if="spotifyResult.drafts.length > 0" class="mt-4">
          <p class="text-tertiary mb-2 text-xs font-medium tabular-nums">
            فهرست موارد ({{ toPersianDigits(spotifyResult.drafts.length) }})
          </p>
          <ul class="max-h-72 space-y-2 overflow-y-auto pe-1">
            <li
              v-for="(draft, idx) in spotifyResult.drafts"
              :key="spotifyDraftKey(draft, idx)"
              class="border-border-subtle bg-surface-1/70 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5"
            >
              <div class="min-w-0 flex-1">
                <p class="text-primary truncate text-sm font-medium" dir="auto">
                  {{ draft.title || 'بدون عنوان' }}
                </p>
                <p class="text-secondary truncate text-xs" dir="auto">
                  {{ draft.artist || 'هنرمند نامشخص' }}
                </p>
                <p v-if="draft.error" class="text-danger mt-0.5 text-[11px]" dir="auto">
                  {{ draft.error }}
                </p>
              </div>

              <div class="flex shrink-0 items-center gap-2">
                <span
                  class="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                  :class="spotifyDraftStatus(draft).className"
                >
                  {{ spotifyDraftStatus(draft).label }}
                </span>
                <RouterLink
                  v-if="draft.id && !draft.duplicate && !draft.error"
                  :to="{ name: 'admin.ingestion.review', params: { id: draft.id } }"
                  class="text-accent hover:text-accent-hover text-xs font-medium transition-colors motion-reduce:transition-none"
                >
                  بررسی
                </RouterLink>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- Classic single-track search -->
    <div class="border-border-subtle mt-8 border-t pt-6">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-primary text-base font-semibold">جستجوی تکی در منابع دیگر</h2>
          <p class="text-tertiary mt-0.5 text-xs">
            جستجو در <span dir="ltr">Spotify</span>، <span dir="ltr">Deezer</span>،
            <span dir="ltr">MusicBrainz</span>، <span dir="ltr">Last.fm</span> یا کاتالوگ داخلی
          </p>
        </div>
      </div>

      <div class="flex flex-col gap-2.5 sm:flex-row sm:gap-3">
        <IconField class="min-w-0 flex-1">
          <InputIcon>
            <Search aria-hidden="true" class="h-4 w-4" />
          </InputIcon>
          <InputText
            v-model="query"
            aria-label="جستجوی قطعه یا پیوند مستقیم"
            class="min-h-11 w-full"
            dir="auto"
            placeholder="نام قطعه یا پیوند YouTube / SoundCloud را وارد کنید…"
            @keydown.enter="doSearch"
          />
        </IconField>
        <Button
          :disabled="!query.trim()"
          :loading="searching"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! shrink-0! rounded-xl! border-0! px-5! motion-reduce:transition-none"
          icon="pi pi-search"
          label="جستجو"
          type="button"
          @click="doSearch"
        />
      </div>
    </div>

    <div v-if="searching" class="mt-12 text-center">
      <Loader2
        aria-hidden="true"
        class="text-tertiary mx-auto h-8 w-8 animate-spin motion-reduce:animate-none"
      />
      <p class="text-secondary mt-3 text-sm leading-relaxed">
        در حال جستجو در <span dir="ltr">Spotify</span>، <span dir="ltr">Deezer</span>،
        <span dir="ltr">MusicBrainz</span>، <span dir="ltr">Last.fm</span> و کاتالوگ داخلی…
      </p>
    </div>

    <div v-else-if="searchError" class="mt-6">
      <Message :closable="false" severity="error">{{ searchError }}</Message>
    </div>

    <!-- No-source error (shows alongside results, not replacing them) -->
    <div v-if="importError && !searching && !importJobId" class="mt-6">
      <div class="border-warning/25 bg-warning-subtle rounded-2xl border p-4 sm:p-5">
        <div class="flex items-start gap-3">
          <div
            class="bg-warning/15 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          >
            <Info aria-hidden="true" class="text-warning h-4.5 w-4.5" />
          </div>
          <div class="min-w-0 flex-1">
            <h3 class="text-warning text-sm font-semibold">منبع قابل دانلودی یافت نشد</h3>
            <p class="text-secondary mt-1 text-xs leading-relaxed">
              نسخه قابل دانلود این قطعه پیدا نشد. می‌توانید از این روش‌ها استفاده کنید:
            </p>
            <ul class="text-secondary mt-2.5 space-y-1.5 text-xs">
              <li class="flex items-center gap-2">
                <Youtube aria-hidden="true" class="text-danger h-3.5 w-3.5 shrink-0" />
                پیوند مستقیم <span dir="ltr">YouTube</span> را در کادر جستجو وارد کنید.
              </li>
              <li class="flex items-center gap-2">
                <Cloud aria-hidden="true" class="text-warning h-3.5 w-3.5 shrink-0" />
                پیوند مستقیم <span dir="ltr">SoundCloud</span> را در کادر جستجو وارد کنید.
              </li>
              <li class="flex items-center gap-2">
                <Search aria-hidden="true" class="text-tertiary h-3.5 w-3.5 shrink-0" />
                عبارت جستجو را تغییر دهید یا املای نام اثر را بررسی کنید.
              </li>
            </ul>
            <Button
              class="text-secondary! hover:bg-surface-hover! hover:text-primary! mt-3! min-h-11! rounded-xl! px-3.5! motion-reduce:transition-none"
              label="بستن"
              severity="secondary"
              size="small"
              text
              type="button"
              @click="importError = ''"
            />
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="importJobId" class="mt-6">
      <div class="glass-panel border-border-subtle rounded-2xl border p-6 text-center">
        <Loader2
          aria-hidden="true"
          class="text-accent mx-auto h-8 w-8 animate-spin motion-reduce:animate-none"
        />
        <p class="text-primary mt-3 text-sm font-semibold">در حال ورود قطعه…</p>
        <p class="text-tertiary mt-1 text-xs">{{ importStage }}</p>
        <div class="bg-surface-active mx-auto mt-4 h-2 w-full max-w-md overflow-hidden rounded-full">
          <div
            class="bg-accent h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
            :style="{ width: `${importProgress}%` }"
          />
        </div>
        <p class="text-tertiary mt-2 text-xs tabular-nums">
          {{ toPersianDigits(importProgress) }}٪
        </p>
      </div>
    </div>

    <div v-else-if="results.length > 0" class="mt-6 space-y-3">
      <p class="text-tertiary text-sm tabular-nums">
        {{ toPersianDigits(results.length) }} نتیجه
      </p>

      <article
        v-for="r in results"
        :key="resultKey(r)"
        class="glass-panel hover-lift border-border-subtle hover:border-border-hover flex flex-col gap-3.5 rounded-2xl border p-4 transition-colors sm:flex-row sm:items-center motion-reduce:transition-none"
      >
        <div class="flex min-w-0 flex-1 items-center gap-3.5">
          <img
            v-if="r.thumbnail"
            :src="r.thumbnail"
            :alt="r.title"
            class="h-16 w-16 shrink-0 rounded-xl object-cover"
          />
          <div
            v-else
            class="bg-surface-2 flex h-16 w-16 shrink-0 items-center justify-center rounded-xl"
          >
            <Music aria-hidden="true" class="text-tertiary h-6 w-6" />
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <p class="text-primary truncate text-sm font-semibold">{{ r.title }}</p>
              <span
                class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase"
                :class="sourceBadge(r.source)"
                dir="ltr"
              >
                {{ sourceDisplayLabel(r.source) }}
              </span>
              <span
                v-if="r.score && r.score > 0"
                class="text-tertiary shrink-0 text-[11px] tabular-nums"
              >
                {{ toPersianDigits((r.score * 100).toFixed(0)) }}٪
              </span>
            </div>
            <p class="text-secondary mt-0.5 truncate text-xs">{{ r.artist }}</p>
            <p class="text-tertiary mt-0.5 text-xs tabular-nums">
              {{ formatTimePersian(r.duration) }}
              <template v-if="r.isrc">
                &bull; <span dir="ltr">ISRC: {{ r.isrc }}</span>
              </template>
            </p>
          </div>
        </div>

        <Button
          :disabled="!!importingKey && importingKey !== resultKey(r)"
          :icon="importingKey === resultKey(r) ? 'pi pi-spin pi-spinner' : 'pi pi-download'"
          :label="importingKey === resultKey(r) ? 'در حال ورود…' : 'ورود قطعه'"
          :loading="importingKey === resultKey(r)"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! w-full shrink-0! rounded-xl! border-0! px-4! sm:w-auto! motion-reduce:transition-none"
          size="small"
          type="button"
          @click="doImport(r)"
        />
      </article>
    </div>

    <AdminEmptyState
      v-else-if="searched"
      class="mt-8"
      description="نتیجه‌ای یافت نشد؛ عبارت جستجوی دیگری را امتحان کنید."
      icon="pi pi-search"
      title="نتیجه‌ای پیدا نشد"
    />

    <AdminEmptyState
      v-else
      class="mt-8"
      description="برای شروع، نام قطعه یا هنرمند را در کادر بالا جستجو کنید."
      icon="pi pi-cloud-download"
      title="آماده جستجو"
    />
  </div>
</template>

<script setup lang="ts">
import {
  CheckCircle2,
  Cloud,
  Info,
  Link2,
  ListMusic,
  Loader2,
  Music,
  Search,
  Youtube,
} from 'lucide-vue-next'
import Select from 'primevue/select'
import { useToast } from 'primevue/usetoast'
import { computed, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import type {
  SearchResult,
  SpotifyMetadataDraft,
  SpotifyMetadataImportResponse,
} from '@/services/api/importcmd'

import { AdminEmptyState, AdminSectionHeader } from '@/components/admin'
import { useImportApi } from '@/services/api/importcmd'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

const SPOTIFY_TRACK_PATTERN =
  /^(?:https?:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?track\/[a-zA-Z0-9]+|spotify:track:[a-zA-Z0-9]+)/i
const SPOTIFY_URL_PATTERN =
  /^(?:https?:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:track|playlist)\/[a-zA-Z0-9]+|spotify:(?:track|playlist):[a-zA-Z0-9]+)/i

const spotifyLimitOptions = [
  { label: `${toPersianDigits(10)} قطعه`, value: 10 },
  { label: `${toPersianDigits(25)} قطعه`, value: 25 },
  { label: `${toPersianDigits(50)} قطعه`, value: 50 },
  { label: `${toPersianDigits(100)} قطعه`, value: 100 },
]

const router = useRouter()
const toast = useToast()
const importApi = useImportApi()

const importError = ref('')
const importJobId = ref('')
const importProgress = ref(0)
const importStage = ref('')
const importingKey = ref('')
const query = ref('')
const results = ref<SearchResult[]>([])
const searched = ref(false)
const searchError = ref('')
const searching = ref(false)
const spotifyError = ref('')
const spotifyImporting = ref(false)
const spotifyLimit = ref(25)
const spotifyResult = ref<null | SpotifyMetadataImportResponse>(null)
const spotifyUrl = ref('')
let progressTimer: null | ReturnType<typeof setInterval> = null

const isSpotifyTrackUrl = computed(() => SPOTIFY_TRACK_PATTERN.test(spotifyUrl.value.trim()))

function clearSpotifyResult() {
  spotifyError.value = ''
  spotifyResult.value = null
}

async function doImport(r: SearchResult) {
  const key = resultKey(r)
  importingKey.value = key
  importError.value = ''
  try {
    const res = await importApi.importTrack(r)
    if (res.warning) {
      toast.add({
        detail: res.warning,
        life: 6000,
        severity: 'warn',
        summary: 'هشدار در یافتن منبع',
      })
    }
    if (res.jobId) {
      importJobId.value = res.jobId
      importProgress.value = 0
      importStage.value = stageLabel('queued')
      startProgressPolling(res.jobId)
      toast.add({
        detail: 'قطعه به صف ورود موسیقی اضافه شد.',
        life: 3000,
        severity: 'info',
        summary: 'در صف ورود',
      })
    } else if (res.draftId) {
      toast.add({
        detail: `${res.title || r.title} به بخش پیش‌نویس‌ها اضافه شد.`,
        life: 4000,
        severity: 'success',
        summary: 'ورود کامل شد',
      })
      router.push({ name: 'admin.ingestion.review', params: { id: res.draftId } })
    }
  } catch (err: unknown) {
    const msg = extractErrorMessage(err)
    const isNoSourceError =
      /could not find.*downloadable|no downloadable source|no suitable source|unable to find.*source/i.test(
        msg,
      )
    if (isNoSourceError) {
      importError.value = msg
    } else {
      toast.add({
        detail: msg || 'ورود قطعه با خطا مواجه شد.',
        life: 5000,
        severity: 'error',
        summary: 'خطا در ورود',
      })
    }
  } finally {
    importingKey.value = ''
  }
}

async function doSearch() {
  const q = query.value.trim()
  if (!q) return

  searching.value = true
  searchError.value = ''
  results.value = []
  searched.value = false

  try {
    results.value = await importApi.search(q)
    searched.value = true
  } catch (err: unknown) {
    searchError.value = extractErrorMessage(err) || 'جستجو با خطا مواجه شد.'
  } finally {
    searching.value = false
  }
}

async function doSpotifyImport() {
  const url = spotifyUrl.value.trim()
  spotifyError.value = ''
  spotifyResult.value = null

  if (!url || !SPOTIFY_URL_PATTERN.test(url)) {
    spotifyError.value =
      'لطفاً یک پیوند معتبر قطعه یا پلی‌لیست اسپاتیفای (track یا playlist) وارد کنید.'
    return
  }

  spotifyImporting.value = true
  try {
    const payload = isSpotifyTrackUrl.value ? { url } : { limit: spotifyLimit.value, url }
    const res = await importApi.importSpotifyMetadata(payload)
    spotifyResult.value = res
    toast.add({
      detail: `${toPersianDigits(res.created)} مورد به صف بررسی اضافه شد.`,
      life: 4500,
      severity: res.created > 0 ? 'success' : 'info',
      summary: 'وارد کردن متادیتا انجام شد',
    })
  } catch (err: unknown) {
    spotifyError.value =
      extractErrorMessage(err) || 'دریافت متادیتا از اسپاتیفای با خطا مواجه شد.'
  } finally {
    spotifyImporting.value = false
  }
}

function extractErrorMessage(err: unknown): string {
  return typeof err === 'object' && err !== null && 'message' in err
    ? String((err as { message?: unknown }).message ?? '')
    : ''
}

function goToReviewQueue() {
  router.push({ path: '/admin/ingestion', query: { sort: 'review' } })
}

function resultKey(r: SearchResult): string {
  return r.url || `${r.source}:${r.artist}:${r.title}`
}

function sourceBadge(source: string): string {
  const map: Record<string, string> = {
    archiveorg: 'bg-warning-subtle text-warning',
    bandcamp: 'bg-info-subtle text-info',
    deezer: 'bg-info-subtle text-info',
    lastfm: 'bg-danger-subtle text-danger',
    local: 'bg-surface-active text-secondary',
    musicbrainz: 'bg-info-subtle text-info',
    soundcloud: 'bg-warning-subtle text-warning',
    spotify: 'bg-success-subtle text-success',
    youtube: 'bg-danger-subtle text-danger',
  }
  return map[source.toLowerCase()] || 'bg-surface-active text-secondary'
}

function sourceDisplayLabel(source: string): string {
  if (source.toLowerCase() === 'local') return 'داخلی'
  return source
}

function spotifyDraftKey(draft: SpotifyMetadataDraft, idx: number): string {
  return draft.id || `${draft.artist}:${draft.title}:${idx}`
}

function spotifyDraftStatus(draft: SpotifyMetadataDraft): { className: string; label: string } {
  if (draft.error) {
    return { className: 'bg-danger-subtle text-danger', label: 'خطا' }
  }
  if (draft.duplicate) {
    return { className: 'bg-warning-subtle text-warning', label: 'تکراری' }
  }
  const normalized = draft.status?.toLowerCase()
  if (normalized === 'error' || normalized === 'failed') {
    return { className: 'bg-danger-subtle text-danger', label: 'خطا' }
  }
  if (normalized === 'duplicate' || normalized === 'skipped') {
    return { className: 'bg-warning-subtle text-warning', label: 'تکراری' }
  }
  return { className: 'bg-success-subtle text-success', label: 'در صف بررسی' }
}

function stageLabel(stage: string): string {
  const labels: Record<string, string> = {
    complete: 'ورود کامل شد!',
    downloading: 'در حال دانلود قطعه…',
    extracting: 'در حال استخراج متادیتا…',
    failed: 'ورود ناموفق بود',
    queued: 'در انتظار در صف…',
    resolving: 'در حال جستجوی منبع قابل دانلود…',
    uploading: 'در حال بارگذاری…',
  }
  return labels[stage] || stage || 'در حال پردازش…'
}

function startProgressPolling(jobId: string) {
  stopProgressPolling()
  progressTimer = setInterval(async () => {
    try {
      const progress = await importApi.getProgress(jobId)
      importProgress.value = progress.progress
      importStage.value = stageLabel(progress.stage || progress.status)

      if (progress.status === 'complete') {
        stopProgressPolling()
        toast.add({
          detail: 'قطعه به بخش پیش‌نویس‌ها اضافه شد؛ در حال انتقال به صفحه بررسی…',
          life: 3000,
          severity: 'success',
          summary: 'ورود کامل شد',
        })
        if (progress.draftId) {
          setTimeout(() => {
            router.push({ name: 'admin.ingestion.review', params: { id: progress.draftId } })
          }, 1000)
        }
      } else if (progress.status === 'failed') {
        stopProgressPolling()
        const errorMsg = progress.error || 'خطای ناشناخته'
        const isNoSource =
          /could not find.*downloadable|no downloadable source|no suitable source|unable to find.*source/i.test(
            errorMsg,
          )
        if (isNoSource) {
          importError.value = errorMsg
          importJobId.value = ''
        } else {
          toast.add({
            detail: errorMsg,
            life: 5000,
            severity: 'error',
            summary: 'ورود ناموفق بود',
          })
          importJobId.value = ''
        }
      }
    } catch {
      stopProgressPolling()
      importJobId.value = ''
      toast.add({
        detail: 'دریافت وضعیت ورود قطعه با خطا مواجه شد.',
        life: 5000,
        severity: 'error',
        summary: 'خطای ارتباط',
      })
    }
  }, 3000)
}

function stopProgressPolling() {
  if (progressTimer) {
    clearInterval(progressTimer)
    progressTimer = null
  }
}

onUnmounted(() => {
  stopProgressPolling()
})
</script>
