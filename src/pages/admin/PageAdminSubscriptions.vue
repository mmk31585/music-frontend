<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="مالی و اشتراک"
      title="اشتراک‌ها"
      description="مشاهده پلن‌های اشتراک پلتفرم، وضعیت اشتراک حساب فعلی و تاریخچه پرداخت‌ها."
    >
      <template #actions>
        <Button
          :loading="loading"
          severity="secondary"
          class="border-border-subtle! bg-surface-hover! text-secondary! hover:bg-surface-active! hover:text-primary! min-h-11! rounded-xl! border! px-4! text-sm!"
          aria-label="بروزرسانی اطلاعات اشتراک"
          @click="fetchData"
        >
          <RefreshCw
            aria-hidden="true"
            class="h-4 w-4 shrink-0"
            :class="loading ? 'animate-spin motion-reduce:animate-none' : ''"
          />
          <span class="hidden sm:inline">بروزرسانی</span>
        </Button>
      </template>
    </AdminSectionHeader>

    <!-- Honest scope notice -->
    <div
      class="glass-panel border-info/25 bg-info-subtle/40 text-secondary mb-6 flex items-start gap-3 rounded-2xl border px-4 py-3 text-xs leading-relaxed sm:text-sm"
    >
      <Info aria-hidden="true" class="text-info mt-0.5 h-4.5 w-4.5 shrink-0" />
      <p>
        مدیریت سراسری اشتراک‌های تمام کاربران و ایجاد/ویرایش پلن‌ها در سرور هنوز فعال نشده است.
        این صفحه در حال حاضر پلن‌های فعال پلتفرم به همراه اشتراک و پرداخت‌های حساب کاربری شما را
        نمایش می‌دهد.
      </p>
    </div>

    <!-- Summary Stats -->
    <section
      aria-label="آمار اشتراک"
      class="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4"
    >
      <AdminStatCard
        color="blue"
        icon="pi pi-box"
        label="پلن‌های ثبت‌شده"
        :loading="loading"
        :value="plans.length"
      />
      <div class="glass-panel border-border-subtle rounded-2xl border p-5">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-tertiary text-xs font-medium">وضعیت اشتراک فعلی</p>
            <p
              v-if="loading"
              class="bg-surface-active mt-2 h-8 w-24 animate-pulse rounded-lg motion-reduce:animate-none"
            />
            <p
              v-else
              class="mt-2 text-2xl font-bold"
              :class="currentSub ? 'text-success' : 'text-secondary'"
            >
              {{ currentSub ? subStatusLabel(currentSub.status) : 'بدون اشتراک' }}
            </p>
            <p v-if="!loading && currentSub?.plan?.name" class="text-tertiary mt-2 text-xs">
              پلن {{ currentSub.plan.name }}
            </p>
          </div>
          <div
            class="bg-accent-subtle text-accent flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          >
            <CreditCard aria-hidden="true" class="h-4.5 w-4.5" />
          </div>
        </div>
      </div>
      <AdminStatCard
        color="purple"
        icon="pi pi-wallet"
        label="تراکنش‌های پرداخت"
        :loading="loading"
        :value="payments.length"
      />
    </section>

    <!-- Available Plans -->
    <section class="mb-8 space-y-4">
      <h2 class="text-primary text-base font-bold">پلن‌های موجود</h2>

      <div v-if="loading" class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="i in 3"
          :key="i"
          class="glass-panel border-border-subtle h-44 animate-pulse rounded-2xl border motion-reduce:animate-none"
        />
      </div>

      <AdminEmptyState
        v-else-if="plans.length === 0"
        icon="pi pi-box"
        title="پلنی تعریف نشده است"
        description="هنوز پلن اشتراکی در سامانه ثبت نشده است."
      />

      <div v-else class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="plan in plans"
          :key="plan.id"
          class="glass-panel hover-lift border-border-subtle flex flex-col rounded-2xl border p-6"
        >
          <div class="flex items-start justify-between gap-2">
            <h3 class="text-primary text-lg font-bold">{{ plan.name }}</h3>
            <span
              class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              :class="
                plan.isPremium
                  ? 'bg-warning-subtle text-warning'
                  : 'bg-accent-subtle text-accent'
              "
            >
              {{ plan.isPremium ? 'ویژه' : 'رایگان' }}
            </span>
          </div>

          <p class="text-primary mt-3 text-2xl font-black tabular-nums">
            {{ formatAmount(plan.priceCents, plan.currency) }}
            <span class="text-tertiary text-xs font-medium">
              / {{ intervalLabel(plan.interval) }}
            </span>
          </p>

          <p v-if="plan.description" class="text-secondary mt-2 text-xs leading-relaxed">
            {{ plan.description }}
          </p>

          <ul
            v-if="plan.features && plan.features.length > 0"
            class="border-border-subtle mt-4 space-y-2 border-t pt-4 text-xs"
          >
            <li
              v-for="(feature, idx) in plan.features"
              :key="idx"
              class="text-secondary flex items-center gap-2"
            >
              <Check aria-hidden="true" class="text-accent h-3.5 w-3.5 shrink-0" />
              <span>{{ feature }}</span>
            </li>
          </ul>

          <div class="mt-auto flex flex-wrap items-center gap-2 pt-5">
            <span
              class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              :class="
                plan.isActive
                  ? 'bg-success-subtle text-success'
                  : 'bg-danger-subtle text-danger'
              "
            >
              {{ plan.isActive ? 'فعال' : 'غیرفعال' }}
            </span>
            <span
              class="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
              :class="
                plan.available
                  ? 'bg-info-subtle text-info'
                  : 'bg-surface-hover text-tertiary'
              "
            >
              {{ plan.available ? 'قابل انتخاب' : 'به‌زودی' }}
            </span>
          </div>
        </article>
      </div>
    </section>

    <!-- Current Subscription & History -->
    <section class="mb-8 grid gap-6 lg:grid-cols-2">
      <div class="space-y-4">
        <h2 class="text-primary text-base font-bold">اشتراک فعلی شما</h2>

        <div
          v-if="loading"
          class="glass-panel border-border-subtle h-36 animate-pulse rounded-2xl border motion-reduce:animate-none"
        />

        <div
          v-else-if="!currentSub"
          class="glass-panel border-border-subtle rounded-2xl border"
        >
          <AdminEmptyState
            icon="pi pi-credit-card"
            title="اشتراک فعالی وجود ندارد"
            description="برای این حساب اشتراک فعالی ثبت نشده است."
          />
        </div>

        <article
          v-else
          class="glass-panel border-border-subtle space-y-3 rounded-2xl border p-5 sm:p-6"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-primary text-lg font-bold">
              {{ currentSub.plan?.name || 'پلن نامشخص' }}
            </p>
            <span
              class="rounded-full px-3 py-1 text-xs font-semibold"
              :class="subStatusClass(currentSub.status)"
            >
              {{ subStatusLabel(currentSub.status) }}
            </span>
          </div>

          <dl class="space-y-2.5 text-sm">
            <div class="flex items-center justify-between gap-4">
              <dt class="text-tertiary">شروع دوره</dt>
              <dd class="text-secondary text-xs tabular-nums">
                {{ formatDate(currentSub.currentPeriodStart) }}
              </dd>
            </div>
            <div class="flex items-center justify-between gap-4">
              <dt class="text-tertiary">پایان دوره</dt>
              <dd class="text-secondary text-xs tabular-nums">
                {{ currentSub.currentPeriodEnd ? formatDate(currentSub.currentPeriodEnd) : 'نامحدود' }}
              </dd>
            </div>
            <div v-if="currentSub.cancelAtPeriodEnd" class="flex items-center justify-between gap-4">
              <dt class="text-tertiary">تمدید خودکار</dt>
              <dd class="bg-warning-subtle text-warning rounded-full px-2.5 py-0.5 text-xs font-medium">
                لغو در پایان دوره
              </dd>
            </div>
          </dl>
        </article>
      </div>

      <div class="space-y-4">
        <h2 class="text-primary text-base font-bold">تاریخچه اشتراک‌ها</h2>

        <div
          v-if="loading"
          class="glass-panel border-border-subtle h-36 animate-pulse rounded-2xl border motion-reduce:animate-none"
        />

        <div
          v-else-if="subscriptions.length === 0"
          class="glass-panel border-border-subtle rounded-2xl border"
        >
          <AdminEmptyState
            icon="pi pi-history"
            title="تاریخچه‌ای ثبت نشده است"
            description="سوابق اشتراک‌های قبلی شما در اینجا نمایش داده می‌شود."
          />
        </div>

        <div v-else class="space-y-2.5">
          <article
            v-for="sub in subscriptions"
            :key="sub.id"
            class="glass-panel border-border-subtle flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5"
          >
            <div class="min-w-0">
              <p class="text-primary truncate text-sm font-semibold">
                {{ sub.plan?.name || 'پلن' }}
              </p>
              <p class="text-tertiary mt-0.5 text-xs tabular-nums">
                {{ formatDate(sub.createdAt) }}
              </p>
            </div>
            <span
              class="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              :class="subStatusClass(sub.status)"
            >
              {{ subStatusLabel(sub.status) }}
            </span>
          </article>
        </div>
      </div>
    </section>

    <!-- Payment History -->
    <section class="space-y-4">
      <h2 class="text-primary text-base font-bold">تاریخچه پرداخت‌ها</h2>

      <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
        <div v-if="loading" class="space-y-3 p-5">
          <div
            v-for="i in 3"
            :key="i"
            class="bg-surface-hover h-12 animate-pulse rounded-xl motion-reduce:animate-none"
          />
        </div>

        <AdminEmptyState
          v-else-if="payments.length === 0"
          icon="pi pi-wallet"
          title="تراکنشی ثبت نشده است"
          description="پس از ثبت پرداخت، جزئیات آن در این بخش نمایش داده می‌شود."
        />

        <template v-else>
          <!-- Mobile cards -->
          <div class="divide-border-subtle divide-y md:hidden">
            <article v-for="p in payments" :key="p.id" class="space-y-2 p-4">
              <div class="flex items-center justify-between gap-2">
                <p class="text-primary text-sm font-bold tabular-nums">
                  {{ formatAmount(p.amountCents, p.currency) }}
                </p>
                <span
                  class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  :class="paymentStatusClass(p.status)"
                >
                  {{ paymentStatusLabel(p.status) }}
                </span>
              </div>
              <p class="text-tertiary text-xs tabular-nums">
                {{ formatDate(p.createdAt) }}
                <template v-if="p.provider">
                  <span class="mx-1.5">·</span>
                  درگاه: {{ p.provider }}
                </template>
              </p>
              <p v-if="p.failureReason" class="text-danger text-xs">{{ p.failureReason }}</p>
            </article>
          </div>

          <!-- Desktop table -->
          <div class="hidden overflow-x-auto md:block">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>مبلغ</th>
                  <th>درگاه</th>
                  <th>وضعیت</th>
                  <th>تاریخ</th>
                  <th>توضیحات</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="p in payments" :key="p.id">
                  <td class="text-primary font-semibold tabular-nums">
                    {{ formatAmount(p.amountCents, p.currency) }}
                  </td>
                  <td>{{ p.provider || '—' }}</td>
                  <td>
                    <span
                      class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      :class="paymentStatusClass(p.status)"
                    >
                      {{ paymentStatusLabel(p.status) }}
                    </span>
                  </td>
                  <td class="tabular-nums">{{ formatDate(p.createdAt) }}</td>
                  <td class="text-xs">{{ p.failureReason || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { Check, CreditCard, Info, RefreshCw } from 'lucide-vue-next'
import Button from 'primevue/button'
import { useToast } from 'primevue/usetoast'
import { onMounted, ref } from 'vue'

import type { Payment, Plan, Subscription } from '@/services/api/subscription'

import { AdminEmptyState, AdminSectionHeader, AdminStatCard } from '@/components/admin'
import { useSubscriptionApi } from '@/services/api/subscription'
import { dateUtil } from '@/utils/date'
import { toPersianDigits } from '@/utils/persian'

const STATUS_LABELS: Record<string, string> = {
  active: 'فعال',
  canceled: 'لغو‌شده',
  cancelled: 'لغو‌شده',
  expired: 'منقضی‌شده',
  failed: 'ناموفق',
  paid: 'پرداخت‌شده',
  pending: 'در انتظار',
  refunded: 'مسترد‌شده',
  succeeded: 'موفق',
  trialing: 'آزمایشی',
}

const INTERVAL_LABELS: Record<string, string> = {
  day: 'روزانه',
  month: 'ماهانه',
  monthly: 'ماهانه',
  week: 'هفتگی',
  year: 'سالانه',
  yearly: 'سالانه',
}

const toast = useToast()
const subApi = useSubscriptionApi()

const plans = ref<Plan[]>([])
const currentSub = ref<null | Subscription>(null)
const subscriptions = ref<Subscription[]>([])
const payments = ref<Payment[]>([])
const loading = ref(true)

async function fetchData() {
  loading.value = true
  try {
    const [plansRes, subRes, historyRes, paymentsRes] = await Promise.allSettled([
      subApi.listPlans(),
      subApi.currentSubscription(),
      subApi.listSubscriptions(),
      subApi.listPayments(),
    ])

    let hadError = false
    if (plansRes.status === 'fulfilled') plans.value = plansRes.value?.plans ?? []
    else hadError = true

    if (subRes.status === 'fulfilled') currentSub.value = subRes.value ?? null
    else hadError = true

    if (historyRes.status === 'fulfilled') {
      subscriptions.value = historyRes.value?.subscriptions ?? []
    } else hadError = true

    if (paymentsRes.status === 'fulfilled') payments.value = paymentsRes.value?.payments ?? []
    else hadError = true

    if (hadError) {
      toast.add({
        life: 4000,
        severity: 'warn',
        summary: 'بخشی از اطلاعات اشتراک دریافت نشد',
      })
    }
  } finally {
    loading.value = false
  }
}

function formatAmount(cents: null | number | undefined, currency?: string): string {
  const value = Number(cents ?? 0)
  const code = (currency || 'USD').toUpperCase()
  if (value === 0) return 'رایگان'
  if (code === 'IRR') {
    return `${toPersianDigits(value.toLocaleString('en-US'))} ریال`
  }
  if (code === 'IRT' || code === 'TOMAN') {
    return `${toPersianDigits(value.toLocaleString('en-US'))} تومان`
  }
  if (code === 'USD') {
    return `${toPersianDigits((value / 100).toFixed(2))} دلار`
  }
  return `${toPersianDigits((value / 100).toFixed(2))} ${code}`
}

function formatDate(dateStr: string): string {
  return dateUtil.toPersianDate(dateStr)
}

function intervalLabel(interval?: string): string {
  if (!interval) return 'ماهانه'
  return INTERVAL_LABELS[interval.toLowerCase()] || interval
}

function paymentStatusClass(status: string): string {
  const s = status.toLowerCase()
  if (s === 'paid' || s === 'succeeded') return 'bg-success-subtle text-success'
  if (s === 'failed' || s === 'refunded') return 'bg-danger-subtle text-danger'
  return 'bg-warning-subtle text-warning'
}

function paymentStatusLabel(status: string): string {
  return STATUS_LABELS[status.toLowerCase()] || status
}

function subStatusClass(status: string): string {
  const s = status.toLowerCase()
  if (s === 'active' || s === 'trialing') return 'bg-success-subtle text-success'
  if (s === 'canceled' || s === 'cancelled' || s === 'expired') {
    return 'bg-danger-subtle text-danger'
  }
  return 'bg-warning-subtle text-warning'
}

function subStatusLabel(status: string): string {
  return STATUS_LABELS[status.toLowerCase()] || status
}

onMounted(fetchData)
</script>
