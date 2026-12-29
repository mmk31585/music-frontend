<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-3 py-5 sm:px-4 md:px-6 lg:px-8 lg:py-6">
    <AdminSectionHeader
      eyebrow="بینش و آمار"
      title="آمار و تحلیل"
      description="نمای کلی از عملکرد پلتفرم، وضعیت کاتالوگ، فضای ذخیره‌سازی و پرشنیده‌ترین آهنگ‌ها."
    >
      <template #actions>
        <div class="flex items-center gap-2">
          <Button
            type="button"
            severity="secondary"
            outlined
            :disabled="loading"
            aria-label="خروجی JSON برای تحلیل AI"
            class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-3.5!"
            @click="exportAnalyticsBundle"
          >
            <Download aria-hidden="true" class="h-4 w-4 shrink-0" />
            <span class="hidden sm:inline">خروجی برای AI</span>
          </Button>
          <Button
            type="button"
            severity="secondary"
            outlined
            :loading="loading"
            aria-label="بروزرسانی آمار و تحلیل"
            class="border-border-default! text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! min-w-11! rounded-xl! px-3.5! motion-reduce:transition-none"
            @click="fetchAnalytics"
          >
            <RefreshCw
              aria-hidden="true"
              class="h-4 w-4 shrink-0"
              :class="{ 'animate-spin motion-reduce:animate-none': loading }"
            />
            <span class="hidden sm:inline">بروزرسانی</span>
          </Button>
        </div>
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
            <p class="font-semibold">دریافت بخشی از داده‌های تحلیلی ناموفق بود.</p>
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
          @click="fetchAnalytics"
        >
          تلاش مجدد
        </Button>
      </div>
    </div>

    <!-- Real Overview KPIs (6 balanced cards from GET /admin/analytics/overview) -->
    <section
      aria-label="شاخص‌های کلیدی پلتفرم"
      class="mb-6 grid gap-3.5 sm:mb-8 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
    >
      <AdminStatCard
        label="کل پخش‌ها"
        :value="overview.total_plays"
        hint="مجموع دفعات پخش ثبت‌شده"
        icon="pi pi-play"
        color="emerald"
        :loading="loading"
      />
      <AdminStatCard
        label="کاربران فعال ۲۴ ساعت گذشته"
        :value="overview.active_users_last_24h"
        hint="کاربران یکتا با سابقه پخش اخیر"
        icon="pi pi-bolt"
        color="blue"
        :loading="loading"
      />
      <AdminStatCard
        label="کل کاربران"
        :value="overview.total_users"
        hint="تعداد حساب‌های کاربری ثبت‌شده"
        icon="pi pi-users"
        color="purple"
        :loading="loading"
      />
      <AdminStatCard
        label="کل آهنگ‌ها"
        :value="overview.total_tracks"
        hint="آهنگ‌های موجود در کاتالوگ"
        icon="pi pi-headphones"
        color="emerald"
        :loading="loading"
      />
      <AdminStatCard
        label="کل آلبوم‌ها"
        :value="overview.total_albums"
        hint="آلبوم‌های ثبت‌شده در کاتالوگ"
        icon="pi pi-book"
        color="blue"
        :loading="loading"
      />
      <AdminStatCard
        label="فضای ذخیره‌سازی"
        :value="storageStat.value"
        :hint="storageStat.hint"
        icon="pi pi-database"
        color="amber"
        :loading="loading"
      />
    </section>

    <!-- Insights Row -->
    <section class="mb-6 grid gap-5 sm:mb-8 sm:gap-6 xl:grid-cols-2">
      <!-- Top Tracks Distribution Chart -->
      <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
        <div class="border-border-subtle flex items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-5 sm:py-4">
          <div class="flex min-w-0 items-center gap-3">
            <div class="bg-accent-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
              <TrendingUp aria-hidden="true" class="text-accent h-4 w-4" />
            </div>
            <div class="min-w-0">
              <h2 class="text-primary truncate text-base font-semibold">نمودار پخش آهنگ‌های برتر</h2>
              <p class="text-tertiary truncate text-xs">مقایسه تعداد پخش نسبت به پربازدیدترین اثر</p>
            </div>
          </div>
        </div>

        <div class="p-4 sm:p-5">
          <div v-if="loading" class="space-y-4">
            <div v-for="i in 5" :key="i" class="space-y-2">
              <div class="flex items-center justify-between gap-3">
                <div class="bg-surface-active h-3 w-32 animate-pulse rounded motion-reduce:animate-none" />
                <div class="bg-surface-hover h-3 w-12 animate-pulse rounded motion-reduce:animate-none" />
              </div>
              <div class="bg-surface-hover h-2.5 w-full animate-pulse rounded-full motion-reduce:animate-none" />
            </div>
          </div>

          <AdminEmptyState
            v-else-if="topChartTracks.length === 0"
            icon="pi pi-chart-bar"
            title="داده پخشی ثبت نشده است"
            description="پس از پخش آهنگ‌ها توسط کاربران، نمودار مقایسه‌ای در اینجا نمایش داده می‌شود."
          />

          <div v-else class="space-y-3.5">
            <div v-for="(track, index) in topChartTracks" :key="track.id" class="space-y-1.5">
              <div class="flex items-center justify-between gap-3 text-xs">
                <span class="text-primary flex min-w-0 items-center gap-2 font-medium">
                  <span
                    class="w-4 shrink-0 text-center tabular-nums"
                    :class="index < 3 ? 'text-accent font-bold' : 'text-tertiary'"
                  >
                    {{ toPersianDigits(index + 1) }}
                  </span>
                  <span class="truncate">{{ track.title || 'آهنگ بدون عنوان' }}</span>
                </span>
                <span class="text-secondary shrink-0 tabular-nums">
                  {{ formatNumberFa(track.play_count ?? 0) }} پخش
                </span>
              </div>

              <div class="bg-surface-active h-2.5 w-full overflow-hidden rounded-full">
                <div
                  class="h-full rounded-full transition-all duration-500 motion-reduce:transition-none"
                  :class="index === 0 ? 'bg-accent' : index < 3 ? 'bg-accent/70' : 'bg-info/70'"
                  :style="{ width: `${Math.max(4, ((track.play_count ?? 0) / maxPlayCount) * 100)}%` }"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Platform Ratios & Coverage Notice -->
      <div class="glass-panel border-border-subtle flex flex-col overflow-hidden rounded-2xl border">
        <div class="border-border-subtle flex items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-5 sm:py-4">
          <div class="flex min-w-0 items-center gap-3">
            <div class="bg-info-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
              <BarChart3 aria-hidden="true" class="text-info h-4 w-4" />
            </div>
            <div class="min-w-0">
              <h2 class="text-primary truncate text-base font-semibold">خلاصه نسبت‌های پلتفرم</h2>
              <p class="text-tertiary truncate text-xs">محاسبه‌شده از آمار زنده کاتالوگ و کاربران</p>
            </div>
          </div>
        </div>

        <div class="flex flex-1 flex-col justify-between gap-5 p-4 sm:p-5">
          <div v-if="loading" class="space-y-4">
            <div v-for="i in 3" :key="i" class="space-y-2">
              <div class="bg-surface-active h-3.5 w-40 animate-pulse rounded motion-reduce:animate-none" />
              <div class="bg-surface-hover h-2.5 w-full animate-pulse rounded-full motion-reduce:animate-none" />
            </div>
          </div>

          <div v-else class="space-y-4">
            <div
              v-for="ratio in platformRatios"
              :key="ratio.label"
              class="border-border-subtle bg-surface-1/50 rounded-xl border p-3.5"
            >
              <div class="mb-2 flex items-center justify-between gap-3">
                <span class="text-secondary text-xs font-medium">{{ ratio.label }}</span>
                <span class="text-primary text-sm font-bold tabular-nums">{{ ratio.valueText }}</span>
              </div>
              <div
                v-if="ratio.percent !== null"
                class="bg-surface-active h-2 w-full overflow-hidden rounded-full"
              >
                <div
                  class="h-full rounded-full transition-all duration-500 motion-reduce:transition-none"
                  :class="ratio.barClass"
                  :style="{ width: `${Math.min(100, Math.max(0, ratio.percent))}%` }"
                />
              </div>
              <p v-if="ratio.hint" class="text-tertiary mt-2 text-xs">{{ ratio.hint }}</p>
            </div>
          </div>

          <div class="border-border-subtle bg-surface-hover/50 flex items-start gap-2.5 rounded-xl border p-3.5">
            <Info aria-hidden="true" class="text-info mt-0.5 h-4 w-4 shrink-0" />
            <p class="text-secondary text-xs leading-relaxed">
              نمودارهای سری زمانی (پخش روزانه، رشد ماهانه کاربران و درآمد) هنوز در سرویس آمار بک‌اند ارائه نشده‌اند. تمام اعداد نمایش‌داده‌شده در این صفحه مستقیماً از داده‌های واقعی سرور خوانده می‌شوند.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Top Played Tracks Table (Responsive: cards on mobile, table on md+) -->
    <section class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
      <div class="border-border-subtle flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-5 sm:py-4">
        <div class="flex min-w-0 items-center gap-3">
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/12">
            <Star aria-hidden="true" class="h-4 w-4 text-purple-400" />
          </div>
          <div class="min-w-0">
            <h2 class="text-primary truncate text-base font-semibold">پرشنیده‌ترین آهنگ‌ها</h2>
            <p class="text-tertiary truncate text-xs">رتبه‌بندی بر اساس تعداد پخش ثبت‌شده در کاتالوگ</p>
          </div>
        </div>

        <span
          v-if="!loading && topTracks.length > 0"
          class="border-border-subtle bg-surface-hover text-secondary rounded-full border px-3 py-1 text-xs tabular-nums"
        >
          {{ toPersianDigits(topTracks.length) }} آهنگ برتر
        </span>
      </div>

      <div v-if="loading" class="divide-border-subtle divide-y">
        <div v-for="i in 5" :key="i" class="flex items-center gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
          <div class="bg-surface-active h-3 w-5 animate-pulse rounded motion-reduce:animate-none" />
          <div class="bg-surface-active h-10 w-10 animate-pulse rounded-lg motion-reduce:animate-none" />
          <div class="flex-1 space-y-2">
            <div class="bg-surface-active h-3.5 w-32 animate-pulse rounded motion-reduce:animate-none" />
            <div class="bg-surface-hover h-3 w-48 max-w-full animate-pulse rounded motion-reduce:animate-none" />
          </div>
          <div class="bg-surface-hover h-3.5 w-14 animate-pulse rounded motion-reduce:animate-none" />
        </div>
      </div>

      <AdminEmptyState
        v-else-if="topTracks.length === 0"
        icon="pi pi-star"
        title="هنوز داده‌ای برای رتبه‌بندی وجود ندارد"
        description="با افزودن و پخش آهنگ‌ها در پلتفرم، فهرست پرشنیده‌ترین آثار اینجا تکمیل می‌شود."
      />

      <template v-else>
        <!-- Mobile card fallback (< md) -->
        <div class="divide-border-subtle divide-y md:hidden">
          <article
            v-for="(track, i) in topTracks"
            :key="`mobile-${track.id}`"
            class="flex items-center gap-3 px-4 py-3"
          >
            <span
              class="w-5 shrink-0 text-center text-xs font-semibold tabular-nums"
              :class="i < 3 ? 'text-accent' : 'text-tertiary'"
            >
              {{ toPersianDigits(i + 1) }}
            </span>

            <div class="border-border-subtle bg-surface-hover h-11 w-11 shrink-0 overflow-hidden rounded-lg border">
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
              <div class="text-secondary mt-1 flex flex-wrap items-center gap-2 text-xs tabular-nums">
                <span>{{ formatNumberFa(track.play_count ?? 0) }} پخش</span>
                <span class="text-tertiary">•</span>
                <span class="text-tertiary">{{ formatTimePersian(track.duration_seconds) }}</span>
              </div>
            </div>
          </article>
        </div>

        <!-- Desktop / Tablet horizontal-scroll table (md+) -->
        <div class="hidden overflow-x-auto md:block">
          <table class="admin-table min-w-[600px]">
            <thead>
              <tr>
                <th class="w-16 text-center!">رتبه</th>
                <th>آهنگ و هنرمند</th>
                <th>مدت‌زمان</th>
                <th>تعداد پخش</th>
                <th class="w-40">سهم از پخش</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(track, i) in topTracks" :key="`table-${track.id}`">
                <td class="text-center! tabular-nums">
                  <span
                    class="text-xs font-semibold"
                    :class="i < 3 ? 'text-accent' : 'text-tertiary'"
                  >
                    {{ toPersianDigits(i + 1) }}
                  </span>
                </td>
                <td>
                  <div class="flex items-center gap-3">
                    <div class="border-border-subtle bg-surface-hover h-10 w-10 shrink-0 overflow-hidden rounded-lg border">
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
                    <div class="min-w-0 text-start">
                      <p class="text-primary truncate text-sm font-medium">
                        {{ track.title || 'آهنگ بدون عنوان' }}
                      </p>
                      <p class="text-tertiary truncate text-xs">
                        {{ track.artist_name || 'هنرمند ناشناس' }}
                      </p>
                    </div>
                  </div>
                </td>
                <td class="text-tertiary tabular-nums">
                  {{ formatTimePersian(track.duration_seconds) }}
                </td>
                <td class="text-primary font-medium tabular-nums">
                  {{ formatNumberFa(track.play_count ?? 0) }}
                </td>
                <td>
                  <div class="flex items-center gap-2.5">
                    <div class="bg-surface-active h-1.5 flex-1 overflow-hidden rounded-full">
                      <div
                        class="bg-accent h-full rounded-full transition-all duration-300 motion-reduce:transition-none"
                        :style="{ width: `${shareOfPlaysPercent(track.play_count ?? 0)}%` }"
                      />
                    </div>
                    <span class="text-tertiary w-10 shrink-0 text-end text-xs tabular-nums">
                      {{ toPersianDigits(shareOfPlaysPercent(track.play_count ?? 0)) }}٪
                    </span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </section>

    <!-- MUSE Event Taxonomy & Tracking Map -->
    <section
      aria-label="فرهنگ رویدادهای تحلیلی"
      class="glass-panel border-border-subtle mt-6 overflow-hidden rounded-2xl border sm:mt-8"
    >
      <div class="border-border-subtle flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-5 sm:py-4">
        <div>
          <h2 class="text-primary text-base font-semibold">فرهنگ رویدادها (Event Dictionary)</h2>
          <p class="text-tertiary text-xs">
            رویدادهای استاندارد MUSE در {{ toPersianDigits(eventDomains.length) }} حوزه — ارسال به <code dir="ltr">POST /api/v1/analytics/events</code>
          </p>
        </div>
        <span class="bg-accent-subtle text-accent rounded-full px-3 py-1 text-[11px] font-bold">
          {{ toPersianDigits(eventDomains.length) }} حوزه
        </span>
      </div>

      <div class="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
        <div
          v-for="domain in eventDomains"
          :key="domain.id"
          class="bg-surface-2/70 border-border-subtle rounded-xl border p-3.5"
        >
          <div class="mb-2 flex items-center justify-between gap-2">
            <h3 class="text-primary text-xs font-bold">{{ domain.label }}</h3>
            <span class="text-tertiary font-mono text-[10px]">{{ domain.id }}</span>
          </div>
          <div class="flex flex-wrap gap-1.5" dir="ltr">
            <code
              v-for="ev in domain.events"
              :key="ev"
              class="bg-surface-3 text-secondary rounded-md px-1.5 py-0.5 font-mono text-[10px]"
            >
              {{ ev }}
            </code>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { AlertTriangle, BarChart3, Download, Info, Music, RefreshCw, Star, TrendingUp } from 'lucide-vue-next'
