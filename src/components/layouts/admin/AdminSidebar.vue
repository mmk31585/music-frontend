<template>
  <aside
    :aria-label="mobile ? 'منوی مدیریت موبایل' : 'منوی مدیریت'"
    :aria-modal="mobile ? 'true' : undefined"
    :role="mobile ? 'dialog' : undefined"
    dir="rtl"
    class="admin-sidebar glass-panel border-border-subtle fixed inset-s-0 top-0 z-50 flex h-dvh flex-col rounded-none border-e transition-[width] duration-300 motion-reduce:transition-none lg:static lg:z-auto lg:h-full lg:rounded-2xl lg:border"
    :class="collapsed ? 'w-[72px]' : 'w-72 max-w-[85vw]'"
  >
    <!-- Brand header -->
    <div
      class="border-border-subtle flex shrink-0 items-center gap-3 border-b"
      :class="collapsed ? 'justify-center px-2 py-4' : 'px-4 py-4'"
    >
      <RouterLink
        to="/admin"
        aria-label="داشبورد پنل مدیریت"
        class="flex min-w-0 items-center gap-3 rounded-xl focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none"
        @click="$emit('close')"
      >
        <div
          class="bg-accent-subtle text-accent border-accent/25 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
          :style="{ boxShadow: '0 4px 16px -6px var(--accent-glow)' }"
        >
          <Shield aria-hidden="true" class="h-4.5 w-4.5" />
        </div>
        <div v-if="!collapsed" class="min-w-0 overflow-hidden">
          <h1 class="text-primary truncate text-sm leading-tight font-bold">پنل مدیریت</h1>
          <p class="text-tertiary mt-0.5 truncate text-[11px] leading-tight">
            کنترل کاتالوگ و رسانه‌ها
          </p>
        </div>
      </RouterLink>

      <button
        v-if="mobile"
        type="button"
        class="text-secondary hover:bg-surface-hover hover:text-primary ms-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
        aria-label="بستن منو"
        @click="$emit('close')"
      >
        <X aria-hidden="true" class="h-5 w-5" />
      </button>
    </div>

    <!-- Navigation sections -->
    <nav aria-label="بخش‌های پنل مدیریت" class="scroll-bar mt-2 flex-1 space-y-2.5 overflow-y-auto px-2.5 py-2">
      <div
        v-for="(section, sIdx) in navSections"
        :key="sIdx"
        :class="
          collapsed
            ? 'space-y-1'
            : 'border-border-subtle bg-surface-hover/25 rounded-2xl border p-1.5'
        "
      >
        <p
          v-if="!collapsed && section.label"
          class="text-tertiary px-2.5 pt-1 pb-1.5 text-[11px] font-semibold select-none"
        >
          {{ section.label }}
        </p>

        <div class="space-y-0.5">
          <RouterLink
            v-for="item in section.items"
            :key="item.to"
            :to="item.to"
            :title="collapsed ? item.label : undefined"
            :aria-label="collapsed ? item.label : undefined"
            :aria-current="isActive(item) ? 'page' : undefined"
            :class="navItemClass(item)"
            @click="$emit('close')"
          >
            <span
              v-if="isActive(item)"
              aria-hidden="true"
              class="bg-accent absolute inset-s-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full"
            />
            <i aria-hidden="true" :class="item.icon" class="shrink-0 text-base" />
            <span v-if="!collapsed" class="truncate text-sm font-medium">{{ item.label }}</span>
          </RouterLink>
        </div>
      </div>
    </nav>

    <!-- Footer actions -->
    <div class="border-border-subtle mt-auto shrink-0 space-y-1 border-t p-2.5">
      <RouterLink
        to="/"
        :title="collapsed ? 'بازگشت به اپلیکیشن' : undefined"
        :aria-label="collapsed ? 'بازگشت به اپلیکیشن' : undefined"
        class="text-secondary hover:bg-surface-hover hover:text-primary flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none"
        :class="collapsed ? 'justify-center px-0' : ''"
        @click="$emit('close')"
      >
        <Home aria-hidden="true" class="h-4.5 w-4.5 shrink-0" />
        <span v-if="!collapsed" class="truncate text-sm font-medium">بازگشت به اپلیکیشن</span>
      </RouterLink>

      <button
        type="button"
        :title="collapsed ? 'خروج از حساب' : undefined"
        :aria-label="collapsed ? 'خروج از حساب' : undefined"
        class="text-tertiary hover:bg-danger-subtle hover:text-danger flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 transition-colors focus-visible:ring-2 focus-visible:ring-danger/50 focus-visible:outline-none motion-reduce:transition-none"
        :class="collapsed ? 'justify-center px-0' : ''"
        @click="handleLogout"
      >
        <LogOut aria-hidden="true" class="h-4.5 w-4.5 shrink-0" />
        <span v-if="!collapsed" class="truncate text-sm font-medium">خروج از حساب</span>
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { Home, LogOut, Shield, X } from 'lucide-vue-next'
import { useRoute } from 'vue-router'

