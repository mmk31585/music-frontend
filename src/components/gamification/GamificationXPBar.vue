<template>
  <div
    v-if="profile"
    class="gamif-xp-card surface-card relative overflow-hidden rounded-2xl p-6 md:p-8"
    dir="rtl"
  >
    <!-- Ambient floating glow orbs -->
    <div class="gamif-orb gamif-orb--primary pointer-events-none" aria-hidden="true" />
    <div class="gamif-orb gamif-orb--secondary pointer-events-none" aria-hidden="true" />

    <!-- Celebration sparks when XP increases -->
    <div v-if="showBurst" class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <span
        v-for="n in 10"
        :key="n"
        class="gamif-spark"
        :style="sparkStyle(n)"
      />
    </div>

    <div class="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center">
      <!-- Avatar + Pulsing Level Emblem -->
      <div class="relative h-18 w-18 shrink-0 md:h-22 md:w-22">
        <div
          class="gamif-level-ring absolute -inset-1 rounded-3xl opacity-75"
          aria-hidden="true"
        />
        <div class="bg-surface-3 relative h-full w-full overflow-hidden rounded-2xl ring-2 ring-[var(--accent-primary)]/40">
          <img
            v-if="profile.avatar_url"
            :src="profile.avatar_url"
            :alt="profile.username"
            class="h-full w-full object-cover"
            @error="onImgError"
          />
          <div
            v-else
            class="text-primary from-surface-3 to-surface-2 flex h-full w-full items-center justify-center bg-gradient-to-br text-2xl font-black"
          >
            {{ profile.username.charAt(0).toUpperCase() }}
          </div>
        </div>
        <!-- Level badge -->
        <div
          class="gamif-level-pill bg-spotify absolute -bottom-1.5 -left-1.5 flex h-8 w-8 items-center justify-center rounded-full text-xs font-black text-black shadow-lg ring-2 ring-[var(--surface-2)] md:h-9 md:w-9 md:text-sm"
          :class="{ 'gamif-pop': levelJustChanged }"
        >
          {{ profile.level.toLocaleString('fa-IR') }}
        </div>
      </div>

      <!-- Identity & XP -->
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <p class="text-primary truncate text-xl font-black md:text-2xl">{{ profile.username }}</p>
          <span
            v-if="profile.title_persian"
            class="bg-spotify/15 text-spotify border-spotify/25 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
          >
            <Sparkles class="h-3 w-3" aria-hidden="true" />
            {{ profile.title_persian }}
          </span>
        </div>

        <p class="text-secondary mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
          <span>{{ profile.title }}</span>
          <span class="opacity-40">•</span>
          <span>
            رتبه #{{ profile.rank > 0 ? profile.rank.toLocaleString('fa-IR') : '—' }}
          </span>
          <span class="opacity-40">•</span>
          <span class="font-semibold text-[var(--accent-primary)]" dir="ltr">
            {{ animatedXP.toLocaleString('fa-IR') }} XP
          </span>
        </p>

        <!-- XP Progress bar -->
        <div class="mt-4">
          <div class="text-secondary flex items-center justify-between text-xs font-medium">
            <span class="flex items-center gap-1.5">
              <span>سطح {{ profile.level.toLocaleString('fa-IR') }}</span>
              <span class="text-tertiary">→</span>
              <span>سطح {{ (profile.level + 1).toLocaleString('fa-IR') }}</span>
            </span>
            <span class="font-semibold tabular-nums" dir="ltr">
              {{ profile.current_xp.toLocaleString('fa-IR') }} /
              {{ profile.next_level_xp.toLocaleString('fa-IR') }} XP
            </span>
          </div>

          <div class="bg-surface-3 relative mt-2 h-3 overflow-hidden rounded-full p-0.5">
            <div
              class="gamif-xp-fill from-spotify via-emerald-400 to-aurora-blue relative h-full overflow-hidden rounded-full bg-linear-to-r"
              :style="{ width: `${displayedPercent}%` }"
            >
              <span class="gamif-shimmer absolute inset-0" aria-hidden="true" />
            </div>
          </div>

          <div class="mt-2 flex items-center justify-between text-[11px]">
            <span class="text-tertiary">
              {{ xpToNextLevel.toLocaleString('fa-IR') }} امتیاز تا سطح بعدی
            </span>
            <span class="text-spotify font-bold tabular-nums">
              {{ Math.round(progressPercent).toLocaleString('fa-IR') }}٪
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div v-else class="surface-card flex items-center gap-4 rounded-2xl p-6" dir="rtl">
    <div class="bg-surface-3 h-16 w-16 animate-pulse rounded-2xl" />
    <div class="flex-1 space-y-2">
      <div class="bg-surface-3 h-5 w-32 animate-pulse rounded" />
      <div class="bg-surface-3 h-4 w-48 animate-pulse rounded" />
      <div class="bg-surface-3 h-3 w-full animate-pulse rounded-full" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Sparkles } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

import type { GamificationProfile } from '@/services/api/gamification'

import { onImgError } from '@/utils/helpers'

const props = defineProps<{
  profile: GamificationProfile | null
}>()