import Button from 'primevue/button'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'

import AdminEmptyState from '@/components/admin/AdminEmptyState.vue'
import AdminSectionHeader from '@/components/admin/AdminSectionHeader.vue'
import AdminStatCard from '@/components/admin/AdminStatCard.vue'
import { client } from '@/composables/useRequest'
import { type Track, useTracksApi } from '@/services/api/catalog/tracks'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

interface AnalyticsOverviewResponse {
  active_users_last_7d?: number
  active_users_last_24h: number
  active_users_last_30d?: number
  completed_plays?: number
  storage_used_mb: number
  top_tracks?: TopTrackStat[]
  total_albums: number
  total_likes?: number
  total_playlists?: number
  total_plays: number
  total_tracks: number
  total_users: number
}

interface TopTrackStat {
  artist_name: string
  completed_count: number
  duration_seconds: number
  play_count: number
  title: string
  track_id: string
  unique_listeners: number
}

const { adminGetTracks } = useTracksApi()
const toast = useToast()

const loading = ref(false)
const failedSections = ref<string[]>([])
const failedCoverIds = ref<Set<string>>(new Set())

const overview = ref<AnalyticsOverviewResponse>({
  active_users_last_7d: 0,
  active_users_last_24h: 0,
  active_users_last_30d: 0,
  completed_plays: 0,
  storage_used_mb: 0,
  top_tracks: [],
  total_albums: 0,
  total_likes: 0,
  total_playlists: 0,
  total_plays: 0,
  total_tracks: 0,
  total_users: 0,
})

