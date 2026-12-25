<template>
  <div class="surface-card rounded-2xl p-6 md:p-8" dir="rtl">
    <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 class="text-primary text-lg font-bold">تاریخچه امتیازها</h3>
        <p class="text-secondary mt-0.5 text-xs">گزارش شفاف تمام امتیازهای ثبت‌شده در حساب شما</p>
      </div>
      <span class="bg-surface-3 text-secondary rounded-full px-3 py-1 text-xs font-semibold tabular-nums">
        {{ total.toLocaleString('fa-IR') }} تراکنش
      </span>
    </div>

    <div v-if="!items.length" class="text-tertiary py-10 text-center text-sm">
      هنوز امتیازی ثبت نشده است. با شنیدن و کشف موسیقی، اولین امتیاز خود را دریافت کنید.
    </div>

    <div v-else class="space-y-2.5">
      <div
        v-for="(tx, index) in items"
        :key="tx.id"
        class="history-row border-border-subtle bg-surface-2 flex items-center gap-3.5 rounded-xl border px-4 py-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-primary)]/25"
        :style="{ '--stagger': `${Math.min(index * 45, 420)}ms` }"
      >
        <div
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          :class="sourceIconClass(tx.source)"
        >
          <component :is="sourceIcon(tx.source)" class="h-4 w-4" aria-hidden="true" />
        </div>

        <div class="min-w-0 flex-1">
          <p class="text-primary truncate text-sm font-semibold">{{ sourceLabel(tx.source) }}</p>
          <p class="text-tertiary mt-0.5 text-[11px]">
            {{ formatDate(tx.created_at) }}
            <span v-if="tx.rule_version" class="mx-1 opacity-60">• {{ tx.rule_version }}</span>
          </p>
        </div>

        <div class="shrink-0 text-left">
          <span
            class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums"
            dir="ltr"
            :class="
              tx.amount >= 0
                ? 'bg-emerald-500/12 text-emerald-500'
                : 'bg-rose-500/12 text-rose-500'
            "
          >
            {{ tx.amount >= 0 ? `+${tx.amount}` : tx.amount }} XP
          </span>
          <p class="text-tertiary mt-0.5 text-[10px] tabular-nums">
            موجودی: {{ tx.balance_after.toLocaleString('fa-IR') }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'

import {
  Award,
  Flame,
  Heart,
  Megaphone,
  Music,
  Share2,
  Shield,
  Sparkles,
  Target,
  Upload,
} from 'lucide-vue-next'

import type { XPTransaction } from '@/services/api/gamification'

defineProps<{
  items: XPTransaction[]
  total: number
}>()

const SOURCE_LABELS: Record<string, string> = {
  admin: 'تنظیم مدیریتی',
  contribution_accepted: 'مشارکت تاییدشده در کاتالوگ',
  like: 'پسندیدن آهنگ',
  login: 'ورود روزانه',
  publish: 'انتشار اثر',
  share: 'اشتراک‌گذاری موسیقی',
  stream: 'شنیدن معتبر آهنگ',
  upload: 'آپلود آهنگ',
  upload_published: 'انتشار موفق اثر',
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      month: 'short',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

function sourceIcon(source: string): Component {
  if (source.startsWith('challenge_')) return Target
  if (source.startsWith('badge_')) return Award
  switch (source) {
    case 'admin': return Shield
    case 'contribution_accepted': return Sparkles
    case 'like': return Heart
    case 'login': return Flame
    case 'publish':
    case 'upload_published': return Megaphone
    case 'share': return Share2
    case 'stream': return Music
    case 'upload': return Upload
    default: return Sparkles
  }
}

function sourceIconClass(source: string): string {
  if (source.startsWith('badge_')) return 'bg-amber-500/12 text-amber-500'
  if (source.startsWith('challenge_')) return 'bg-purple-500/12 text-purple-400'
  switch (source) {
    case 'like': return 'bg-rose-500/12 text-rose-400'
    case 'login': return 'bg-orange-500/12 text-orange-400'
    case 'share': return 'bg-sky-500/12 text-sky-400'
    case 'stream': return 'bg-spotify/12 text-spotify'
    default: return 'bg-surface-3 text-secondary'
  }
}

function sourceLabel(source: string): string {
  if (SOURCE_LABELS[source]) return SOURCE_LABELS[source]
  if (source.startsWith('challenge_')) return 'تکمیل مأموریت'
  if (source.startsWith('badge_')) return `دریافت نشان (${source.replace('badge_', '')})`
  return source
}
</script>

<style scoped>
.history-row {
  animation: historySlide 420ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--stagger, 0ms);
}

@keyframes historySlide {
  from { opacity: 0; transform: translateX(10px); }
  to { opacity: 1; transform: translateX(0); }
}

@media (prefers-reduced-motion: reduce) {
  .history-row {
    animation: none !important;
  }
}
</style>
