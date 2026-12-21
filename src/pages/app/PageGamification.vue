<template>
  <div class="mx-auto max-w-5xl space-y-6 px-4 pt-16 pb-24 md:px-8" dir="rtl">
    <!-- Header -->
    <div class="text-center">
      <h1 class="text-primary text-3xl font-black md:text-4xl">مسیر موسیقایی و دستاوردها</h1>
      <p class="text-secondary mt-2 text-sm">
        موسیقی‌های تازه کشف کنید، نشان‌ها را باز کنید و پیشرفت خود را دنبال کنید.
      </p>
    </div>

    <!-- Profile & Stats -->
    <div class="surface-card rounded-2xl p-6 md:p-8">
      <div class="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <!-- User Profile -->
        <div class="flex flex-1 items-center gap-4">
          <div class="relative">
            <div class="from-spotify to-spotify/60 h-16 w-16 rounded-full bg-gradient-to-br p-0.5">
              <div
                class="bg-surface-2 flex h-full w-full items-center justify-center rounded-full"
              >
                <span class="text-primary text-xl font-bold">{{
                  profile?.username?.charAt(0) || 'ک'
                }}</span>
              </div>
            </div>
            <div
              class="absolute -bottom-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full bg-green-500 text-white ring-2 ring-[var(--surface-2)]"
            >
              <span class="text-[10px]">✓</span>
            </div>
          </div>
          <div class="min-w-0 flex-1">
            <h2 class="text-primary truncate text-lg font-bold">
              {{ profile?.username || 'مهمان' }}
            </h2>
            <p class="text-secondary text-sm">
              سطح {{ (profile?.level || 1).toLocaleString('fa-IR') }}
              <span v-if="profile?.title_persian">• {{ profile.title_persian }}</span>
              • رتبه #{{ profile?.rank ? profile.rank.toLocaleString('fa-IR') : '—' }}
            </p>
          </div>
        </div>

        <!-- Stats Grid -->
        <div class="grid flex-1 grid-cols-3 gap-3 text-center">
          <!-- XP -->
          <div class="bg-surface-2 border-border-subtle rounded-xl border p-3">
            <div class="text-tertiary text-[11px] font-medium">امتیاز کل</div>
            <div class="text-primary mt-1 text-lg font-bold" dir="ltr">
              {{ formatXP(profile?.total_xp ?? 0) }}
            </div>
          </div>
          <!-- Badges -->
          <div class="bg-surface-2 border-border-subtle rounded-xl border p-3">
            <div class="text-tertiary text-[11px] font-medium">نشان‌ها</div>
            <div class="text-primary mt-1 text-lg font-bold">
              {{ (profile?.badges?.length || 0).toLocaleString('fa-IR') }}
            </div>
          </div>
          <!-- Challenges -->
          <div class="bg-surface-2 border-border-subtle rounded-xl border p-3">
            <div class="text-tertiary text-[11px] font-medium">مأموریت‌ها</div>
            <div class="text-primary mt-1 text-lg font-bold">
              {{ completedChallenges.toLocaleString('fa-IR') }}/{{
                (challengesData.challenges?.length || 0).toLocaleString('fa-IR')
              }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- XP Bar -->
    <GamificationXPBar :profile="profile" />

    <!-- Tabs -->
    <div class="bg-surface-2 border-border-subtle flex gap-1 rounded-xl border p-1">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        class="flex-1 cursor-pointer rounded-lg py-2.5 text-xs font-semibold transition-colors sm:text-sm"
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

    <KeepAlive>
      <component :is="activeComponent" v-bind="activeProps as any" :key="activeTab" />
    </KeepAlive>

    <!-- Loading state -->
    <div v-if="loading" class="space-y-4">
      <SkeletonLoader variant="card" class="mx-auto max-w-md" />
      <SkeletonLoader variant="card" />
      <SkeletonLoader variant="card" />
    </div>
  </div>
</template>

<script setup lang="ts">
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
const profile = ref<GamificationProfile | null>(null)
const badgesData = ref<BadgesResponse>({ all: [], mine: [] })
const challengesData = ref<ChallengesResponse>({ challenges: [], earned_xp: 0, progress: [] })
const leaderboardData = ref<LeaderboardEntry[]>([])
const historyData = ref<XPHistoryResponse>({ items: [], limit: 20, offset: 0, total: 0 })

const completedChallenges = computed(
  () => challengesData.value.progress.filter((p) => p.is_completed).length,
)

function formatXP(xp: number): string {
  if (xp >= 1000) return `${(xp / 1000).toFixed(1)}k`
  return xp.toLocaleString('fa-IR')
}

const tabs = [
  { key: 'challenges', label: 'مأموریت‌ها' },
  { key: 'badges', label: 'نشان‌ها' },
  { key: 'leaderboard', label: 'رتبه‌بندی' },
  { key: 'history', label: 'تاریخچه امتیاز' },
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

/** Map frontend leaderboard tab keys to backend API types. */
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
        earnedXP: challengesData.value.earned_xp,
        progress: challengesData.value.progress,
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

function onLeaderboardTypeChange(type: string) {
  leaderboardType.value = type
  const apiType = LEADERBOARD_TYPE_MAP[type] ?? type
  api.getLeaderboard({ limit: 50, type: apiType }).then((res) => {
    if (res) leaderboardData.value = res.entries
  })
}

// ─── Live polling for challenges ─────────────────────────────
// Challenges progress is updated in the backend as the user
// performs actions (playing tracks, liking songs, etc.). Poll
// every 12 seconds so the user sees their progress update live.
const CHALLENGE_POLL_MS = 12_000
let pollTimer: ReturnType<typeof setInterval> | undefined

async function refreshChallenges() {
  const res = await api.getChallenges()
  if (res) challengesData.value = res
}

// Poll only when the challenges tab is visible
watch(activeTab, (tab) => {
  clearInterval(pollTimer)
  if (tab === 'challenges') {
    refreshChallenges() // immediate refresh on tab switch
    pollTimer = setInterval(refreshChallenges, CHALLENGE_POLL_MS)
  }
})

onUnmounted(() => clearInterval(pollTimer))

// ─── Profile auto-refresh (XP/level updates after plays) ────
const PROFILE_POLL_MS = 30_000
let profileTimer: ReturnType<typeof setInterval> | undefined

async function refreshProfile() {
  const res = await api.getProfile()
  if (res) profile.value = res
}

onMounted(() => {
  profileTimer = setInterval(refreshProfile, PROFILE_POLL_MS)
})

onUnmounted(() => clearInterval(profileTimer))

// ─── Initial load ────────────────────────────────────────────
onMounted(async () => {
  try {
    const [profileRes, badgesRes, challengesRes, leaderboardRes, historyRes] = await Promise.all([
      api.getProfile(),
      api.getBadges(),
      api.getChallenges(),
      api.getLeaderboard({ limit: 50, type: 'xp_weekly' }),
      api.getHistory({ limit: 30, offset: 0 }),
    ])
    if (profileRes) profile.value = profileRes
    if (badgesRes) badgesData.value = badgesRes
    if (challengesRes) challengesData.value = challengesRes
    if (leaderboardRes) leaderboardData.value = leaderboardRes.entries
    if (historyRes) historyData.value = historyRes
  } catch (err) {
    console.error('Failed to load gamification data:', err)
  } finally {
    loading.value = false
  }
})
</script>
