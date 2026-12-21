<template>
  <div class="surface-card rounded-2xl p-6 md:p-8" dir="rtl">
    <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h3 class="text-primary text-lg font-bold">جدول رتبه‌بندی</h3>

      <div class="bg-surface-2 border-border-subtle flex flex-wrap gap-1 rounded-xl border p-1">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="cursor-pointer rounded-lg px-3 py-1 text-xs font-medium transition-colors"
          :class="
            activeTab === tab.key ? 'bg-spotify text-black' : 'text-secondary hover:text-primary'
          "
          @click="activeTab = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <!-- Privacy opt-out toggle -->
    <div
      class="border-border-subtle bg-surface-2 mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3"
    >
      <div class="min-w-0">
        <p class="text-primary text-xs font-semibold">نمایش در جدول رتبه‌بندی عمومی</p>
        <p class="text-tertiary text-[11px]">
          در صورت غیرفعال‌سازی، نام و امتیاز شما در رتبه‌بندی عمومی نمایش داده نمی‌شود.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        :aria-checked="!optOut"
        class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors"
        :class="!optOut ? 'bg-spotify' : 'bg-surface-3'"
        @click="onToggleOptOut?.(!optOut)"
      >
        <span
          class="inline-block h-4 w-4 rounded-full bg-white shadow transition-transform"
          :class="!optOut ? '-translate-x-6' : '-translate-x-1'"
        />
      </button>
    </div>

    <!-- User rank (shown when user is not in top entries) -->
    <div
      v-if="!optOut && userRank && !userInEntries"
      class="border-spotify/25 bg-spotify/8 mb-6 rounded-2xl border px-5 py-4"
    >
      <p class="text-secondary text-sm">رتبه فعلی شما</p>
      <p class="text-primary text-3xl font-black">#{{ userRank.toLocaleString('fa-IR') }}</p>
    </div>

    <!-- Friends empty state guidance -->
    <AppEmptyState
      v-if="activeTab === 'friends' && !props.entries.length"
      icon="pi pi-users"
      title="هنوز دوستی دنبال نشده است"
      description="برای مشاهده رتبه‌بندی دوستان، کاربران و هنرمندان موردعلاقه‌تان را دنبال کنید."
    >
      <RouterLink
        to="/search"
        class="bg-spotify hover:bg-spotify-hover mt-3 inline-block rounded-full px-5 py-2 text-sm font-bold text-black transition"
      >
        کشف هنرمندان
      </RouterLink>
    </AppEmptyState>

    <template v-else-if="!props.entries.length">
      <div class="text-tertiary py-8 text-center text-sm">هنوز رتبه‌بندی برای این دوره ثبت نشده است.</div>
    </template>

    <div v-else class="space-y-2">
      <div
        v-for="entry in props.entries"
        :key="entry.user_id"
        class="group flex items-center gap-3 rounded-xl px-4 py-3 transition-colors"
        :class="[
          entry.user_id === userId ? 'bg-spotify/10 border border-spotify/25' : '',
          entry.rank <= 3 ? 'bg-surface-2' : 'hover:bg-surface-2',
        ]"
      >
        <!-- Rank -->
        <div
          class="flex h-8 w-8 shrink-0 items-center justify-center font-bold"
          :class="rankClass(entry.rank)"
        >
          <span v-if="entry.rank <= 3" class="text-sm">{{ rankEmoji(entry.rank) }}</span>
          <span v-else class="text-tertiary text-xs">{{ entry.rank.toLocaleString('fa-IR') }}</span>
        </div>

        <!-- Avatar -->
        <div class="bg-surface-3 h-9 w-9 shrink-0 overflow-hidden rounded-lg">
          <img
            v-if="entry.avatar_url"
            :src="entry.avatar_url"
            :alt="entry.username"
            class="h-full w-full object-cover"
            @error="onImgError"
          />
          <div
            v-else
            class="text-tertiary flex h-full w-full items-center justify-center text-xs font-bold"
          >
            {{ entry.username.charAt(0).toUpperCase() }}
          </div>
        </div>

        <!-- Name -->
        <div class="min-w-0 flex-1">
          <p class="text-primary truncate text-sm font-semibold">{{ entry.username }}</p>
        </div>

        <!-- Score -->
        <div class="shrink-0 text-left">
          <p class="text-primary text-sm font-bold">{{ entry.score.toLocaleString('fa-IR') }}</p>
          <p class="text-tertiary text-[10px]">XP</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import type { LeaderboardEntry } from '@/services/api/gamification'

import { onImgError } from '@/utils/helpers'

const props = defineProps<{
  entries: LeaderboardEntry[]
  onToggleOptOut?: (optOut: boolean) => void
  onTypeChange?: (type: string) => void
  optOut?: boolean
  type?: string
  userId?: null | string
  userRank?: null | number
}>()

const tabs = [
  { key: 'weekly', label: 'هفتگی' },
  { key: 'monthly', label: 'ماهانه' },
  { key: 'all', label: 'همه زمان‌ها' },
  { key: 'streams', label: 'پخش‌ها' },
  { key: 'friends', label: 'دوستان' },
]

const activeTab = ref(props.type ?? 'weekly')

const userInEntries = computed(() => {
  if (!props.userId) return false
  return props.entries.some((e) => e.user_id === props.userId)
})

watch(
  () => props.type,
  (val) => {
    if (val) activeTab.value = val
  },
)

watch(activeTab, (tab) => {
  props.onTypeChange?.(tab)
})

function rankClass(rank: number): string {
  if (rank === 1) return 'text-amber-400'
  if (rank === 2) return 'text-slate-300'
  if (rank === 3) return 'text-amber-600'
  return 'text-white/20'
}

function rankEmoji(rank: number): string {
  if (rank === 1) return '🥇'
  if (rank === 2) return '🥈'
  if (rank === 3) return '🥉'
  return ''
}
</script>
