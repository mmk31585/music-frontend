<template>
  <div class="surface-card rounded-2xl p-6 md:p-8" dir="rtl">
    <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 class="text-primary text-lg font-bold">جدول رتبه‌بندی</h3>
        <p class="text-tertiary mt-0.5 text-xs">رقابت دوستانه با شنوندگان فعال MUSE</p>
      </div>

      <div class="bg-surface-2 border-border-subtle flex flex-wrap gap-1 rounded-xl border p-1">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition-all duration-200"
          :class="
            activeTab === tab.key
              ? 'bg-spotify text-black shadow-sm'
              : 'text-secondary hover:text-primary'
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
        class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200"
        :class="!optOut ? 'bg-spotify' : 'bg-surface-3'"
        @click="onToggleOptOut?.(!optOut)"
      >
        <span
          class="inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-200"
          :class="!optOut ? '-translate-x-6' : '-translate-x-1'"
        />
      </button>
    </div>

    <!-- User rank (shown when user is not in top entries) -->
    <div
      v-if="!optOut && userRank && !userInEntries"
      class="border-spotify/30 bg-spotify/10 mb-6 flex items-center justify-between rounded-2xl border px-5 py-4"
    >
      <div>
        <p class="text-secondary text-xs font-medium">رتبه فعلی شما</p>
        <p class="text-primary mt-0.5 text-3xl font-black tabular-nums">
          #{{ userRank.toLocaleString('fa-IR') }}
        </p>
      </div>
      <Trophy class="text-spotify h-8 w-8 opacity-80" aria-hidden="true" />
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
      <div class="text-tertiary py-10 text-center text-sm">
        هنوز رتبه‌بندی برای این دوره ثبت نشده است.
      </div>
    </template>

    <template v-else>
      <!-- Top 3 Podium -->
      <div
        v-if="topThree.length >= 2"
        class="mb-6 grid grid-cols-3 items-end gap-2.5 px-1 pt-4 sm:gap-4"
      >
        <div
          v-for="slot in podiumOrder"
          :key="slot.entry.user_id"
          class="lb-podium relative flex flex-col items-center rounded-2xl border px-2 pt-5 pb-4 text-center transition-transform duration-300 hover:-translate-y-1 sm:px-3"
          :class="podiumCardClass(slot.entry.rank, slot.entry.user_id === userId)"
          :style="{ '--stagger': `${slot.delay}ms` }"
        >
          <Crown
            v-if="slot.entry.rank === 1"
            class="lb-crown absolute -top-3.5 h-6 w-6 text-amber-400 drop-shadow"
            aria-hidden="true"
          />

          <div
            class="relative mb-2 overflow-hidden rounded-full ring-2"
            :class="[
              slot.entry.rank === 1 ? 'h-14 w-14 ring-amber-400 sm:h-16 sm:w-16' : 'h-11 w-11 sm:h-13 sm:w-13',
              slot.entry.rank === 2 ? 'ring-slate-300' : '',
              slot.entry.rank === 3 ? 'ring-amber-600' : '',
            ]"
          >
            <img
              v-if="slot.entry.avatar_url"
              :src="slot.entry.avatar_url"
              :alt="slot.entry.username"
              class="h-full w-full object-cover"
              @error="onImgError"
            />
            <div
              v-else
              class="bg-surface-3 text-primary flex h-full w-full items-center justify-center text-sm font-black"
            >
              {{ slot.entry.username.charAt(0).toUpperCase() }}
            </div>
          </div>

          <span class="text-base leading-none">{{ rankEmoji(slot.entry.rank) }}</span>
          <p class="text-primary mt-1.5 w-full truncate text-xs font-bold sm:text-sm">
            {{ slot.entry.username }}
          </p>
          <p class="text-secondary mt-0.5 text-[11px] font-semibold tabular-nums" dir="ltr">
            {{ slot.entry.score.toLocaleString('fa-IR') }} XP
          </p>
        </div>
      </div>

      <!-- List -->
      <div class="space-y-2">
        <div
          v-for="(entry, index) in listEntries"
          :key="entry.user_id"
          class="lb-row group flex items-center gap-3 rounded-xl px-4 py-3 transition-all duration-200 hover:-translate-y-0.5"
          :class="[
            entry.user_id === userId
              ? 'bg-spotify/10 border-spotify/35 border shadow-sm'
              : 'border border-transparent hover:bg-surface-2',
            entry.rank <= 3 ? 'bg-surface-2' : '',
          ]"
          :style="{ '--stagger': `${Math.min(index * 40, 420)}ms` }"
        >
          <!-- Rank -->
          <div
            class="flex h-8 w-8 shrink-0 items-center justify-center font-bold"
            :class="rankClass(entry.rank)"
          >
            <span v-if="entry.rank <= 3" class="text-sm">{{ rankEmoji(entry.rank) }}</span>
            <span v-else class="text-tertiary text-xs tabular-nums">
              {{ entry.rank.toLocaleString('fa-IR') }}
            </span>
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
            <p class="text-primary truncate text-sm font-semibold">
              {{ entry.username }}
              <span
                v-if="entry.user_id === userId"
                class="bg-spotify/15 text-spotify mr-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold"
              >
                شما
              </span>
            </p>
          </div>

          <!-- Score -->
          <div class="shrink-0 text-left">
            <p class="text-primary text-sm font-bold tabular-nums">
              {{ entry.score.toLocaleString('fa-IR') }}
            </p>
            <p class="text-tertiary text-[10px]">XP</p>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { Crown, Trophy } from 'lucide-vue-next'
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

const topThree = computed(() => props.entries.slice(0, 3))

// Display order: 2nd (left/right), 1st (center, tallest), 3rd
const podiumOrder = computed(() => {
  const [first, second, third] = topThree.value
  const slots: Array<{ delay: number; entry: LeaderboardEntry }> = []
  if (second) slots.push({ delay: 110, entry: second })
  if (first) slots.push({ delay: 0, entry: first })
  if (third) slots.push({ delay: 180, entry: third })
  return slots
})

const listEntries = computed(() =>
  topThree.value.length >= 2 ? props.entries.slice(3) : props.entries,
)

function podiumCardClass(rank: number, isMe: boolean): string {
  const ring = isMe ? ' ring-1 ring-[var(--accent-primary)]/40' : ''
  if (rank === 1) return `border-amber-400/35 bg-gradient-to-b from-amber-500/15 to-surface-2 pb-6 pt-7${ring}`
  if (rank === 2) return `border-slate-300/25 bg-gradient-to-b from-slate-300/10 to-surface-2${ring}`
  return `border-amber-700/30 bg-gradient-to-b from-amber-700/12 to-surface-2${ring}`
}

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

<style scoped>
.lb-podium {
  animation: lbRise 520ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--stagger, 0ms);
}

.lb-crown {
  animation: lbCrownBob 3s ease-in-out infinite;
}

.lb-row {
  animation: lbRise 420ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--stagger, 0ms);
}

@keyframes lbRise {
  from { opacity: 0; transform: translateY(14px) scale(0.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes lbCrownBob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}

@media (prefers-reduced-motion: reduce) {
  .lb-podium,
  .lb-crown,
  .lb-row {
    animation: none !important;
  }
}
</style>