const catalogTracks = ref<Track[]>([])

// Prefer server-aggregated top_tracks from listening_history (matches total_plays).
// Fallback to catalogTracks if an older backend doesn't return top_tracks yet.
const topTracks = computed(() => {
  const fromOverview = overview.value.top_tracks
  if (Array.isArray(fromOverview) && fromOverview.length > 0) {
    const coverById = new Map(catalogTracks.value.map((t) => [String(t.id), t.cover_url]))
    return fromOverview.map((t) => ({
      artist_name: t.artist_name,
      completed_count: t.completed_count ?? 0,
      cover_url: coverById.get(t.track_id) ?? undefined,
      duration_seconds: t.duration_seconds ?? 0,
      id: t.track_id,
      play_count: t.play_count ?? 0,
      title: t.title,
      unique_listeners: t.unique_listeners ?? 0,
    }))
  }
  return [...catalogTracks.value]
    .sort((a, b) => (b.play_count ?? 0) - (a.play_count ?? 0))
    .slice(0, 10)
    .map((t) => ({
      artist_name: t.artist_name || '',
      completed_count: 0,
      cover_url: t.cover_url,
      duration_seconds: t.duration_seconds ?? 0,
      id: String(t.id),
      play_count: t.play_count ?? 0,
      title: t.title || '',
      unique_listeners: 0,
    }))
})

