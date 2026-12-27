<template>
  <div class="surface-card rounded-2xl p-6 md:p-8" dir="rtl">
    <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 class="text-primary text-lg font-bold">
          نشان‌ها ({{ userBadges.length.toLocaleString('fa-IR') }} از
          {{ allBadges.length.toLocaleString('fa-IR') }})
        </h3>
        <p class="text-secondary mt-0.5 text-xs">
          حداکثر ۵ نشان دریافت‌شده را می‌توانید به‌عنوان نشان برگزیده پروفایل انتخاب کنید
        </p>
      </div>

      <div class="bg-surface-2 border-border-subtle flex gap-1 rounded-xl border p-1">
        <button
          v-for="f in filters"
          :key="f.key"
          type="button"
          class="cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition-all duration-200"
          :class="
            filter === f.key
              ? 'bg-spotify text-black shadow-sm'
              : 'text-secondary hover:text-primary'
          "
          @click="filter = f.key"
        >
          {{ f.label }}
        </button>
      </div>
    </div>

    <div v-if="!filteredBadges.length" class="text-tertiary py-10 text-center text-sm">
      نشانی در این دسته وجود ندارد.
    </div>

    <div v-else class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      <div
        v-for="(badge, index) in filteredBadges"
        :key="badge.id"
        role="button"
        tabindex="0"
        class="badge-card group border-border-subtle relative flex cursor-pointer flex-col items-center overflow-hidden rounded-xl border p-4 text-center transition-all duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        :class="[
          earnedBadgeMap[badge.id]
            ? 'bg-surface-2 hover:shadow-lg'
            : 'bg-surface-1 opacity-55 saturate-0 hover:opacity-80',
          earnedBadgeMap[badge.id] ? rarityGlowClass(badge.rarity) : '',
        ]"
        :style="{ '--stagger': `${Math.min(index * 45, 480)}ms` }"
        @click="selectedBadge = badge"
        @keydown.enter.prevent="selectedBadge = badge"
        @keydown.space.prevent="selectedBadge = badge"
      >
        <!-- Holographic gleam for rare+ earned badges -->
        <span
          v-if="earnedBadgeMap[badge.id] && isHighRarity(badge.rarity)"
          class="badge-gleam pointer-events-none absolute inset-0"
          aria-hidden="true"
        />

        <!-- Badge icon -->
        <div
          class="relative mb-2.5 flex h-14 w-14 items-center justify-center rounded-2xl text-2xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3"
          :class="rarityClass(badge.rarity)"
        >
          <img
            v-if="badge.icon_url"
            :src="badge.icon_url"
            :alt="badge.name"
            class="h-10 w-10 object-contain"
            @error="onImgError"
          />
          <span v-else>🏅</span>
        </div>

        <!-- Name -->
        <p class="text-primary text-xs font-bold">{{ badgeNameFa(badge.name) }}</p>
        <p class="text-tertiary mt-0.5 line-clamp-2 text-[11px] leading-tight">
          {{ badgeDescriptionFa(badge.name, badge.description) }}
        </p>

        <!-- Rarity indicator -->
        <span
          class="mt-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
          :class="rarityBadge(badge.rarity)"
        >
          {{ rarityLabel(badge.rarity) }}
        </span>

        <!-- Featured pin toggle -->
        <button
          v-if="earnedBadgeMap[badge.id]"
          type="button"
          :aria-pressed="featuredMap[badge.id]"
          :title="featuredMap[badge.id] ? 'حذف از برگزیده‌ها' : 'انتخاب به‌عنوان نشان برگزیده'"
          class="absolute top-2 left-2 z-10 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-xs shadow transition-all duration-200 hover:scale-110"
          :class="[
            featuredMap[badge.id]
              ? 'bg-amber-400 text-black'
              : 'bg-surface-3 text-secondary hover:text-primary',
            poppedBadgeId === badge.id ? 'badge-star-pop' : '',
          ]"
          @click.stop="toggleFeatured(badge.id)"
        >
          {{ featuredMap[badge.id] ? '★' : '☆' }}
        </button>

        <!-- Earned stamp -->
        <div
          v-if="earnedBadgeMap[badge.id]"
          class="bg-spotify absolute top-2 right-2 z-10 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-black shadow"
        >
          ✓
        </div>
      </div>
    </div>

    <!-- Badge detail modal -->
    <Teleport to="body">
      <Transition name="badge-modal">
        <div
          v-if="selectedBadge"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          :aria-label="badgeNameFa(selectedBadge.name)"
          dir="rtl"
          @click.self="selectedBadge = null"
        >
          <div class="badge-modal-panel bg-surface-2 border-border-subtle relative w-full max-w-sm overflow-hidden rounded-3xl border p-6 text-center shadow-2xl">
            <button
              type="button"
              aria-label="بستن"
              class="text-secondary hover:text-primary hover:bg-surface-3 absolute top-4 left-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors"
              @click="selectedBadge = null"
            >
              ✕
            </button>

            <div
              class="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-3xl text-4xl shadow-lg"
              :class="[
                rarityClass(selectedBadge.rarity),
                earnedBadgeMap[selectedBadge.id] ? 'badge-icon-float' : 'opacity-60 saturate-0',
              ]"
            >
              <img
                v-if="selectedBadge.icon_url"
                :src="selectedBadge.icon_url"
                :alt="badgeNameFa(selectedBadge.name)"
                class="h-16 w-16 object-contain"
                @error="onImgError"
              />
              <span v-else>🏅</span>
            </div>

            <span
              class="inline-block rounded-full px-3 py-0.5 text-[11px] font-bold"
              :class="rarityBadge(selectedBadge.rarity)"
            >
              {{ rarityLabel(selectedBadge.rarity) }}
            </span>

            <h4 class="text-primary mt-3 text-xl font-black">{{ badgeNameFa(selectedBadge.name) }}</h4>
            <p class="text-secondary mt-1.5 text-sm leading-relaxed">
              {{ badgeDescriptionFa(selectedBadge.name, selectedBadge.description) }}
            </p>

            <div class="mt-5 flex items-center justify-center gap-2">
              <span
                class="inline-flex items-center rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-500"
                dir="ltr"
              >
                +{{ selectedBadge.xp_reward }} XP
              </span>
              <span
                class="inline-flex items-center rounded-full px-3 py-1 text-xs font-bold"
                :class="
                  earnedBadgeMap[selectedBadge.id]
                    ? 'bg-spotify/15 text-spotify'
                    : 'bg-surface-3 text-tertiary'
                "
              >
                {{ earnedBadgeMap[selectedBadge.id] ? 'دریافت شده ✓' : 'هنوز قفل است' }}
              </span>
            </div>

            <button
              v-if="earnedBadgeMap[selectedBadge.id]"
              type="button"
              class="bg-spotify hover:bg-spotify-hover mt-6 w-full cursor-pointer rounded-full py-2.5 text-sm font-bold text-black transition"
              @click="toggleFeatured(selectedBadge.id)"
            >
              {{ featuredMap[selectedBadge.id] ? 'حذف از برگزیده‌ها ★' : 'نمایش در پروفایل ☆' }}
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

