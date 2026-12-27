<template>
  <div class="mx-auto max-w-5xl space-y-6 px-4 pt-10 pb-24 md:px-8 md:pt-14" dir="rtl">
    <!-- Header -->
    <div class="gamif-header text-center">
      <div
        class="bg-spotify/15 text-spotify border-spotify/25 mb-3 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold"
      >
        <Trophy class="h-3.5 w-3.5" aria-hidden="true" />
        باشگاه شنوندگان MUSE
      </div>
      <h1 class="text-primary text-3xl font-black tracking-tight md:text-4xl">
        مسیر موسیقایی و دستاوردها
      </h1>
      <p class="text-secondary mt-2 text-sm">
        موسیقی‌های تازه کشف کنید، نشان‌ها را باز کنید و پیشرفت خود را دنبال کنید.
      </p>
    </div>

    <!-- Single Hero XP Bar (avatar, level, title, rank, shimmer bar) -->
    <GamificationXPBar :profile="profile" />

    <!-- Animated Stats Row -->
    <div class="grid grid-cols-2 gap-3 text-center sm:grid-cols-4 md:gap-4">
      <div
        class="gamif-stat bg-surface-2 border-border-subtle rounded-2xl border p-4 transition-transform duration-300 hover:-translate-y-0.5"
        style="--stagger: 60ms"
      >
        <div class="text-tertiary flex items-center justify-center gap-1 text-[11px] font-medium">
          <Sparkles class="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
          امتیاز کل
        </div>
        <div class="text-primary mt-1.5 text-xl font-black tabular-nums md:text-2xl" dir="ltr">
          {{ formatXP(profile?.total_xp ?? 0) }}
        </div>
      </div>

      <div
        class="gamif-stat bg-surface-2 border-border-subtle rounded-2xl border p-4 transition-transform duration-300 hover:-translate-y-0.5"
        style="--stagger: 100ms"
      >
        <div class="text-tertiary flex items-center justify-center gap-1 text-[11px] font-medium">
          <Flame class="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
          استمرار
        </div>
        <div class="text-primary mt-1.5 text-xl font-black tabular-nums md:text-2xl">
          {{ (profile?.streak_days ?? 0).toLocaleString('fa-IR') }} روز
        </div>
      </div>

      <div
        class="gamif-stat bg-surface-2 border-border-subtle rounded-2xl border p-4 transition-transform duration-300 hover:-translate-y-0.5"
        style="--stagger: 140ms"
      >
        <div class="text-tertiary flex items-center justify-center gap-1 text-[11px] font-medium">
          <Award class="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          نشان‌ها
        </div>
        <div class="text-primary mt-1.5 text-xl font-black tabular-nums md:text-2xl">
          {{ earnedBadgeCount.toLocaleString('fa-IR') }}
        </div>
      </div>

      <div
        class="gamif-stat bg-surface-2 border-border-subtle rounded-2xl border p-4 transition-transform duration-300 hover:-translate-y-0.5"
        style="--stagger: 180ms"
      >
        <div class="text-tertiary flex items-center justify-center gap-1 text-[11px] font-medium">
          <Target class="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          مأموریت‌ها
        </div>
        <div class="text-primary mt-1.5 text-xl font-black tabular-nums md:text-2xl">
          {{ completedChallenges.toLocaleString('fa-IR') }}/{{
            (challengesData.challenges?.length || 0).toLocaleString('fa-IR')
          }}
        </div>
      </div>
    </div>

    <!-- Smart Suggestion Banner -->
    <div
      v-if="smartSuggestion"
      class="gamif-stat border-teal-400/20 bg-gradient-to-l from-teal-500/10 via-surface-2 to-surface-2 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between md:p-5"
      style="--stagger: 210ms"
    >
      <div class="flex items-start gap-3">
        <div
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-400/15 text-teal-300"
        >
          <Sparkles class="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p class="text-xs font-black text-teal-300">پیشنهاد هوشمند امروز</p>
          <p class="text-primary mt-0.5 text-sm font-bold">{{ smartSuggestion.title }}</p>
          <p class="text-secondary mt-0.5 text-xs">{{ smartSuggestion.description }}</p>
        </div>
      </div>
      <RouterLink
        :to="smartSuggestion.route"
        class="bg-surface-3 hover:bg-teal-400 hover:text-black text-primary inline-flex shrink-0 items-center justify-center rounded-xl px-4 py-2 text-xs font-bold transition-colors"
      >
        {{ smartSuggestion.cta }}
      </RouterLink>
    </div>

    <!-- Tabs -->
    <div class="bg-surface-2 border-border-subtle flex gap-1 rounded-2xl border p-1.5">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        class="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all duration-200 sm:text-sm"
        :class="
          activeTab === tab.key
            ? 'bg-spotify text-black shadow-md'
            : 'text-secondary hover:text-primary hover:bg-surface-3/60'
        "
        @click="activeTab = tab.key"
      >
        <component :is="tab.icon" class="hidden h-4 w-4 sm:block" aria-hidden="true" />
        {{ tab.label }}
      </button>
    </div>

    <!-- Smooth Tab Transition -->
    <Transition v-if="!loading" name="gamif-tab" mode="out-in">
      <KeepAlive>
        <component :is="activeComponent" v-bind="activeProps as any" :key="activeTab" />
      </KeepAlive>
    </Transition>

    <!-- Loading state -->
    <div v-else class="space-y-4">
      <SkeletonLoader variant="card" />
      <SkeletonLoader variant="card" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Award, Flame, History, Sparkles, Target, Trophy } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

