<template>
  <div class="space-y-5" dir="rtl">
    <!-- Interactive Daily Check-in & Streak Banner -->
    <div
      class="checkin-card relative overflow-hidden rounded-2xl border p-5 md:p-6"
      :class="
        checkedInToday
          ? 'border-spotify/30 bg-spotify/8'
          : 'border-amber-400/30 bg-gradient-to-l from-amber-500/12 via-surface-2 to-surface-2'
      "
    >
      <div class="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-3.5">
          <div
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-sm"
            :class="
              checkedInToday
                ? 'bg-spotify text-black'
                : 'bg-amber-400/20 text-amber-400 ring-1 ring-amber-400/30'
            "
          >
            <Flame class="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="text-primary text-base font-black">حضور روزانه و استمرار</h3>
              <span
                class="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-400 tabular-nums"
              >
                {{ streakDays.toLocaleString('fa-IR') }} روز متوالی
              </span>
            </div>
            <p class="text-secondary mt-0.5 text-xs">
              {{
                checkedInToday
                  ? 'امروز حضور شما ثبت شد. فردا برگردید تا پاداش بیشتری بگیرید!'
                  : `امروز حضور خود را ثبت کنید و +${nextRewardXP.toLocaleString('fa-IR')} امتیاز بگیرید.`
              }}
            </p>
          </div>
        </div>

        <button
          type="button"
          class="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black transition-all duration-200 disabled:cursor-default disabled:opacity-75 sm:text-sm"
          :class="
            checkedInToday
              ? 'bg-surface-3 text-spotify border-spotify/25 border'
              : 'bg-amber-400 text-black shadow-lg shadow-amber-500/20 hover:bg-amber-300 active:scale-[0.98]'
          "
          :disabled="checkedInToday || checkingIn"
          @click="handleCheckIn"
        >
          <Check v-if="checkedInToday" class="h-4 w-4" aria-hidden="true" />
          <Sparkles v-else class="h-4 w-4" aria-hidden="true" />
          <span v-if="checkingIn">در حال ثبت...</span>
          <span v-else-if="checkedInToday">ثبت شد</span>
          <span v-else>ثبت حضور امروز (+{{ nextRewardXP.toLocaleString('fa-IR') }} XP)</span>
        </button>
      </div>

      <!-- 7-day visual streak strip -->
      <div class="relative z-10 mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
        <div
          v-for="day in 7"
          :key="day"
          class="flex flex-col items-center rounded-xl border py-2 text-[10px] font-bold transition-all"
          :class="
            day <= streakDisplayCount
              ? 'border-amber-400/40 bg-amber-400/15 text-amber-300'
              : 'border-border-subtle bg-surface-1/60 text-tertiary'
          "
        >
          <span class="tabular-nums">روز {{ day.toLocaleString('fa-IR') }}</span>
          <span class="mt-0.5 text-[11px]" dir="ltr">+{{ (15 + Math.min(35, (day - 1) * 5)) }}</span>
        </div>
      </div>
    </div>

    <!-- Missions Card -->
    <div class="surface-card rounded-2xl p-6 md:p-8">
      <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="text-primary text-lg font-bold">مأموریت‌های شنیداری</h3>
          <p class="text-tertiary mt-0.5 text-xs">
            با شنیدن، لایک کردن و اشتراک‌گذاری موسیقی امتیاز و نشان بگیرید
          </p>
        </div>
        <span
          class="bg-spotify/15 text-spotify border-spotify/25 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tabular-nums"
        >
          <Sparkles class="h-3.5 w-3.5" aria-hidden="true" />
          +{{ earnedXP.toLocaleString('fa-IR') }} XP دریافت‌شده
        </span>
      </div>

      <!-- Filter Pills -->
      <div class="mb-5 flex flex-wrap gap-1.5">
        <button
          v-for="f in filterOptions"
          :key="f.key"
          type="button"
          class="cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-all"
          :class="
            activeFilter === f.key
              ? 'bg-spotify text-black shadow-sm'
              : 'bg-surface-2 text-secondary border-border-subtle hover:text-primary border'
          "
          @click="activeFilter = f.key"
        >
          {{ f.label }}
        </button>
      </div>

      <div v-if="!filteredCombined.length" class="text-tertiary py-10 text-center text-sm">
        مأموریتی در این دسته یافت نشد.
      </div>

      <div v-else class="space-y-3.5">
        <div
          v-for="(item, index) in filteredCombined"
          :key="item.challenge.id"
          class="challenge-card border-border-subtle relative overflow-hidden rounded-xl border transition-all duration-300 hover:-translate-y-0.5"
          :class="
            item.progress?.is_completed
              ? 'challenge-card--done bg-spotify/8 border-spotify/30'
              : 'bg-surface-2 hover:border-[var(--accent-primary)]/30'
          "
          :style="{ '--stagger': `${Math.min(index * 55, 385)}ms` }"
        >
          <div class="p-4">
            <div class="flex items-start justify-between gap-4">
              <div class="flex min-w-0 flex-1 items-start gap-3">
                <div
                  class="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300"
                  :class="
                    item.progress?.is_completed
                      ? 'bg-spotify challenge-check-pop text-black shadow-md'
                      : 'bg-surface-3 text-accent'
                  "
                >
                  <Check v-if="item.progress?.is_completed" class="h-5 w-5" aria-hidden="true" />
                  <component
                    :is="challengeIcon(item.challenge.challenge_type)"
                    v-else
                    class="h-4.5 w-4.5"
                    aria-hidden="true"
                  />
                </div>

                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <p class="text-primary text-sm font-bold">{{ item.challenge.title }}</p>
                    <span
                      class="rounded-md px-2 py-0.5 text-[10px] font-bold"
                      :class="
                        isWeekly(item.challenge)
                          ? 'bg-sky-500/15 text-sky-400'
                          : 'bg-emerald-500/15 text-emerald-400'
                      "
                    >
                      {{ isWeekly(item.challenge) ? 'هفتگی' : 'روزانه' }}
                    </span>
                  </div>
                  <p class="text-secondary mt-0.5 text-xs">{{ item.challenge.description }}</p>
                  <p class="text-tertiary mt-1.5 flex items-center gap-1 text-[10px]">
                    <Clock class="h-3 w-3 opacity-70" aria-hidden="true" />
                    {{ timeRemaining(item.challenge.valid_until) }}
                  </p>
                </div>
              </div>

              <div class="flex shrink-0 flex-col items-end gap-2">
                <span
                  class="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-400 tabular-nums"
                  dir="ltr"
                >
                  +{{ item.challenge.xp_reward }} XP
                </span>

                <button
                  v-if="!item.progress?.is_completed"
                  type="button"
                  class="bg-surface-3 hover:bg-spotify hover:text-black text-primary cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors"
                  @click="performMissionAction(item.challenge.challenge_type)"
                >
                  {{ actionLabel(item.challenge.challenge_type) }}
                </button>
              </div>
            </div>

            <!-- Animated progress bar -->
            <div class="mt-3.5">
              <div class="text-tertiary flex items-center justify-between text-[11px]">
                <span class="tabular-nums">
                  {{ (item.progress?.progress || 0).toLocaleString('fa-IR') }} از
                  {{ item.challenge.target_count.toLocaleString('fa-IR') }}
                </span>
                <span
                  v-if="item.progress?.is_completed"
                  class="text-spotify inline-flex items-center gap-1 font-bold"
                >
                  تکمیل شد!
                </span>
                <span v-else class="font-semibold tabular-nums">
                  {{ Math.round(completionPercent(item)).toLocaleString('fa-IR') }}٪
                </span>
              </div>

              <div class="bg-surface-3 mt-1.5 h-2.5 overflow-hidden rounded-full">
                <div
                  class="challenge-bar relative h-full overflow-hidden rounded-full"
                  :class="
                    item.progress?.is_completed
                      ? 'bg-spotify'
                      : 'bg-linear-to-r from-amber-400 to-orange-500'
                  "
                  :style="{ width: `${ready ? completionPercent(item) : 0}%` }"
                >
                  <span
                    v-if="!item.progress?.is_completed && completionPercent(item) > 0"
                    class="challenge-bar-shimmer absolute inset-0"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  Check,
  Clock,
  Flame,
  Heart,
  Megaphone,
  Music,
  Pencil,
  Share2,
  Sparkles,
  Target,
  Upload,
} from 'lucide-vue-next'
import { type Component, computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import type { DailyChallenge, UserChallenge } from '@/services/api/gamification'

const props = withDefaults(
  defineProps<{
    challenges: DailyChallenge[]
    checkedInToday?: boolean
    checkingIn?: boolean
    earnedXP: number
    onCheckIn?: () => void
    progress: UserChallenge[]
    streakDays?: number
  }>(),
  {
    checkedInToday: false,
    checkingIn: false,
    onCheckIn: undefined,
    streakDays: 0,
  },
)

const router = useRouter()
const ready = ref(false)
const activeFilter = ref<'all' | 'completed' | 'daily' | 'weekly'>('all')

const filterOptions: Array<{ key: 'all' | 'completed' | 'daily' | 'weekly'; label: string }> = [
  { key: 'all', label: 'همه' },
  { key: 'daily', label: 'روزانه' },
  { key: 'weekly', label: 'هفتگی' },
  { key: 'completed', label: 'تکمیل‌شده' },
]

onMounted(() => {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      ready.value = true
    })
  })
})

