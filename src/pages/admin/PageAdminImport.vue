<template>
  <div class="mx-auto w-full max-w-5xl px-3 py-5 sm:px-4 md:px-6 lg:px-8 lg:py-6" dir="rtl">
    <AdminSectionHeader
      description="قطعات را از Spotify، Deezer، MusicBrainz، Last.fm یا کاتالوگ داخلی جستجو و به صف ورود موسیقی اضافه کنید."
      eyebrow="ورود از اینترنت"
      title="ورود قطعه از اینترنت"
    />

    <div class="mt-6">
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
import { Cloud, Info, Loader2, Music, Search, Youtube } from 'lucide-vue-next'
import { useToast } from 'primevue/usetoast'
import { onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import type { SearchResult } from '@/services/api/importcmd'

import { AdminEmptyState, AdminSectionHeader } from '@/components/admin'
import { useImportApi } from '@/services/api/importcmd'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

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
let progressTimer: null | ReturnType<typeof setInterval> = null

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
    const msg =
      typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : ''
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
    const msg =
      typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : ''
    searchError.value = msg || 'جستجو با خطا مواجه شد.'
  } finally {
    searching.value = false
  }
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