import type {
  BadgesResponse,
  ChallengesResponse,
  GamificationProfile,
  LeaderboardEntry,
  XPHistoryResponse,
} from '@/services/api/gamification'

import { SkeletonLoader } from '@/components/common'
import GamificationBadges from '@/components/gamification/GamificationBadges.vue'
import GamificationChallenges from '@/components/gamification/GamificationChallenges.vue'
import GamificationHistory from '@/components/gamification/GamificationHistory.vue'
import GamificationLeaderboard from '@/components/gamification/GamificationLeaderboard.vue'
import GamificationXPBar from '@/components/gamification/GamificationXPBar.vue'
import { useGamificationApi } from '@/services/api/gamification'

const api = useGamificationApi()

const loading = ref(true)
const checkingIn = ref(false)
const profile = ref<GamificationProfile | null>(null)
const badgesData = ref<BadgesResponse>({ all: [], mine: [] })
const challengesData = ref<ChallengesResponse>({ challenges: [], earned_xp: 0, progress: [] })
const leaderboardData = ref<LeaderboardEntry[]>([])
const historyData = ref<XPHistoryResponse>({ items: [], limit: 20, offset: 0, total: 0 })

const completedChallenges = computed(
  () => challengesData.value.progress.filter((p) => p.is_completed).length,
)

const earnedBadgeCount = computed(
  () => badgesData.value.mine?.length || profile.value?.badges?.length || 0,
)

const smartSuggestion = computed(() => {
  const p = profile.value
  if (!p) return null
  if (!p.checked_in_today) {
    return {
      cta: 'ثبت حضور',
      description: 'با ثبت حضور روزانه، امتیاز اضافه و پاداش استمرار دریافت کنید.',
      route: '/gamification',
      title: p.streak_days ? `روز ${p.streak_days + 1} استمرار را حفظ کنید` : 'اولین استمرار خود را شروع کنید',
    }
  }
  if (p.streak_days && p.streak_days < 7) {
    return {
      cta: 'کشف موسیقی',
      description: `فقط ${(7 - p.streak_days).toLocaleString('fa-IR')} روز تا نشان «استمرار ۷ روزه» فاصله دارید.`,
      route: '/explore',
      title: 'یک قدم نزدیک‌تر به نشان هفتگی',
    }
  }
  if (completedChallenges.value < (challengesData.value.challenges?.length || 0)) {
    return {
      cta: 'حال‌وهوای من',
      description: 'با کشف ۲ آهنگ تازه در کاوشگر حال‌وهوا، مأموریت‌های امروز را سریع‌تر تمام کنید.',
      route: '/ai/mood-explorer',
      title: 'پیشنهاد ویژه برای تکمیل مأموریت‌ها',
    }
  }
  return {
    cta: 'پیشنهاد تصادفی',
    description: 'همه مأموریت‌های امروز تمام شد! حالا یک موسیقی خارج از سلیقه همیشگی کشف کنید.',
    route: '/ai/mood-explorer',
    title: 'عالی بود — وقت کشف تازه است',
  }
})

function formatXP(xp: number): string {
  if (xp >= 1000) return `${(xp / 1000).toFixed(1)}k`
  return xp.toLocaleString('fa-IR')
}

const tabs = [
  { icon: Target, key: 'challenges', label: 'مأموریت‌ها' },
  { icon: Award, key: 'badges', label: 'نشان‌ها' },
  { icon: Trophy, key: 'leaderboard', label: 'رتبه‌بندی' },
  { icon: History, key: 'history', label: 'تاریخچه امتیاز' },
]

const activeTab = ref('challenges')

const activeComponent = computed(() => {
  switch (activeTab.value) {
    case 'badges':
      return GamificationBadges
    case 'challenges':
      return GamificationChallenges
    case 'history':
      return GamificationHistory
    case 'leaderboard':
      return GamificationLeaderboard
    default:
      return GamificationChallenges
  }
})

const leaderboardType = ref('weekly')

const LEADERBOARD_TYPE_MAP: Record<string, string> = {
  all: 'all',
  friends: 'friends',
  monthly: 'xp_monthly',
  streams: 'streams',
  weekly: 'xp_weekly',
}