const nextRewardXP = computed(() => {
  const nextDay = props.checkedInToday ? props.streakDays : props.streakDays + 1
  return 15 + Math.min(35, Math.max(0, nextDay - 1) * 5)
})

const streakDisplayCount = computed(() => Math.min(7, Math.max(0, props.streakDays)))

interface ChallengeItem {
  challenge: DailyChallenge
  progress: undefined | UserChallenge
}

const combined = computed<ChallengeItem[]>(() => {
  return props.challenges.map((ch) => ({
    challenge: ch,
    progress: props.progress.find((p) => p.challenge_id === ch.id),
  }))
})

const filteredCombined = computed<ChallengeItem[]>(() => {
  switch (activeFilter.value) {
    case 'completed':
      return combined.value.filter((item) => item.progress?.is_completed)
    case 'daily':
      return combined.value.filter((item) => !isWeekly(item.challenge))
    case 'weekly':
      return combined.value.filter((item) => isWeekly(item.challenge))
    default:
      return combined.value
  }
})

const CHALLENGE_ICONS: Record<string, Component> = {
  contribute: Pencil,
  likes: Heart,
  login: Flame,
  publish: Megaphone,
  shares: Share2,
  streams: Music,
  upload: Upload,
}

function isWeekly(ch: DailyChallenge): boolean {
  if (!ch.valid_from || !ch.valid_until) return false
  const spanDays =
    (new Date(ch.valid_until).getTime() - new Date(ch.valid_from).getTime()) / (1000 * 60 * 60 * 24)
  return spanDays > 2
}