import type { Badge, UserBadge } from '@/services/api/gamification'

import { badgeDescriptionFa, badgeNameFa } from '@/utils/gamification-fa'
import { onImgError } from '@/utils/helpers'

const props = defineProps<{
  allBadges: Badge[]
  onUpdateFeatured?: (badgeIds: string[]) => void
  userBadges: UserBadge[]
}>()

const filter = ref<'all' | 'earned' | 'locked'>('all')
const selectedBadge = ref<Badge | null>(null)
const poppedBadgeId = ref<null | string>(null)
let popTimer: ReturnType<typeof setTimeout> | undefined

const filters: Array<{ key: 'all' | 'earned' | 'locked'; label: string }> = [
  { key: 'all', label: 'همه' },
  { key: 'earned', label: 'دریافت‌شده' },
  { key: 'locked', label: 'قفل‌شده' },
]

const earnedBadgeMap = computed(() => {
  const map: Record<string, boolean> = {}
  for (const ub of props.userBadges) {
    map[ub.badge_id] = true
  }
  return map
})

const featuredMap = computed(() => {
  const map: Record<string, boolean> = {}
  for (const ub of props.userBadges) {
    if (ub.is_displayed) map[ub.badge_id] = true
  }
  return map
})

const filteredBadges = computed(() => {
  if (filter.value === 'earned') {
    return props.allBadges.filter((b) => earnedBadgeMap.value[b.id])
  }
  if (filter.value === 'locked') {
    return props.allBadges.filter((b) => !earnedBadgeMap.value[b.id])
  }
  return props.allBadges
})