const activeProps = computed(() => {
  switch (activeTab.value) {
    case 'badges':
      return {
        allBadges: badgesData.value.all ?? [],
        onUpdateFeatured: onUpdateFeaturedBadges,
        userBadges: badgesData.value.mine ?? [],
      }
    case 'challenges':
      return {
        challenges: challengesData.value.challenges,
        checkedInToday: Boolean(profile.value?.checked_in_today),
        checkingIn: checkingIn.value,
        earnedXP: challengesData.value.earned_xp,
        onCheckIn: handleCheckIn,
        progress: challengesData.value.progress,
        streakDays: profile.value?.streak_days ?? 0,
      }
    case 'history':
      return {
        items: historyData.value.items,
        total: historyData.value.total,
      }
    case 'leaderboard':
      return {
        entries: leaderboardData.value,
        onToggleOptOut: onToggleLeaderboardOptOut,
        onTypeChange: onLeaderboardTypeChange,
        optOut: Boolean(profile.value?.leaderboard_opt_out),
        type: leaderboardType.value,
        userId: profile.value?.user_id,
        userRank: profile.value?.rank,
      }
    default:
      return {}
  }
})

function onLeaderboardTypeChange(type: string) {
  leaderboardType.value = type
  const apiType = LEADERBOARD_TYPE_MAP[type] ?? type
  api.getLeaderboard({ limit: 50, type: apiType }).then((res) => {
    if (res) leaderboardData.value = res.entries
  })
}

async function onToggleLeaderboardOptOut(optOut: boolean) {
  if (!profile.value) return
  const prev = Boolean(profile.value.leaderboard_opt_out)
  profile.value = { ...profile.value, leaderboard_opt_out: optOut }
  try {
    await api.updatePreferences(optOut)
    onLeaderboardTypeChange(leaderboardType.value)
  } catch {
    profile.value = { ...profile.value, leaderboard_opt_out: prev }
  }
}

async function handleCheckIn() {
  if (checkingIn.value || profile.value?.checked_in_today) return
  checkingIn.value = true
  try {
    const res = await api.checkIn()
    if (res && profile.value) {
      profile.value = {
        ...profile.value,
        checked_in_today: true,
        level: res.level,
        streak_days: res.streak_days,
        total_xp: res.total_xp,
        current_xp: res.total_xp,
      }
    }
    const [challengesRes, historyRes] = await Promise.allSettled([
      api.getChallenges(),
      api.getHistory({ limit: 30, offset: 0 }),
    ])
    if (challengesRes.status === 'fulfilled' && challengesRes.value) challengesData.value = challengesRes.value
    if (historyRes.status === 'fulfilled' && historyRes.value) historyData.value = historyRes.value
  } finally {
    checkingIn.value = false
  }
}

async function onUpdateFeaturedBadges(badgeIds: string[]) {
  const prev = badgesData.value.mine.map((b) => ({ ...b }))
  badgesData.value.mine = badgesData.value.mine.map((b) => ({
    ...b,
    is_displayed: badgeIds.includes(b.badge_id),
  }))
  try {
    await api.setFeaturedBadges(badgeIds)
  } catch {
    badgesData.value.mine = prev
  }
}

const CHALLENGE_POLL_MS = 12_000
let pollTimer: ReturnType<typeof setInterval> | undefined

async function refreshChallenges() {
  const res = await api.getChallenges()
  if (res) challengesData.value = res
}

watch(activeTab, (tab) => {
  clearInterval(pollTimer)
  if (tab === 'challenges') {
    refreshChallenges()
    pollTimer = setInterval(refreshChallenges, CHALLENGE_POLL_MS)
  }
})

const PROFILE_POLL_MS = 30_000
let profileTimer: ReturnType<typeof setInterval> | undefined

async function refreshProfile() {
  const res = await api.getProfile()
  if (res) profile.value = res
}

onMounted(async () => {
  profileTimer = setInterval(refreshProfile, PROFILE_POLL_MS)
  try {
    const [profileRes, badgesRes, challengesRes, leaderboardRes, historyRes] = await Promise.allSettled([
      api.getProfile(),
      api.getBadges(),
      api.getChallenges(),
      api.getLeaderboard({ limit: 50, type: 'xp_weekly' }),
      api.getHistory({ limit: 30, offset: 0 }),
    ])
    if (profileRes.status === 'fulfilled' && profileRes.value) profile.value = profileRes.value
    if (badgesRes.status === 'fulfilled' && badgesRes.value) badgesData.value = badgesRes.value
    if (challengesRes.status === 'fulfilled' && challengesRes.value) challengesData.value = challengesRes.value
    if (leaderboardRes.status === 'fulfilled' && leaderboardRes.value) leaderboardData.value = leaderboardRes.value.entries
    if (historyRes.status === 'fulfilled' && historyRes.value) historyData.value = historyRes.value
  } catch (err) {
    console.error('Failed to load gamification data:', err)
  } finally {
    loading.value = false
  }
})

onUnmounted(() => {
  clearInterval(pollTimer)
  clearInterval(profileTimer)
})
</script>

<style scoped>
.gamif-header {
  animation: gamifFadeDown 450ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.gamif-stat {
  animation: gamifRiseIn 460ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--stagger, 0ms);
}

.gamif-tab-enter-active,
.gamif-tab-leave-active {
  transition:
    opacity 220ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.gamif-tab-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.gamif-tab-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@keyframes gamifFadeDown {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes gamifRiseIn {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (prefers-reduced-motion: reduce) {
  .gamif-header,
  .gamif-stat {
    animation: none !important;
  }
  .gamif-tab-enter-active,
  .gamif-tab-leave-active {
    transition: none !important;
  }
}
</style>