function challengeIcon(type: string): Component {
  return CHALLENGE_ICONS[type] ?? Target
}

function actionLabel(type: string): string {
  switch (type) {
    case 'likes':
      return 'کشف آهنگ'
    case 'login':
      return 'ثبت حضور'
    case 'shares':
      return 'اشتراک‌گذاری'
    case 'streams':
      return 'پخش موسیقی'
    case 'upload':
      return 'آپلود'
    default:
      return 'شروع'
  }
}

function performMissionAction(type: string) {
  if (type === 'login') {
    handleCheckIn()
    return
  }
  if (type === 'upload') {
    void router.push('/upload')
    return
  }
  if (type === 'shares') {
    void router.push('/library')
    return
  }
  void router.push('/explore')
}

function handleCheckIn() {
  if (props.checkedInToday || props.checkingIn) return
  props.onCheckIn?.()
}

function completionPercent(item: ChallengeItem): number {
  if (!item.challenge.target_count) return 0
  const progress = item.progress?.progress || 0
  return Math.min(100, (progress / item.challenge.target_count) * 100)
}

function timeRemaining(dateStr: string): string {
  if (!dateStr) return ''
  const diff = new Date(dateStr).getTime() - Date.now()
  if (diff <= 0) return 'منقضی شده'
  const hours = Math.floor(diff / (1000 * 60 * 60))
  if (hours < 1) return 'به‌زودی به پایان می‌رسد'
  if (hours < 24) return `${hours.toLocaleString('fa-IR')} ساعت باقی‌مانده`
  const days = Math.floor(hours / 24)
  return `${days.toLocaleString('fa-IR')} روز باقی‌مانده`
}
</script>

<style scoped>
.challenge-card {
  animation: challengeRise 480ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--stagger, 0ms);
}

.challenge-bar {
  transition: width 950ms cubic-bezier(0.22, 1, 0.36, 1);
}

.challenge-bar-shimmer {
  background: linear-gradient(
    105deg,
    transparent 20%,
    rgba(255, 255, 255, 0.45) 50%,
    transparent 80%
  );
  transform: translateX(-100%);
  animation: challengeShimmer 2.6s ease-in-out infinite;
}

.challenge-check-pop {
  animation: challengePop 500ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes challengeRise {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes challengeShimmer {
  0% {
    transform: translateX(-120%);
  }
  65%,
  100% {
    transform: translateX(120%);
  }
}

@keyframes challengePop {
  0% {
    transform: scale(0.75);
  }
  60% {
    transform: scale(1.12);
  }
  100% {
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .challenge-card,
  .challenge-bar-shimmer,
  .challenge-check-pop {
    animation: none !important;
  }
  .challenge-bar {
    transition: none !important;
  }
}
</style>
