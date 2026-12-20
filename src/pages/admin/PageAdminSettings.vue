<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="پیکربندی پلتفرم"
      title="تنظیمات"
      description="دسترسی سریع به ابزارهای سیستمی فعال و چشم‌انداز بخش‌های پیکربندی سراسری پلتفرم."
    />

    <!-- Info notice -->
    <div
      class="glass-panel border-info/25 bg-info-subtle/40 text-secondary mb-8 flex items-start gap-3 rounded-2xl border px-4 py-3 text-xs leading-relaxed sm:text-sm"
    >
      <Info aria-hidden="true" class="text-info mt-0.5 h-4.5 w-4.5 shrink-0" />
      <p>
        سرویس ذخیره تنظیمات سراسری در سرور هنوز راه‌اندازی نشده است. تا زمان فعال‌سازی، می‌توانید از
        طریق میانبرهای زیر به ابزارهای پیکربندی فعال سامانه دسترسی داشته باشید.
      </p>
    </div>

    <!-- Active System Tools -->
    <section class="mb-10 space-y-4">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-primary text-base font-bold">ابزارهای سیستمی فعال</h2>
        <span class="text-tertiary text-xs tabular-nums">
          {{ toPersianDigits(activeTools.length) }} بخش فعال
        </span>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <RouterLink
          v-for="tool in activeTools"
          :key="tool.to"
          :to="tool.to"
          class="glass-panel hover-lift border-border-subtle hover:border-accent/35 group flex min-h-28 flex-col justify-between rounded-2xl border p-5 transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
        >
          <div class="flex items-start justify-between gap-3">
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
              :class="tool.iconBg"
            >
              <component :is="tool.icon" aria-hidden="true" class="h-5 w-5" :class="tool.iconColor" />
            </div>
            <ArrowLeft
              aria-hidden="true"
              class="text-tertiary group-hover:text-accent h-4 w-4 transition-transform group-hover:-translate-x-1 motion-reduce:transition-none"
            />
          </div>

          <div class="mt-4">
            <h3 class="text-primary text-sm font-bold">{{ tool.title }}</h3>
            <p class="text-secondary mt-1 text-xs leading-relaxed">{{ tool.description }}</p>
          </div>
        </RouterLink>
      </div>
    </section>

    <!-- Upcoming Settings Sections -->
    <section class="space-y-4">
      <h2 class="text-primary text-base font-bold">تنظیمات در حال آماده‌سازی</h2>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <article
          v-for="item in upcomingSettings"
          :key="item.title"
          class="glass-panel border-border-subtle rounded-2xl border p-5"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-3">
              <div
                class="bg-surface-hover border-border-subtle text-tertiary flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
              >
                <component :is="item.icon" aria-hidden="true" class="h-4.5 w-4.5" />
              </div>
              <h3 class="text-primary text-sm font-bold">{{ item.title }}</h3>
            </div>
            <span
              class="bg-warning-subtle text-warning shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
            >
              به‌زودی
            </span>
          </div>

          <p class="text-secondary mt-3 text-xs leading-relaxed">
            {{ item.description }}
          </p>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import {
  ArrowLeft,
  Bell,
  CreditCard,
  Database,
  Flag,
  GitPullRequest,
  Info,
  Palette,
  Radio,
  Shield,
  ShieldCheck,
  Users,
} from 'lucide-vue-next'

import { AdminSectionHeader } from '@/components/admin'
import { toPersianDigits } from '@/utils/persian'

const activeTools = [
  {
    description: 'مدیریت نقش‌ها، مجوزهای RBAC و استثناهای دسترسی کاربران.',
    icon: Shield,
    iconBg: 'bg-accent-subtle border-accent/25',
    iconColor: 'text-accent',
    title: 'سطوح دسترسی',
    to: '/admin/permissions',
  },
  {
    description: 'جستجو، ویرایش نقش و وضعیت فعال‌بودن حساب‌های کاربری.',
    icon: Users,
    iconBg: 'bg-info-subtle border-info/25',
    iconColor: 'text-info',
    title: 'مدیریت کاربران',
    to: '/admin/users',
  },
  {
    description: 'پایش و پاک‌سازی کش‌های Redis و سرویس‌های سامانه.',
    icon: Database,
    iconBg: 'bg-purple-500/12 border-purple-500/25',
    iconColor: 'text-purple-300',
    title: 'مدیریت کش',
    to: '/admin/cache',
  },
  {
    description: 'رسیدگی به گزارش‌های کاربران و مدیریت محتوای نشانه‌گذاری‌شده.',
    icon: Flag,
    iconBg: 'bg-danger-subtle border-danger/25',
    iconColor: 'text-danger',
    title: 'نظارت و بررسی',
    to: '/admin/moderation',
  },
  {
    description: 'بازبینی و اعمال تغییرات ارسالی کاربران روی کاتالوگ.',
    icon: GitPullRequest,
    iconBg: 'bg-warning-subtle border-warning/25',
    iconColor: 'text-warning',
    title: 'مشارکت‌ها',
    to: '/admin/contributions',
  },
  {
    description: 'بررسی پلن‌های فعال، اشتراک و تاریخچه تراکنش‌ها.',
    icon: CreditCard,
    iconBg: 'bg-success-subtle border-success/25',
    iconColor: 'text-success',
    title: 'اشتراک‌ها',
    to: '/admin/subscriptions',
  },
]

const upcomingSettings = [
  {
    description: 'تنظیم نام برند، توضیحات سئو، رنگ‌بندی پیش‌فرض و پیام‌های سراسری پلتفرم.',
    icon: Palette,
    title: 'هویت و ظاهر پلتفرم',
  },
  {
    description: 'مدیریت کد دعوت‌نامه بتای محدود، سیاست‌های نشست و محدودیت‌های ورود OTP.',
    icon: ShieldCheck,
    title: 'امنیت و ثبت‌نام',
  },
  {
    description: 'تنظیم کیفیت‌های استریم HLS، حالت Redirect/Proxy و محدودیت حجم بارگذاری.',
    icon: Radio,
    title: 'رسانه و پخش صوتی',
  },
  {
    description: 'پیکربندی درگاه‌های پیامک OTP، ایمیل و اعلان‌های سیستمی برای کاربران.',
    icon: Bell,
    title: 'اعلان‌ها و پیامک',
  },
]
</script>
