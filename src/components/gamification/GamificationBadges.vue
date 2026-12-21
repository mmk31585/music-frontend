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
          class="cursor-pointer rounded-lg px-3 py-1 text-xs font-medium transition-colors"
          :class="
            filter === f.key
              ? 'bg-spotify text-black'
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
        v-for="badge in filteredBadges"
        :key="badge.id"
        class="group border-border-subtle relative flex flex-col items-center rounded-xl border p-4 text-center transition-transform duration-300"
        :class="
          earnedBadgeMap[badge.id]
            ? 'bg-surface-2'
            : 'bg-surface-1 opacity-50 saturate-0'
        "
      >
        <!-- Badge icon -->
        <div
          class="mb-2 flex h-14 w-14 items-center justify-center rounded-xl text-2xl transition-transform duration-300 group-hover:scale-110"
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
        <p class="text-primary text-xs font-semibold">{{ badge.name }}</p>
        <p class="text-tertiary mt-0.5 text-[11px] leading-tight">{{ badge.description }}</p>

        <!-- Rarity indicator -->
        <span
          class="mt-2 rounded-full px-2 py-0.5 text-[10px] font-medium"
          :class="rarityBadge(badge.rarity)"
        >
          {{ rarityLabel(badge.rarity) }}
        </span>

        <!-- Earned stamp & featured pin toggle -->
        <button
          v-if="earnedBadgeMap[badge.id]"
          type="button"
          :aria-pressed="featuredMap[badge.id]"
          :title="featuredMap[badge.id] ? 'حذف از برگزیده‌ها' : 'انتخاب به‌عنوان نشان برگزیده'"
          class="absolute top-2 left-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-xs shadow transition-colors"
          :class="
            featuredMap[badge.id]
              ? 'bg-amber-400 text-black'
              : 'bg-surface-3 text-secondary hover:text-primary'
          "
          @click="toggleFeatured(badge.id)"
        >
          {{ featuredMap[badge.id] ? '★' : '☆' }}
        </button>

        <div
          v-if="earnedBadgeMap[badge.id]"
          class="bg-spotify absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full text-[10px] text-black shadow"
        >
          ✓
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import type { Badge, UserBadge } from '@/services/api/gamification'

import { onImgError } from '@/utils/helpers'

const props = defineProps<{
  allBadges: Badge[]
  onUpdateFeatured?: (badgeIds: string[]) => void
  userBadges: UserBadge[]
}>()

const filter = ref<'all' | 'earned' | 'locked'>('all')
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

function toggleFeatured(badgeId: string) {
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
  epic: 'bg-purple-500/12 text-purple-400',
  legendary: 'bg-amber-500/12 text-amber-400',
  rare: 'bg-blue-500/12 text-blue-400',
  special: 'bg-pink-500/12 text-pink-400',
  uncommon: 'bg-emerald-500/12 text-emerald-400',
}

function rarityClass(rarity: string): string {
  return rarityColors[rarity] ?? rarityColors.common!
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

function rarityBadge(rarity: string): string {
  return rarityBadgeColors[rarity] ?? rarityBadgeColors.common!
}

function rarityLabel(rarity: string): string {
  return RARITY_LABELS[rarity] ?? rarity
}
</script>
