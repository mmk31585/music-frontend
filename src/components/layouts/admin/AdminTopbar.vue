<template>
  <header
    dir="rtl"
    class="border-border-subtle bg-surface-1/75 sticky top-0 z-30 shrink-0 border-b px-3 py-2.5 backdrop-blur-xl sm:px-4 md:px-6 md:py-3"
  >
    <div class="flex items-center justify-between gap-3">
      <div class="flex min-w-0 items-center gap-2.5 sm:gap-3">
        <!-- Mobile menu trigger (>=44px touch target) -->
        <button
          type="button"
          class="text-secondary hover:bg-surface-hover hover:text-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none lg:hidden"
          aria-label="باز کردن منوی مدیریت"
          @click="$emit('toggleMobile')"
        >
          <Menu aria-hidden="true" class="h-5 w-5" />
        </button>

        <!-- Desktop sidebar collapse toggle -->
        <button
          type="button"
          class="text-tertiary hover:bg-surface-hover hover:text-primary hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors active:scale-95 focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none lg:flex"
          :aria-label="collapsed ? 'باز کردن منوی کناری' : 'جمع کردن منوی کناری'"
          :title="collapsed ? 'باز کردن منوی کناری' : 'جمع کردن منوی کناری'"
          @click="$emit('toggleCollapse')"
        >
          <ChevronLeft
            v-if="collapsed"
            aria-hidden="true"
            class="h-4.5 w-4.5"
          />
          <ChevronRight
            v-else
            aria-hidden="true"
            class="h-4.5 w-4.5"
          />
        </button>

        <div class="bg-border-subtle hidden h-5 w-px shrink-0 lg:block" aria-hidden="true" />

        <div class="min-w-0">
          <p class="text-tertiary truncate text-[11px] font-medium">مدیریت سامانه</p>
          <h2 class="text-primary truncate text-sm font-semibold sm:text-base">{{ pageTitle }}</h2>
        </div>
      </div>

      <div class="flex shrink-0 items-center gap-2 sm:gap-2.5">
        <RouterLink
          to="/"
          aria-label="بازگشت به اپلیکیشن"
          class="border-border-subtle text-secondary hover:bg-surface-hover hover:text-primary inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none sm:px-4"
        >
          <Home aria-hidden="true" class="h-4 w-4 shrink-0" />
          <span class="hidden sm:inline">بازگشت به اپلیکیشن</span>
        </RouterLink>

        <RouterLink
          to="/admin/media"
          aria-label="بارگذاری رسانه"
          class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none motion-reduce:transition-none sm:px-4"
        >
          <Upload aria-hidden="true" class="h-4 w-4 shrink-0" />
          <span class="hidden sm:inline">بارگذاری</span>
        </RouterLink>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ChevronLeft, ChevronRight, Home, Menu, Upload } from 'lucide-vue-next'
import { computed } from 'vue'
import { useRoute } from 'vue-router'

defineProps<{
  collapsed: boolean
}>()

defineEmits<{
  toggleCollapse: []
  toggleMobile: []
}>()

const route = useRoute()

const ROUTE_TITLES: Record<string, string> = {
  'admin.album.detail': 'جزئیات آلبوم',
  'admin.albums': 'آلبوم‌ها',
  'admin.analytics': 'آمار و تحلیل',
  'admin.artist.detail': 'جزئیات هنرمند',
  'admin.artists': 'هنرمندان',
  'admin.cache': 'مدیریت کش',
  'admin.catalog': 'مدیریت کاتالوگ',
  'admin.contributions': 'مشارکت‌ها',
  'admin.dashboard': 'داشبورد مدیریت',
  'admin.featured': 'محتوای ویژه',
  'admin.genres': 'ژانرها',
  'admin.import': 'درون‌ریزی از اینترنت',
  'admin.import.artist': 'درون‌ریزی بر اساس هنرمند',
  'admin.ingestion': 'صف دریافت موسیقی',
  'admin.ingestion.review': 'بررسی پیش‌نویس',
  'admin.media': 'رسانه‌ها',
  'admin.moderation': 'نظارت و بررسی',
  'admin.permissions': 'سطوح دسترسی',
  'admin.settings': 'تنظیمات',
  'admin.subscriptions': 'اشتراک‌ها',
  'admin.track.detail': 'جزئیات آهنگ',
  'admin.tracks': 'آهنگ‌ها',
  'admin.users': 'کاربران',
  'admin.video-upload': 'بارگذاری ویدیو',
  'admin.videos': 'ویدیوها',
}

const pageTitle = computed(() => {
  if (typeof route.name === 'string' && ROUTE_TITLES[route.name]) {
    return ROUTE_TITLES[route.name]
  }
  return (route.meta?.title as string) || 'پنل مدیریت'
})
</script>