import { useAuth } from '@/composables/auth/useAuth'

interface NavItem {
  exact?: boolean
  icon: string
  label: string
  to: string
}

interface NavSection {
  items: NavItem[]
  label?: string
}

const props = withDefaults(
  defineProps<{
    collapsed: boolean
    mobile?: boolean
  }>(),
  {
    mobile: false,
  },
)

defineEmits<{
  close: []
  toggle: []
}>()

const route = useRoute()
const { logout } = useAuth()

const navSections: NavSection[] = [
  {
    items: [{ exact: true, icon: 'pi pi-th-large', label: 'داشبورد', to: '/admin' }],
    label: 'نمای کلی',
  },
  {
    items: [
      { icon: 'pi pi-database', label: 'کاتالوگ', to: '/admin/catalog' },
      { icon: 'pi pi-play-circle', label: 'آهنگ‌ها', to: '/admin/tracks' },
      { icon: 'pi pi-users', label: 'هنرمندان', to: '/admin/artists' },
      { icon: 'pi pi-images', label: 'آلبوم‌ها', to: '/admin/albums' },
      { icon: 'pi pi-tags', label: 'ژانرها', to: '/admin/genres' },
      { icon: 'pi pi-star', label: 'محتوای ویژه', to: '/admin/featured' },
    ],
    label: 'کاتالوگ',
  },
  {
    items: [
      { icon: 'pi pi-user', label: 'کاربران', to: '/admin/users' },
      { icon: 'pi pi-upload', label: 'رسانه‌ها', to: '/admin/media' },
      { icon: 'pi pi-video', label: 'ویدیوها', to: '/admin/videos' },
      { icon: 'pi pi-cloud-upload', label: 'بارگذاری ویدیو', to: '/admin/video-upload' },
      { exact: true, icon: 'pi pi-globe', label: 'درون‌ریزی از اینترنت', to: '/admin/import' },
      { icon: 'pi pi-user-plus', label: 'درون‌ریزی هنرمند', to: '/admin/import/artist' },
      { icon: 'pi pi-inbox', label: 'صف دریافت موسیقی', to: '/admin/ingestion' },
      { icon: 'pi pi-shield', label: 'نظارت و بررسی', to: '/admin/moderation' },
      { icon: 'pi pi-lock', label: 'سطوح دسترسی', to: '/admin/permissions' },
    ],
    label: 'مدیریت',
  },
  {
    items: [
      { icon: 'pi pi-credit-card', label: 'اشتراک‌ها', to: '/admin/subscriptions' },
      { icon: 'pi pi-heart', label: 'مشارکت‌ها', to: '/admin/contributions' },
    ],
    label: 'مالی',
  },
  {
    items: [
      { icon: 'pi pi-chart-bar', label: 'آمار و تحلیل', to: '/admin/analytics' },
      { icon: 'pi pi-server', label: 'مدیریت کش', to: '/admin/cache' },
      { icon: 'pi pi-cog', label: 'تنظیمات', to: '/admin/settings' },
    ],
    label: 'بینش و تنظیمات',
  },
]

function handleLogout() {
  void logout()
}

function isActive(item: NavItem): boolean {
  if (item.exact) {
    return route.path === item.to
  }
  return route.path === item.to || route.path.startsWith(`${item.to}/`)
}

function navItemClass(item: NavItem): string {
  const active = isActive(item)
  return [
    'relative flex min-h-11 items-center gap-3 rounded-xl border px-3 py-2 transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none motion-reduce:transition-none',
    props.collapsed && 'justify-center px-0',
    active
      ? 'border-accent/20 bg-accent-subtle text-accent'
      : 'border-transparent text-secondary hover:bg-surface-hover hover:text-primary',
  ]
    .filter(Boolean)
    .join(' ')
}
</script>

<style scoped>
.admin-sidebar {
  background: color-mix(in srgb, var(--surface-sidebar, #0a0b10) 86%, transparent);
}

@media (min-width: 1024px) {
  .admin-sidebar {
    box-shadow: var(--inner-highlight), var(--shadow-card, 0 8px 32px rgba(0, 0, 0, 0.36));
  }
}
</style>
