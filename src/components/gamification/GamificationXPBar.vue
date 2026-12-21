<template>
  <div v-if="profile" class="surface-card rounded-2xl p-6 md:p-8" dir="rtl">
    <div class="flex items-center gap-5">
      <!-- Avatar -->
      <div class="relative h-16 w-16 shrink-0 md:h-20 md:w-20">
        <div class="ring-spotify/30 bg-surface-3 h-full w-full overflow-hidden rounded-2xl ring-2">
          <img
            v-if="profile.avatar_url"
            :src="profile.avatar_url"
            :alt="profile.username"
            class="h-full w-full object-cover"
            @error="onImgError"
          />
          <div
            v-else
            class="text-tertiary flex h-full w-full items-center justify-center text-xl font-bold"
          >
            {{ profile.username.charAt(0).toUpperCase() }}
          </div>
        </div>
        <!-- Level badge -->
        <div
          class="bg-spotify absolute -bottom-1 -left-1 flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-black shadow-lg md:h-8 md:w-8 md:text-xs"
        >
          {{ profile.level }}
        </div>
      </div>

      <!-- Info -->
      <div class="min-w-0 flex-1">
        <p class="text-primary truncate text-lg font-bold md:text-xl">{{ profile.username }}</p>
        <p class="text-secondary text-sm">{{ profile.title_persian }} · {{ profile.title }}</p>
        <p class="text-tertiary mt-0.5 text-xs">
          رتبه #{{ profile.rank > 0 ? profile.rank.toLocaleString('fa-IR') : '—' }} ·
          {{ profile.total_xp.toLocaleString('fa-IR') }} XP
        </p>
      </div>
    </div>

    <!-- XP Progress bar -->
    <div class="mt-5">
      <div class="text-secondary flex items-center justify-between text-xs">
        <span>سطح {{ profile.level.toLocaleString('fa-IR') }}</span>
        <span dir="ltr">
          {{ profile.current_xp.toLocaleString('fa-IR') }} /
          {{ profile.next_level_xp.toLocaleString('fa-IR') }} XP
        </span>
      </div>
      <div class="bg-surface-3 mt-2 h-2 overflow-hidden rounded-full">
        <div
          class="from-spotify to-aurora-blue h-full rounded-full bg-linear-to-r transition-all duration-1000 ease-out"
          :style="{ width: `${progressPercent}%` }"
        />
      </div>
      <p class="text-tertiary mt-1.5 text-[11px]">
        {{ xpToNextLevel.toLocaleString('fa-IR') }} امتیاز تا سطح بعدی
      </p>
    </div>
  </div>

  <div v-else class="surface-card flex items-center gap-4 rounded-2xl p-6" dir="rtl">
    <div class="bg-surface-3 h-16 w-16 animate-pulse rounded-2xl" />
    <div class="flex-1 space-y-2">
      <div class="bg-surface-3 h-5 w-32 animate-pulse rounded" />
      <div class="bg-surface-3 h-4 w-48 animate-pulse rounded" />
      <div class="bg-surface-3 h-2 w-full animate-pulse rounded" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { GamificationProfile } from '@/services/api/gamification'

import { onImgError } from '@/utils/helpers'

const props = defineProps<{
  profile: GamificationProfile | null
}>()

const progressPercent = computed(() => {
  if (!props.profile) return 0
  const current = props.profile.current_xp
  const next = props.profile.next_level_xp
  const prev = props.profile.level <= 1 ? 0 : xpForLevel(props.profile.level - 1)
  const range = next - prev
  if (range <= 0) return 100
  return Math.min(100, ((current - prev) / range) * 100)
})

const xpToNextLevel = computed(() => {
  if (!props.profile) return 0
  return Math.max(0, props.profile.next_level_xp - props.profile.current_xp)
})

// Must match the backend CalculateLevel() in internal/modules/gamification/model.go
const XP_LEVELS: Array<{ level: number; xpRequired: number }> = [
  { level: 1, xpRequired: 0 },
  { level: 2, xpRequired: 100 },
  { level: 3, xpRequired: 520 },
  { level: 4, xpRequired: 1600 },
  { level: 5, xpRequired: 3900 },
  { level: 6, xpRequired: 8000 },
  { level: 7, xpRequired: 14000 },
  { level: 8, xpRequired: 22000 },
  { level: 9, xpRequired: 33000 },
  { level: 10, xpRequired: 48000 },
  { level: 11, xpRequired: 66000 },
  { level: 12, xpRequired: 88000 },
  { level: 13, xpRequired: 115000 },
  { level: 14, xpRequired: 147000 },
  { level: 15, xpRequired: 185000 },
  { level: 16, xpRequired: 230000 },
  { level: 17, xpRequired: 283000 },
  { level: 18, xpRequired: 345000 },
  { level: 19, xpRequired: 417000 },
  { level: 20, xpRequired: 500000 },
]

function xpForLevel(level: number): number {
  const found = XP_LEVELS.find((l) => l.level === level)
  return found ? found.xpRequired : (XP_LEVELS[0]?.xpRequired ?? 0)
}
</script>
