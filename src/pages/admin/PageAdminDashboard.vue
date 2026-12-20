<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-3 py-5 sm:px-4 md:px-6 lg:px-8 lg:py-6">
    <AdminSectionHeader
      eyebrow="نمای کلی"
      title="داشبورد مدیریت"
      description="مرکز مدیریت محتوای کاتالوگ، رسانه‌های بارگذاری‌شده و صف دریافت موسیقی."
    >
      <template #actions>
        <Button
          type="button"
          severity="secondary"
          outlined
          :loading="loading"
          aria-label="بروزرسانی داشبورد"
          class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! min-w-11! rounded-xl! px-3.5! motion-reduce:transition-none"
          @click="fetchDashboard"
        >
          <RefreshCw
            aria-hidden="true"
            class="h-4 w-4 shrink-0"
            :class="{ 'animate-spin motion-reduce:animate-none': loading }"
          />
          <span class="hidden sm:inline">بروزرسانی</span>
        </Button>

        <RouterLink
          to="/admin/media"
          class="bg-accent text-accent-text hover:bg-accent-hover focus-visible:ring-accent/60 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none"
        >
          <Upload aria-hidden="true" class="h-4 w-4 shrink-0" />
          <span>بارگذاری رسانه</span>
        </RouterLink>
      </template>
    </AdminSectionHeader>

    <div
      v-if="failedSections.length > 0"
      role="alert"
      class="border-danger/25 bg-danger-subtle text-danger mb-6 rounded-2xl border px-4 py-3.5 text-sm sm:px-5 sm:py-4"
    >
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-3">
          <AlertTriangle aria-hidden="true" class="mt-0.5 h-4 w-4 shrink-0" />
          <div class="min-w-0">
            <p class="font-semibold">بارگذاری بخشی از اطلاعات داشبورد با خطا مواجه شد.</p>
            <p class="text-danger/85 mt-1 text-xs leading-relaxed">
              بخش‌های ناموفق: {{ failedSections.join('، ') }}
            </p>
          </div>
        </div>

        <Button
          type="button"
          severity="danger"
          text
          :loading="loading"
          class="text-danger! hover:bg-danger/15! min-h-11! shrink-0! self-start! rounded-xl! px-3.5! sm:self-center!"
          @click="fetchDashboard"
        >
          تلاش مجدد
        </Button>
      </div>
    </div>

    <!-- Catalog Stats -->
    <section
      aria-label="آمار کاتالوگ"
      class="mb-6 grid gap-3.5 sm:mb-8 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4"
    >
      <AdminStatCard
        label="آهنگ‌ها"
        :value="trackCount"
        hint="مجموع در کاتالوگ"
        icon="pi pi-play-circle"
        color="emerald"
        :loading="loading"
      />

      <AdminStatCard
        label="هنرمندان"
        :value="artistCount"
        hint="مجموع در کاتالوگ"
        icon="pi pi-users"
        color="blue"
        :loading="loading"
      />

      <AdminStatCard
        label="آلبوم‌ها"
        :value="albumCount"
        hint="مجموع در کاتالوگ"
        icon="pi pi-book"
        color="purple"
        :loading="loading"
      />

      <AdminStatCard
        label="ژانرها"
        :value="genreCount"
        hint="مجموع در کاتالوگ"
        icon="pi pi-tags"
        color="amber"
        :loading="loading"
      />
    </section>

    <!-- Ingestion Stats -->
    <section
      aria-label="آمار صف دریافت موسیقی"
      class="mb-6 grid gap-3.5 sm:mb-8 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4"
    >
      <AdminStatCard
        label="منتشرشده این ماه"
        :value="ingestionStats?.publishedThisMonth ?? 0"
        hint="آهنگ‌های منتشرشده از صف دریافت"
        icon="pi pi-check-circle"
        color="emerald"
        :loading="loading"
      />

      <AdminStatCard
        label="در انتظار بررسی"
        :value="ingestionStats?.pendingReview ?? 0"
        hint="پیش‌نویس‌های منتظر تأیید"
        icon="pi pi-eye"
        color="blue"
        :loading="loading"
      />

      <AdminStatCard
        label="کل پیش‌نویس‌ها"
        :value="ingestionStats?.totalDrafts ?? 0"
        hint="تمام موارد در صف دریافت"
        icon="pi pi-file"
        color="purple"
        :loading="loading"
      />

      <RouterLink
        to="/admin/ingestion"
        class="glass-panel hover-lift border-border-subtle hover:border-accent/30 hover:bg-accent-subtle/40 focus-visible:ring-accent/50 flex min-h-24 items-center justify-center gap-2.5 rounded-2xl border px-5 py-6 text-center transition-colors focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none"
      >
        <span class="text-primary text-sm font-semibold">ورود به صف دریافت موسیقی</span>
        <ArrowLeft aria-hidden="true" class="text-accent h-4 w-4 shrink-0" />
      </RouterLink>
    </section>

    <!-- Quick Actions -->
    <section class="mb-6 sm:mb-8">
      <CatalogQuickActions />
    </section>

    <!-- Content Panels -->
    <section class="grid gap-5 sm:gap-6 xl:grid-cols-[1.25fr_0.75fr]">
      <!-- Recent Tracks -->
      <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
        <div
          class="border-border-subtle flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-5 sm:py-4"
        >
          <div class="flex min-w-0 items-center gap-3">
            <div
              class="bg-accent-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            >
              <PlayCircle aria-hidden="true" class="text-accent h-4 w-4" />
            </div>

            <div class="min-w-0">
              <h2 class="text-primary truncate text-base font-semibold">آهنگ‌های اخیر</h2>
              <p class="text-tertiary truncate text-xs">جدیدترین موارد افزوده‌شده به کاتالوگ</p>
            </div>
          </div>

          <RouterLink
            to="/admin/tracks"
            class="text-accent hover:text-accent-hover focus-visible:ring-accent/50 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none"
          >
            <span>مشاهده همه</span>
            <ArrowLeft aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
          </RouterLink>
        </div>

        <div v-if="loading" class="divide-border-subtle divide-y">
          <div
            v-for="i in 5"
            :key="i"
            class="flex items-center gap-3 px-4 py-3.5 sm:px-5 sm:py-4"
          >
            <div
              class="bg-surface-active h-11 w-11 shrink-0 animate-pulse rounded-xl motion-reduce:animate-none"
            />
            <div
              class="bg-surface-active h-10 w-10 shrink-0 animate-pulse rounded-lg motion-reduce:animate-none"
            />
            <div class="min-w-0 flex-1 space-y-2">
              <div
                class="bg-surface-active h-3.5 w-32 animate-pulse rounded motion-reduce:animate-none"
              />
              <div
                class="bg-surface-hover h-3 w-48 max-w-full animate-pulse rounded motion-reduce:animate-none"
              />
            </div>
            <div
              class="bg-surface-hover h-3.5 w-10 shrink-0 animate-pulse rounded motion-reduce:animate-none"
            />
          </div>
        </div>

        <AdminEmptyState
          v-else-if="recentTracks.length === 0"
          icon="pi pi-play-circle"
          title="هنوز آهنگی ثبت نشده است"
          description="با بارگذاری فایل صوتی از بخش رسانه یا صف دریافت، نخستین آهنگ خود را اضافه کنید."
        >
          <template #action>
            <RouterLink
              to="/admin/media"
              class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors motion-reduce:transition-none"
            >
              <Upload aria-hidden="true" class="h-4 w-4" />
              <span>بارگذاری رسانه</span>
            </RouterLink>
          </template>
        </AdminEmptyState>

        <div v-else class="divide-border-subtle divide-y">
          <div
            v-for="(track, i) in recentTracks"
            :key="track.id ?? i"
            class="hover:bg-surface-hover group flex items-center gap-2.5 px-3 py-2.5 transition-colors sm:gap-3 sm:px-5 sm:py-3 motion-reduce:transition-none"
          >
            <button
              type="button"
              class="text-tertiary hover:bg-accent-subtle hover:text-accent focus-visible:ring-accent/50 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-40 motion-reduce:transition-none"
              :disabled="loadingTrackId === String(track.id)"
              :aria-label="
                isTrackPlaying(track) && player.isPlaying.value
                  ? `توقف ${track.title || 'آهنگ بدون عنوان'}`
                  : `پخش ${track.title || 'آهنگ بدون عنوان'}`
              "
              :title="isTrackPlaying(track) && player.isPlaying.value ? 'در حال پخش' : 'پخش آهنگ'"
              @click.stop="handlePlayTrack(track)"
            >
              <Loader2
                v-if="loadingTrackId === String(track.id)"
                aria-hidden="true"
                class="h-4 w-4 animate-spin motion-reduce:animate-none"
              />
              <Pause
                v-else-if="isTrackPlaying(track) && player.isPlaying.value"
                aria-hidden="true"
                class="text-accent h-4 w-4"
              />
              <Play v-else aria-hidden="true" class="h-4 w-4" />
            </button>

            <span
              class="text-tertiary hidden w-5 shrink-0 text-center text-xs tabular-nums sm:inline-block"
            >
              {{ toPersianDigits(i + 1) }}
            </span>

            <div
              class="border-border-subtle bg-surface-hover h-10 w-10 shrink-0 overflow-hidden rounded-lg border"
            >
              <img
                v-if="track.cover_url && !failedCoverIds.has(String(track.id))"
                :src="track.cover_url"
                :alt="track.title || 'کاور آهنگ'"
                class="h-full w-full object-cover"
                loading="lazy"
                @error="markCoverFailed(String(track.id))"
              />

              <div v-else class="flex h-full w-full items-center justify-center">
                <Music aria-hidden="true" class="text-tertiary h-4 w-4" />
              </div>
            </div>

            <div class="min-w-0 flex-1 text-start">
              <p class="text-primary truncate text-sm font-medium">
                {{ track.title || 'آهنگ بدون عنوان' }}
              </p>

              <p class="text-tertiary truncate text-xs">
                {{ track.artist_name || 'هنرمند ناشناس' }}
              </p>
            </div>

            <span class="text-tertiary shrink-0 text-xs tabular-nums">
              {{ formatTimePersian(track.duration_seconds) }}
            </span>
          </div>
        </div>
      </div>

      <!-- Secondary column -->
      <div class="space-y-5 sm:space-y-6">
        <!-- Getting Started -->
        <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
          <div class="border-border-subtle border-b px-4 py-3.5 sm:px-5 sm:py-4">
            <div class="flex items-center gap-3">
              <div
                class="bg-info-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              >
                <Info aria-hidden="true" class="text-info h-4 w-4" />
              </div>

              <h2 class="text-primary text-base font-semibold">راهنمای راه‌اندازی</h2>
            </div>
          </div>

          <div class="p-4 sm:p-5">
            <ul class="space-y-3.5">
              <li v-for="(tip, i) in tips" :key="tip.label" class="flex items-start gap-3">
                <div
                  class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums"
                  :class="
                    tip.done
                      ? 'bg-accent-subtle text-accent'
                      : 'bg-surface-active text-tertiary'
                  "
                >
                  <Check v-if="tip.done" aria-hidden="true" class="h-3.5 w-3.5" />
                  <span v-else>{{ toPersianDigits(i + 1) }}</span>
                </div>

                <div class="min-w-0 text-start">
                  <p
                    class="text-primary text-sm font-medium"
                    :class="{ 'line-through opacity-55': tip.done }"
                  >
                    {{ tip.label }}
                  </p>

                  <p class="text-tertiary mt-0.5 text-xs leading-relaxed">
                    {{ tip.description }}
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </div>

        <!-- System Health -->
        <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
          <div class="border-border-subtle border-b px-4 py-3.5 sm:px-5 sm:py-4">
            <div class="flex items-center gap-3">
              <div
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                :class="failedSections.length > 0 ? 'bg-danger-subtle' : 'bg-success-subtle'"
              >
                <Server
                  aria-hidden="true"
                  class="h-4 w-4"
                  :class="failedSections.length > 0 ? 'text-danger' : 'text-success'"
                />
              </div>

              <h2 class="text-primary text-base font-semibold">وضعیت سامانه</h2>
            </div>
          </div>

          <div class="divide-border-subtle divide-y">
            <div class="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
              <span class="text-secondary text-sm">
                وضعیت <span dir="ltr">API</span>
              </span>

              <div v-if="failedSections.length > 0" class="flex items-center gap-1.5">
                <span class="bg-danger h-2 w-2 rounded-full" aria-hidden="true" />
                <span class="text-danger text-xs font-medium">خطای جزئی</span>
              </div>

              <div v-else class="flex items-center gap-1.5">
                <span class="bg-success h-2 w-2 rounded-full" aria-hidden="true" />
                <span class="text-success text-xs font-medium">آنلاین</span>
              </div>
            </div>

            <div class="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
              <span class="text-secondary text-sm">مجموع داده‌های کاتالوگ</span>

              <span class="text-primary text-xs font-medium tabular-nums">
                {{ formatNumberFa(totalEntityCount) }} موجودیت
              </span>
            </div>

            <div class="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
              <span class="text-secondary text-sm">صف دریافت فعال</span>

              <span class="text-primary text-xs font-medium tabular-nums">
                {{ formatNumberFa(ingestionStats?.pendingReview ?? 0) }} در انتظار
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Info,
  Loader2,
  Music,
  Pause,
  Play,
  PlayCircle,
  RefreshCw,
  Server,
  Upload,
} from 'lucide-vue-next'
import Button from 'primevue/button'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'