const topChartTracks = computed(() => {
  return topTracks.value.filter((t) => (t.play_count ?? 0) > 0).slice(0, 6)
})

const maxPlayCount = computed(() => {
  return Math.max(...topChartTracks.value.map((t) => t.play_count ?? 0), 1)
})

const totalCatalogPlays = computed(() => {
  const sum = catalogTracks.value.reduce((acc, t) => acc + (t.play_count ?? 0), 0)
  return Math.max(sum, overview.value.total_plays, 0)
})

const storageStat = computed(() => {
  const mb = overview.value.storage_used_mb
  if (mb >= 1024) {
    return {
      hint: 'گیگابایت فضای مصرفی رسانه‌ها',
      value: Number((mb / 1024).toFixed(1)),
    }
  }
  if (mb >= 1) {
    return {
      hint: 'مگابایت فضای مصرفی رسانه‌ها',
      value: Number(mb.toFixed(1)),
    }
  }
  if (mb > 0) {
    return {
      hint: 'کیلوبایت فضای مصرفی رسانه‌ها',
      value: Math.round(mb * 1024),
    }
  }
  return {
    hint: 'مگابایت فضای مصرفی رسانه‌ها',
    value: 0,
  }
})

const exactStorageLabel = computed(() => {
  const mb = overview.value.storage_used_mb
  if (mb >= 1024) return `${toPersianDigits((mb / 1024).toFixed(2))} گیگابایت`
  if (mb >= 1) return `${toPersianDigits(mb.toFixed(1))} مگابایت`
  if (mb > 0) return `${formatNumberFa(Math.round(mb * 1024))} کیلوبایت`
  return `${toPersianDigits(0)} مگابایت`
})