function isHighRarity(rarity: string): boolean {
  return rarity === 'rare' || rarity === 'epic' || rarity === 'legendary' || rarity === 'special'
}

function toggleFeatured(badgeId: string) {
  poppedBadgeId.value = badgeId
  clearTimeout(popTimer)
  popTimer = setTimeout(() => {
    poppedBadgeId.value = null
  }, 450)

  const current = props.userBadges.filter((ub) => ub.is_displayed).map((ub) => ub.badge_id)
  let next: string[]
  if (current.includes(badgeId)) {
    next = current.filter((id) => id !== badgeId)
  } else {
    next = [...current, badgeId].slice(0, 5)
  }
  props.onUpdateFeatured?.(next)
}

const rarityColors: Record<string, string> = {
  common: 'bg-surface-3 text-secondary',
  epic: 'bg-purple-500/15 text-purple-400',
  legendary: 'bg-amber-500/15 text-amber-400',
  rare: 'bg-blue-500/15 text-blue-400',
  special: 'bg-pink-500/15 text-pink-400',
  uncommon: 'bg-emerald-500/15 text-emerald-400',
}

const rarityGlows: Record<string, string> = {
  epic: 'hover:border-purple-400/40',
  legendary: 'border-amber-400/30 hover:border-amber-400/60',
  rare: 'hover:border-blue-400/40',
  special: 'hover:border-pink-400/40',
}

function rarityClass(rarity: string): string {
  return rarityColors[rarity] ?? rarityColors.common!
}

function rarityGlowClass(rarity: string): string {
  return rarityGlows[rarity] ?? ''
}

const rarityBadgeColors: Record<string, string> = {
  common: 'bg-surface-3 text-tertiary',
  epic: 'bg-purple-500/12 text-purple-400',
  legendary: 'bg-amber-500/12 text-amber-400',
  rare: 'bg-blue-500/12 text-blue-400',
  special: 'bg-pink-500/12 text-pink-400',
  uncommon: 'bg-emerald-500/12 text-emerald-400',
}

const RARITY_LABELS: Record<string, string> = {
  common: 'معمولی',
  epic: 'حماسی',
  legendary: 'افسانه‌ای',
  rare: 'نادر',
  special: 'ویژه',
  uncommon: 'غیرمعمول',
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && selectedBadge.value) {
    selectedBadge.value = null
  }
}

function rarityBadge(rarity: string): string {
  return rarityBadgeColors[rarity] ?? rarityBadgeColors.common!
}

function rarityLabel(rarity: string): string {
  return RARITY_LABELS[rarity] ?? rarity
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  clearTimeout(popTimer)
})
</script>

<style scoped>
.badge-card {
  animation: badgePopIn 460ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--stagger, 0ms);
}

.badge-gleam {
  background: linear-gradient(
    115deg,
    transparent 30%,
    rgba(255, 255, 255, 0.14) 50%,
    transparent 70%
  );
  transform: translateX(-120%);
  animation: badgeGleam 4.5s ease-in-out infinite;
}

.badge-star-pop {
  animation: starPop 420ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.badge-icon-float {
  animation: badgeFloat 3.2s ease-in-out infinite;
}

.badge-modal-enter-active,
.badge-modal-leave-active {
  transition: opacity 220ms ease;
}

.badge-modal-enter-from,
.badge-modal-leave-to {
  opacity: 0;
}

.badge-modal-enter-active .badge-modal-panel {
  animation: badgeModalIn 300ms cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes badgePopIn {
  from { opacity: 0; transform: translateY(14px) scale(0.94); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes badgeGleam {
  0%, 30% { transform: translateX(-120%); }
  60%, 100% { transform: translateX(120%); }
}

@keyframes starPop {
  0% { transform: scale(1) rotate(0deg); }
  50% { transform: scale(1.45) rotate(25deg); }
  100% { transform: scale(1) rotate(0deg); }
}

@keyframes badgeFloat {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}

@keyframes badgeModalIn {
  from { opacity: 0; transform: scale(0.92) translateY(12px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

@media (prefers-reduced-motion: reduce) {
  .badge-card,
  .badge-gleam,
  .badge-star-pop,
  .badge-icon-float,
  .badge-modal-enter-active .badge-modal-panel {
    animation: none !important;
  }
}
</style>