import type { IngestionStats } from '@/services/api/ingestion/types'

import AdminEmptyState from '@/components/admin/AdminEmptyState.vue'
import AdminSectionHeader from '@/components/admin/AdminSectionHeader.vue'
import AdminStatCard from '@/components/admin/AdminStatCard.vue'
import CatalogQuickActions from '@/components/admin/CatalogQuickActions.vue'
import { usePlayer } from '@/composables/player'
import { client } from '@/composables/useRequest'
import { buildPlaybackTrack } from '@/factories/playbackTrack'
import { type Track, useTracksApi } from '@/services/api/catalog/tracks'
import { useIngestionApi } from '@/services/api/ingestion/routes'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

interface DashboardStatsResponse {
  album_count: number
  artist_count: number
  genre_count: number
  track_count: number
}

const { adminGetTracks } = useTracksApi()
const ingestionApi = useIngestionApi()
const player = usePlayer()
const toast = useToast()

const loading = ref(false)
const loadingTrackId = ref<null | string>(null)
const failedSections = ref<string[]>([])
const failedCoverIds = ref<Set<string>>(new Set())

const tracks = ref<Track[]>([])
const ingestionStats = ref<IngestionStats | null>(null)
const stats = ref<DashboardStatsResponse | null>(null)

const trackCount = computed(() => stats.value?.track_count ?? tracks.value.length)
const artistCount = computed(() => stats.value?.artist_count ?? 0)
const albumCount = computed(() => stats.value?.album_count ?? 0)
const genreCount = computed(() => stats.value?.genre_count ?? 0)