const platformRatios = computed(() => {
  const activeRatio =
    overview.value.total_users > 0
      ? Math.round((overview.value.active_users_last_24h / overview.value.total_users) * 100)
      : 0

  const tracksPerAlbum =
    overview.value.total_albums > 0
      ? (overview.value.total_tracks / overview.value.total_albums).toFixed(1)
      : '0'

  const playsPerTrack =
    overview.value.total_tracks > 0
      ? (overview.value.total_plays / overview.value.total_tracks).toFixed(1)
      : '0'

  return [
    {
      barClass: 'bg-info',
      hint: `${formatNumberFa(overview.value.active_users_last_24h)} کاربر فعال از ${formatNumberFa(overview.value.total_users)} کاربر`,
      label: 'نرخ فعالیت ۲۴ ساعت گذشته',
      percent: activeRatio,
      valueText: `${toPersianDigits(activeRatio)}٪`,
    },
    {
      barClass: 'bg-accent',
      hint: `مجموع فضای ذخیره‌سازی مصرفی: ${exactStorageLabel.value}`,
      label: 'میانگین آهنگ در هر آلبوم',
      percent: null,
      valueText: `${toPersianDigits(tracksPerAlbum)} آهنگ`,
    },
    {
      barClass: 'bg-warning',
      hint: `بر اساس ${formatNumberFa(overview.value.total_plays)} پخش ثبت‌شده`,
      label: 'میانگین پخش به ازای هر آهنگ',
      percent: null,
      valueText: `${toPersianDigits(playsPerTrack)} پخش`,
    },
  ]
})

