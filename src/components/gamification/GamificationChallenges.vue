<template>
  <div class="surface-card rounded-2xl p-6 md:p-8" dir="rtl">
    <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 class="text-primary text-lg font-bold">مأموریت‌های شنیداری</h3>
        <p class="text-tertiary mt-0.5 text-xs">با شنیدن و کشف موسیقی، مأموریت‌ها را کامل کنید</p>
      </div>
      <span
        class="bg-spotify/15 text-spotify border-spotify/25 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tabular-nums"
      >
        <Sparkles class="h-3.5 w-3.5" aria-hidden="true" />
        +{{ earnedXP.toLocaleString('fa-IR') }} XP دریافت‌شده
      </span>
    </div>

    <div v-if="!challenges.length" class="text-tertiary py-10 text-center text-sm">
      در حال حاضر مأموریت فعالی ثبت نشده است.
    </div>

    <div v-else class="space-y-3.5">
      <div
        v-for="(item, index) in combined"
        :key="item.challenge.id"
        class="challenge-card border-border-subtle relative overflow-hidden rounded-xl border transition-all duration-300 hover:-translate-y-0.5"
        :class="
          item.progress?.is_completed
            ? 'challenge-card--done bg-spotify/8 border-spotify/30'
            : 'bg-surface-2 hover:border-[var(--accent-primary)]/30'
        "
        :style="{ '--stagger': `${Math.min(index * 60, 420)}ms` }"
      >
        <div class="p-4">
          <div class="flex items-start justify-between gap-4">
            <div class="flex min-w-0 flex-1 items-start gap-3">
              <!-- Challenge type icon -->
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
                  v-else
                  :is="challengeIcon(item.challenge.challenge_type)"
                  class="h-4.5 w-4.5"
                  aria-hidden="true"
                />
              </div>

              <div class="min-w-0 flex-1">
                <p class="text-primary text-sm font-bold">{{ item.challenge.title }}</p>
                <p class="text-secondary mt-0.5 text-xs">{{ item.challenge.description }}</p>
                <!-- Time remaining -->
                <p class="text-tertiary mt-1.5 flex items-center gap-1 text-[10px]">
                  <Clock class="h-3 w-3 opacity-70" aria-hidden="true" />
                  {{ timeRemaining(item.challenge.valid_until) }}
                </p>
              </div>
            </div>

            <div class="shrink-0 text-left">
              <span
                class="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-500 tabular-nums"
                dir="ltr"
              >
                +{{ item.challenge.xp_reward }} XP
              </span>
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
</template>

<script setup lang="ts">
import {
  Check,
  Clock,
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

import type { DailyChallenge, UserChallenge } from '@/services/api/gamification'

const props = defineProps<{
  challenges: DailyChallenge[]
  earnedXP: number
  progress: UserChallenge[]
}>()

const ready = ref(false)

onMounted(() => {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      ready.value = true
    })
  })
})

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
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes challengeShimmer {
  0% { transform: translateX(-120%); }
  65%, 100% { transform: translateX(120%); }
}

@keyframes challengePop {
  0% { transform: scale(0.75); }
  60% { transform: scale(1.12); }
  100% { transform: scale(1); }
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