const totalEntityCount = computed(() => {
  return trackCount.value + artistCount.value + albumCount.value + genreCount.value
})

const recentTracks = computed(() => tracks.value.slice(0, 8))

const tips = computed(() => [
  {
    description: 'از بخش بارگذاری رسانه یا صف دریافت برای افزودن فایل صوتی استفاده کنید.',
    done: trackCount.value > 0,
    label: 'بارگذاری فایل‌های صوتی',
  },
  {
    description: 'پروفایل هنرمندان را برای دسته‌بندی بهتر آثار ایجاد کنید.',
    done: artistCount.value > 0,
    label: 'افزودن هنرمندان',
  },
  {
    description: 'آهنگ‌ها را در مجموعه آلبوم‌ها گروه‌بندی کنید.',
    done: albumCount.value > 0,
    label: 'سازمان‌دهی آلبوم‌ها',
  },
  {
    description: 'برچسب ژانر اضافه کنید تا کشف موسیقی دقیق‌تر شود.',
    done: genreCount.value > 0,
    label: 'دسته‌بندی با ژانرها',
  },
])

async function fetchDashboard(): Promise<void> {
  loading.value = true
  const failures: string[] = []

  try {
    const [statsResult, tracksResult, ingestionResult] = await Promise.allSettled([
      client.get<DashboardStatsResponse | { data?: DashboardStatsResponse }>('/admin/dashboard/stats').then((r) => {
        const body = r.data
        if (body && typeof body === 'object' && 'data' in body && body.data) {
          return body.data
        }
        return body as DashboardStatsResponse
      }),
      adminGetTracks(),
      ingestionApi.getIngestionStats(),
    ])

    if (statsResult.status === 'fulfilled' && statsResult.value) {
      stats.value = statsResult.value
    } else {
      failures.push('آمار کاتالوگ')
    }

    if (tracksResult.status === 'fulfilled') {
      tracks.value = toArray<Track>(tracksResult.value)
      failedCoverIds.value = new Set()
    } else {
      tracks.value = []
      failures.push('فهرست آهنگ‌های اخیر')
    }

    if (ingestionResult.status === 'fulfilled') {
      ingestionStats.value = ingestionResult.value
    } else {
      ingestionStats.value = null
      failures.push('آمار صف دریافت')
    }

    failedSections.value = failures

    if (failures.length === 3) {
      toast.add({
        detail: 'دریافت اطلاعات داشبورد از سرور انجام نشد.',
        life: 4000,
        severity: 'error',
        summary: 'خطا در بارگذاری داشبورد',
      })
    }
  } finally {
    loading.value = false
  }
}