const displayedPercent = ref(0)
const animatedXP = ref(props.profile?.total_xp ?? 0)
const showBurst = ref(false)
const levelJustChanged = ref(false)
let rafId = 0
let burstTimer: ReturnType<typeof setTimeout> | undefined
let levelTimer: ReturnType<typeof setTimeout> | undefined

const progressPercent = computed(() => {
  if (!props.profile) return 0
  const current = props.profile.current_xp
  const next = props.profile.next_level_xp
  const prev = props.profile.level <= 1 ? 0 : xpForLevel(props.profile.level - 1)
  const range = next - prev
  if (range <= 0) return 100
  return Math.max(0, Math.min(100, ((current - prev) / range) * 100))
})

const xpToNextLevel = computed(() => {
  if (!props.profile) return 0
  return Math.max(0, props.profile.next_level_xp - props.profile.current_xp)
})

function animateNumber(from: number, to: number, duration = 900) {
  cancelAnimationFrame(rafId)
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    animatedXP.value = to
    return
  }
  const start = performance.now()
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / duration)
    const eased = 1 - Math.pow(1 - t, 3)
    animatedXP.value = Math.round(from + (to - from) * eased)
    if (t < 1) rafId = requestAnimationFrame(step)
  }
  rafId = requestAnimationFrame(step)
}

function sparkStyle(n: number) {
  const angle = (n / 10) * Math.PI * 2
  const dist = 44 + (n % 3) * 18
  return {
    '--dx': `${Math.cos(angle) * dist}px`,
    '--dy': `${Math.sin(angle) * dist}px`,
    animationDelay: `${(n % 4) * 40}ms`,
  } as Record<string, string>
}

function triggerBurst() {
  showBurst.value = false
  clearTimeout(burstTimer)
  requestAnimationFrame(() => {
    showBurst.value = true
    burstTimer = setTimeout(() => {
      showBurst.value = false
    }, 900)
  })
}

watch(
  () => props.profile?.total_xp,
  (next, prev) => {
    if (next == null) return
    animateNumber(prev ?? 0, next)
    if (prev != null && next > prev) triggerBurst()
  },
)

watch(
  () => props.profile?.level,
  (next, prev) => {
    if (prev != null && next != null && next > prev) {
      levelJustChanged.value = true
      clearTimeout(levelTimer)
      levelTimer = setTimeout(() => {
        levelJustChanged.value = false
      }, 700)
      triggerBurst()
    }
  },
)

watch(progressPercent, (val) => {
  requestAnimationFrame(() => {
    displayedPercent.value = val
  })
})

onMounted(() => {
  if (props.profile) {
    animateNumber(0, props.profile.total_xp, 1000)
  }
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      displayedPercent.value = progressPercent.value
    })
  })
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  clearTimeout(burstTimer)
  clearTimeout(levelTimer)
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

<style scoped>
.gamif-orb {
  position: absolute;
  border-radius: 9999px;
  filter: blur(48px);
  opacity: 0.22;
}

.gamif-orb--primary {
  top: -40px;
  right: -30px;
  width: 180px;
  height: 180px;
  background: var(--accent-primary, #2dd4bf);
  animation: gamifFloat 7s ease-in-out infinite;
}

.gamif-orb--secondary {
  bottom: -50px;
  left: -30px;
  width: 200px;
  height: 200px;
  background: var(--aurora-blue, #38bdf8);
  animation: gamifFloat 9s ease-in-out infinite reverse;
}

.gamif-level-ring {
  background: conic-gradient(
    from 0deg,
    var(--accent-primary, #2dd4bf),
    transparent 45%,
    var(--aurora-blue, #38bdf8),
    transparent 85%,
    var(--accent-primary, #2dd4bf)
  );
  animation: gamifSpin 8s linear infinite;
}

.gamif-xp-fill {
  transition: width 1000ms cubic-bezier(0.22, 1, 0.36, 1);
  box-shadow: 0 0 14px color-mix(in srgb, var(--accent-primary, #2dd4bf) 45%, transparent);
}

.gamif-shimmer {
  background: linear-gradient(
    110deg,
    transparent 20%,
    rgba(255, 255, 255, 0.45) 50%,
    transparent 80%
  );
  transform: translateX(-100%);
  animation: gamifShimmer 2.8s ease-in-out infinite;
}

.gamif-pop {
  animation: gamifPop 550ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.gamif-spark {
  position: absolute;
  top: 50%;
  right: 12%;
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  background: var(--accent-primary, #2dd4bf);
  animation: gamifSpark 800ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

@keyframes gamifFloat {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(-12px, 10px) scale(1.08); }
}

@keyframes gamifSpin {
  to { transform: rotate(360deg); }
}

@keyframes gamifShimmer {
  0% { transform: translateX(-120%); }
  65%, 100% { transform: translateX(120%); }
}

@keyframes gamifPop {
  0% { transform: scale(1); }
  45% { transform: scale(1.32); }
  100% { transform: scale(1); }
}

@keyframes gamifSpark {
  0% { transform: translate(0, 0) scale(1); opacity: 1; }
  100% { transform: translate(var(--dx), var(--dy)) scale(0); opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .gamif-orb,
  .gamif-level-ring,
  .gamif-shimmer,
  .gamif-pop,
  .gamif-spark {
    animation: none !important;
  }
  .gamif-xp-fill {
    transition: none !important;
  }
}
</style>