async function fetchAnalytics(): Promise<void> {
  loading.value = true
  const failures: string[] = []

  try {
    const [overviewRes, tracksRes] = await Promise.allSettled([
      client
        .get<AnalyticsOverviewResponse | { data?: AnalyticsOverviewResponse }>(
          '/admin/analytics/overview',
        )
        .then((r) => {
          const body = r.data
          if (body && typeof body === 'object' && 'data' in body && body.data) {
            return body.data
          }
          return body as AnalyticsOverviewResponse
        }),
      adminGetTracks(),
    ])

    if (overviewRes.status === 'fulfilled' && overviewRes.value) {
      overview.value = {
        active_users_last_7d: Number(overviewRes.value.active_users_last_7d ?? 0),
        active_users_last_24h: Number(overviewRes.value.active_users_last_24h ?? 0),
        active_users_last_30d: Number(overviewRes.value.active_users_last_30d ?? 0),
        completed_plays: Number(overviewRes.value.completed_plays ?? 0),
        storage_used_mb: Number(overviewRes.value.storage_used_mb ?? 0),
        top_tracks: Array.isArray(overviewRes.value.top_tracks) ? overviewRes.value.top_tracks : [],
        total_albums: Number(overviewRes.value.total_albums ?? 0),
        total_likes: Number(overviewRes.value.total_likes ?? 0),
        total_playlists: Number(overviewRes.value.total_playlists ?? 0),
        total_plays: Number(overviewRes.value.total_plays ?? 0),
        total_tracks: Number(overviewRes.value.total_tracks ?? 0),
        total_users: Number(overviewRes.value.total_users ?? 0),
      }
    } else {
      failures.push('نمای کلی آمار')
    }

    if (tracksRes.status === 'fulfilled') {
      catalogTracks.value = Array.isArray(tracksRes.value) ? tracksRes.value : []
      failedCoverIds.value = new Set()
    } else {
      catalogTracks.value = []
      failures.push('رتبه‌بندی آهنگ‌ها')
    }

    failedSections.value = failures

    if (failures.length === 2) {
      toast.add({
        detail: 'ارتباط با سرویس آمار و تحلیل برقرار نشد.',
        life: 4000,
        severity: 'error',
        summary: 'خطا در بارگذاری آمار',
      })
    }
  } finally {
    loading.value = false
  }
}

function formatNumberFa(value: number): string {
  return toPersianDigits(value.toLocaleString('en-US').replace(/,/g, '٬'))
}

function markCoverFailed(trackId: string) {
  const next = new Set(failedCoverIds.value)
  next.add(trackId)
  failedCoverIds.value = next
}

function shareOfPlaysPercent(playCount: number): number {
  if (totalCatalogPlays.value <= 0 || playCount <= 0) return 0
  return Math.round((playCount / totalCatalogPlays.value) * 100)
}

const eventDomains = [
  { events: ['signup_started', 'otp_requested', 'otp_verified', 'onboarding_completed'], id: '01', label: 'ورود و آنبوردینگ' },
  { events: ['page_viewed', 'modal_opened', 'tab_changed', 'ui_error_shown'], id: '02', label: 'ناوبری و UX' },
  {
    events: [
      'playback_requested',
      'playback_started',
      'playback_paused',
      'playback_resumed',
      'playback_seeked',
      'playback_skipped',
      'playback_completed',
      'playback_failed',
    ],
    id: '03',
    label: 'پخش موسیقی',
  },
  { events: ['search_opened', 'search_submitted', 'search_result_clicked', 'search_no_results'], id: '04', label: 'جستجو و کشف' },
  { events: ['library_opened', 'track_liked', 'track_unliked', 'artist_followed', 'artist_unfollowed'], id: '05', label: 'کتابخانه و علاقه‌مندی' },
  { events: ['playlist_created', 'playlist_opened', 'playlist_track_added', 'playlist_track_removed', 'playlist_shared'], id: '06', label: 'پلی‌لیست' },
  { events: ['lyrics_opened', 'lyrics_mode_changed', 'lyrics_line_seeked', 'lyrics_unavailable_shown'], id: '07', label: 'متن آهنگ (Lyrics)' },
  { events: ['artist_page_viewed', 'album_page_viewed', 'album_play_started', 'album_completed'], id: '08', label: 'هنرمند و آلبوم' },
  { events: ['recommendation_impressed', 'recommendation_clicked', 'recommendation_play_started', 'recommendation_dismissed'], id: '09', label: 'پیشنهاد هوشمند' },
  { events: ['party_created', 'party_invitation_sent', 'party_joined', 'party_queue_item_added', 'party_queue_item_voted'], id: '10', label: 'MUSE Party' },
  { events: ['device_registered', 'device_connected', 'playback_transfer_requested', 'playback_transfer_succeeded', 'remote_playback_command_sent'], id: '11', label: 'چند دستگاه' },
  { events: ['share_opened', 'share_link_copied', 'share_card_generated', 'shared_link_opened'], id: '12', label: 'اشتراک‌گذاری و رشد' },
  { events: ['notification_received', 'notification_opened', 'notification_dismissed'], id: '13', label: 'نوتیفیکیشن و بازگشت' },
  { events: ['shortcut_executed', 'shortcut_help_opened', 'shortcut_tour_completed'], id: '14', label: 'میانبرهای کیبورد' },
  { events: ['api_request_failed', 'audio_load_failed', 'websocket_disconnected'], id: '15', label: 'پایداری و خطاها' },
]

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  const upper = sorted[mid] ?? 0
  if (sorted.length % 2 === 0) {
    const lower = sorted[mid - 1] ?? 0
    return Number(((lower + upper) / 2).toFixed(2))
  }
  return Number(upper.toFixed(2))
}