function formatNumberFa(value: number): string {
  return toPersianDigits(value.toLocaleString('en-US').replace(/,/g, '٬'))
}

async function handlePlayTrack(track: Track) {
  loadingTrackId.value = String(track.id)
  try {
    await player.toggleTrack(buildPlaybackTrack(track))
  } catch {
    toast.add({
      detail: 'پخش این آهنگ در حال حاضر امکان‌پذیر نیست.',
      life: 3500,
      severity: 'error',
      summary: 'خطا در پخش آهنگ',
    })
  } finally {
    loadingTrackId.value = null
  }
}

function isTrackPlaying(track: Track): boolean {
  return player.currentTrack.value?.id === String(track.id)
}

function markCoverFailed(trackId: string) {
  const next = new Set(failedCoverIds.value)
  next.add(trackId)
  failedCoverIds.value = next
}

function toArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) {
    return value as T[]
  }

  if (
    value &&
    typeof value === 'object' &&
    'data' in value &&
    Array.isArray((value as Record<string, unknown>).data)
  ) {
    return (value as Record<string, unknown>).data as T[]
  }

  if (
    value &&
    typeof value === 'object' &&
    'items' in value &&
    Array.isArray((value as Record<string, unknown>).items)
  ) {
    return (value as Record<string, unknown>).items as T[]
  }

  return []
}

onMounted(() => {
  void fetchDashboard()
})
</script>
