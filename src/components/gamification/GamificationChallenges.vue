<template>
  <div class="surface-card rounded-2xl p-6 md:p-8" dir="rtl">
    <div class="mb-6 flex items-center justify-between">
      <h3 class="text-primary text-lg font-bold">مأموریت‌های شنیداری</h3>
      <span class="bg-accent-subtle text-accent rounded-full px-2.5 py-0.5 text-xs font-medium">
        +{{ earnedXP.toLocaleString('fa-IR') }} XP دریافت‌شده
      </span>
    </div>

    <div v-if="!challenges.length" class="text-tertiary py-8 text-center text-sm">
      در حال حاضر مأموریت فعالی ثبت نشده است.
    </div>

    <div v-else class="space-y-4">
      <div
        v-for="item in combined"
        :key="item.challenge.id"
        class="border-border-subtle overflow-hidden rounded-xl border transition-transform duration-300"
        :class="item.progress?.is_completed ? 'bg-accent-subtle' : 'bg-surface-2'"
      >
        <div class="p-4">
          <div class="flex items-start justify-between gap-4">
            <div class="flex min-w-0 flex-1 items-start gap-3">
              <!-- Challenge type icon -->
              <div
                class="bg-surface-3 text-accent mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              >
                <component :is="challengeIcon(item.challenge.challenge_type)" class="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div class="min-w-0 flex-1">
                <p class="text-primary text-sm font-semibold">{{ item.challenge.title }}</p>
                <p class="text-secondary mt-0.5 text-xs">{{ item.challenge.description }}</p>
                <!-- Time remaining -->
                <p class="text-tertiary mt-1 text-[10px]">
                  {{ timeRemaining(item.challenge.valid_until) }}
                </p>
              </div>
            </div>
            <div class="shrink-0 text-right">
              <span
                class="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-xs font-medium text-amber-500"
              >
                +{{ item.challenge.xp_reward }} XP
              </span>
            </div>
          </div>

          <!-- Progress bar -->
          <div class="mt-3">
            <div class="text-tertiary flex items-center justify-between text-[11px]">
              <span
                >{{ (item.progress?.progress || 0).toLocaleString('fa-IR') }} از
                {{ item.challenge.target_count.toLocaleString('fa-IR') }}</span
              >
              <span v-if="item.progress?.is_completed" class="text-accent font-medium"
                >تکمیل شد!</span
              >
            </div>
            <div class="bg-surface-3 mt-1.5 h-2 overflow-hidden rounded-full">
              <div
                class="h-full rounded-full transition-transform duration-700"
                :class="
                  item.progress?.is_completed
                    ? 'bg-spotify'
                    : 'bg-linear-to-r from-amber-400 to-orange-500'
                "
                :style="{ width: `${completionPercent(item)}%` }"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Heart, Megaphone, Music, Pencil, Share2, Target, Upload } from 'lucide-vue-next'
import { type Component, computed } from 'vue'

import type { DailyChallenge, UserChallenge } from '@/services/api/gamification'

const props = defineProps<{
  challenges: DailyChallenge[]
  earnedXP: number
  progress: UserChallenge[]
}>()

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

const CHALLENGE_ICONS: Record<string, Component> = {
  contribute: Pencil,
  likes: Heart,
  publish: Megaphone,
  shares: Share2,
  streams: Music,
  upload: Upload,
}

function challengeIcon(type: string): Component {
  return CHALLENGE_ICONS[type] ?? Target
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