function exportAnalyticsBundle() {
  const nowIso = new Date().toISOString()
  const totalPlays = overview.value.total_plays
  const completedPlays = overview.value.completed_plays ?? 0
  const totalUsers = overview.value.total_users
  const totalTracks = overview.value.total_tracks
  const totalAlbums = overview.value.total_albums
  const activeUsers24h = overview.value.active_users_last_24h
  const activeUsers7d = overview.value.active_users_last_7d ?? 0
  const activeUsers30d = overview.value.active_users_last_30d ?? 0
  const totalLikes = overview.value.total_likes ?? 0
  const totalPlaylists = overview.value.total_playlists ?? 0

  const completionRate = totalPlays > 0 ? Number(((completedPlays / totalPlays) * 100).toFixed(1)) : 0
  const activeRatio24h = totalUsers > 0 ? Number(((activeUsers24h / totalUsers) * 100).toFixed(1)) : 0
  const avgPlaysPerTrack = totalTracks > 0 ? Number((totalPlays / totalTracks).toFixed(2)) : 0
  const avgTracksPerAlbum = totalAlbums > 0 ? Number((totalTracks / totalAlbums).toFixed(2)) : 0

  const serverTopTracks = Array.isArray(overview.value.top_tracks) ? overview.value.top_tracks : []
  const sumTopTrackPlays = topTracks.value.reduce((acc, t) => acc + (t.play_count ?? 0), 0)

  const playCountById = new Map<string, number>()
  for (const t of topTracks.value) {
    playCountById.set(String(t.id), t.play_count ?? 0)
  }

  const distributionCounts =
    catalogTracks.value.length > 0
      ? catalogTracks.value.map((t) => playCountById.get(String(t.id)) ?? t.play_count ?? 0)
      : topTracks.value.map((t) => t.play_count ?? 0)

  const medianPlaysPerTrack = computeMedian(distributionCounts)
  const tracksWithZeroPlays = distributionCounts.filter((c) => c === 0).length
  const zeroPlayRatio =
    distributionCounts.length > 0
      ? Number(((tracksWithZeroPlays / distributionCounts.length) * 100).toFixed(1))
      : 0

  const metricStatus = totalUsers < 10 ? 'provisional' : 'verified'

  const topTracksCheckStatus: 'failed' | 'ok' | 'warning' =
    totalPlays === 0
      ? 'ok'
      : sumTopTrackPlays === 0
        ? serverTopTracks.length > 0
          ? 'warning'
          : 'failed'
        : sumTopTrackPlays > totalPlays
          ? 'failed'
          : 'ok'

  const dataQualityChecks = [
    {
      actual: sumTopTrackPlays,
      check_id: 'top_tracks_consistency',
      detail:
        topTracksCheckStatus === 'ok'
          ? 'مجموع پخش آهنگ‌های برتر با منبع اصلی listening_history سازگار است.'
          : 'مجموع پخش top_tracks با total_plays هم‌خوانی ندارد؛ احتمال نیاز به بازآغاز سرویس یا بررسی کوئری.',
      expected: totalPlays,
      status: topTracksCheckStatus,
    },
    {
      actual: totalUsers,
      check_id: 'sample_size',
      detail:
        totalUsers < 10
          ? 'حجم نمونه کاربران کوچک است (کمتر از ۱۰ کاربر)؛ شاخص‌ها موقتی (provisional) هستند.'
          : 'حجم نمونه کاربران برای ارزیابی اولیه کافی است.',
      status: totalUsers < 10 ? ('warning' as const) : ('ok' as const),
      threshold: 10,
    },
    {
      check_id: 'event_coverage',
      completed_plays: completedPlays,
      detail:
        totalPlays > 0 && completedPlays === 0
          ? 'رویداد تکمیل پخش (completion) ثبت نشده است؛ پوشش رویدادها را بررسی کنید.'
          : 'پوشش رویدادهای تکمیل پخش در listening_history قابل اتکا است.',
      status: totalPlays > 0 && completedPlays === 0 ? ('warning' as const) : ('ok' as const),
      total_plays: totalPlays,
    },
  ]

  const overallQualityStatus: 'failed' | 'ok' | 'warning' = dataQualityChecks.some(
    (c) => c.status === 'failed',
  )
    ? 'failed'
    : dataQualityChecks.some((c) => c.status === 'warning')
      ? 'warning'
      : 'ok'

  const payload = {
    catalog_analytics: {
      avg_plays_per_track: avgPlaysPerTrack,
      avg_tracks_per_album: avgTracksPerAlbum,
      median_plays_per_track: medianPlaysPerTrack,
      total_albums: totalAlbums,
      total_tracks: totalTracks,
      total_tracks_observed: distributionCounts.length,
      tracks_with_zero_plays: tracksWithZeroPlays,
      zero_play_track_ratio_percent: zeroPlayRatio,
    },
    comparison: {
      available: false,
      reason: 'insufficient_historical_data',
      type: 'previous_period',
    },
    data_quality: {
      checks: dataQualityChecks,
      overall_status: overallQualityStatus,
      sample_size_status: metricStatus,
      source_of_truth: 'listening_history',
      top_tracks_play_sum: sumTopTrackPlays,
      total_plays_matches_tracks: topTracksCheckStatus === 'ok',
    },
    event_dictionary: eventDomains,
    generated_at: nowIso,
    period: {
      end: nowIso,
      label: 'all_time',
      start: null,
      timezone: 'UTC',
    },
    product: 'MUSE',
    product_analytics: {
      active_users_7d: activeUsers7d,
      active_users_24h: activeUsers24h,
      active_users_30d: activeUsers30d,
      completed_plays: completedPlays,
      completion_rate_percent: completionRate,
      top_tracks: topTracks.value.map((t, idx) => ({
        artist: t.artist_name || '',
        completed_count: t.completed_count ?? 0,
        completion_rate_percent:
          t.play_count > 0 ? Number((((t.completed_count ?? 0) / t.play_count) * 100).toFixed(1)) : 0,
        duration_seconds: t.duration_seconds ?? 0,
        play_count: t.play_count ?? 0,
        rank: idx + 1,
        share_percent: shareOfPlaysPercent(t.play_count ?? 0),
        title: t.title || '',
        unique_listeners: t.unique_listeners ?? 0,
      })),
      total_likes: totalLikes,
      total_playlists: totalPlaylists,
      total_plays: totalPlays,
      total_users: totalUsers,
    },
    schema_version: '2.0',
    summary_metrics: [
      {
        denominator: null,
        label: 'کل پخش‌ها',
        metric_id: 'total_plays',
        numerator: totalPlays,
        period: 'all_time',
        status: metricStatus,
        unit: 'count',
        value: totalPlays,
      },
      {
        denominator: totalPlays || null,
        label: 'نرخ تکمیل پخش',
        metric_id: 'completion_rate',
        numerator: completedPlays,
        period: 'all_time',
        status: metricStatus,
        unit: 'percent',
        value: completionRate,
      },
      {
        denominator: totalUsers || null,
        label: 'نرخ کاربران فعال ۲۴ ساعت گذشته',
        metric_id: 'active_user_ratio_24h',
        numerator: activeUsers24h,
        period: '24h',
        status: metricStatus,
        unit: 'percent',
        value: activeRatio24h,
      },
      {
        denominator: null,
        label: 'کاربران فعال ۷ روز گذشته',
        metric_id: 'active_users_7d',
        numerator: activeUsers7d,
        period: '7d',
        status: metricStatus,
        unit: 'count',
        value: activeUsers7d,
      },
      {
        denominator: null,
        label: 'کاربران فعال ۳۰ روز گذشته',
        metric_id: 'active_users_30d',
        numerator: activeUsers30d,
        period: '30d',
        status: metricStatus,
        unit: 'count',
        value: activeUsers30d,
      },
      {
        denominator: null,
        label: 'میانه پخش به ازای هر آهنگ',
        metric_id: 'median_plays_per_track',
        numerator: null,
        period: 'all_time',
        status: metricStatus,
        unit: 'plays_per_track',
        value: medianPlaysPerTrack,
      },
      {
        denominator: distributionCounts.length || null,
        label: 'آهنگ‌های بدون پخش',
        metric_id: 'tracks_with_zero_plays',
        numerator: tracksWithZeroPlays,
        period: 'all_time',
        status: metricStatus,
        unit: 'count',
        value: tracksWithZeroPlays,
      },
    ],
    system_analytics: {
      storage_source: 'media_assets+ingestion_drafts',
      storage_used_mb: Number(overview.value.storage_used_mb.toFixed(2)),
    },
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `muse-analytics-${nowIso.slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
  toast.add({
    detail: 'بسته تحلیلی JSON (نسخه ۲.۰) برای بررسی با AI دانلود شد.',
    life: 3000,
    severity: 'success',
    summary: 'خروجی آماده شد',
  })
}

onMounted(() => {
  void fetchAnalytics()
})
</script>
