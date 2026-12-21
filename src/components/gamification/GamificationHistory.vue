<template>
  <div class="surface-card rounded-2xl p-6 md:p-8" dir="rtl">
    <div class="mb-6 flex items-center justify-between">
      <div>
        <h3 class="text-primary text-lg font-bold">تاریخچه امتیازها</h3>
        <p class="text-secondary mt-0.5 text-xs">گزارش شفاف تمام امتیازهای ثبت‌شده در حساب شما</p>
      </div>
      <span class="bg-surface-3 text-secondary rounded-full px-3 py-1 text-xs font-medium">
        {{ total.toLocaleString('fa-IR') }} تراکنش
      </span>
    </div>

    <div v-if="!items.length" class="text-tertiary py-10 text-center text-sm">
      هنوز امتیازی ثبت نشده است. با شنیدن و کشف موسیقی، اولین امتیاز خود را دریافت کنید.
    </div>

    <div v-else class="space-y-2.5">
      <div
        v-for="tx in items"
        :key="tx.id"
        class="border-border-subtle bg-surface-2 flex items-center justify-between gap-4 rounded-xl border px-4 py-3"
      >
        <div class="min-w-0 flex-1">
          <p class="text-primary truncate text-sm font-semibold">{{ sourceLabel(tx.source) }}</p>
          <p class="text-tertiary mt-0.5 text-[11px]">
            {{ formatDate(tx.created_at) }}
            <span v-if="tx.rule_version" class="mx-1 opacity-60">• {{ tx.rule_version }}</span>
          </p>
        </div>

        <div class="shrink-0 text-left">
          <span
            class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold"
            :class="
              tx.amount >= 0
                ? 'bg-emerald-500/12 text-emerald-500'
                : 'bg-rose-500/12 text-rose-500'
            "
          >
            {{ tx.amount >= 0 ? `+${tx.amount}` : tx.amount }} XP
          </span>
          <p class="text-tertiary mt-0.5 text-[10px]">
            موجودی: {{ tx.balance_after.toLocaleString('fa-IR') }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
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

function sourceLabel(source: string): string {
  if (SOURCE_LABELS[source]) return SOURCE_LABELS[source]
  if (source.startsWith('challenge_')) return 'تکمیل مأموریت'
  if (source.startsWith('badge_')) return `دریافت نشان (${source.replace('badge_', '')})`
  return source
}
</script>
