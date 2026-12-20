<template>
  <div dir="rtl" class="glass-panel border-border-subtle rounded-2xl border p-4 sm:p-6">
    <div class="mb-4 flex items-center justify-between gap-3">
      <h2 class="text-tertiary text-xs font-semibold">دسترسی سریع کاتالوگ</h2>
    </div>

    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <RouterLink
        v-for="action in actions"
        :key="action.to"
        :to="action.to"
        class="hover-lift group border-border-subtle bg-surface-1/50 hover:border-accent/25 hover:bg-accent-subtle/40 focus-visible:ring-accent/50 flex min-h-14 items-center gap-3 rounded-xl border px-4 py-3 transition-colors duration-200 focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none"
      >
        <div
          class="bg-surface-hover group-hover:bg-accent-subtle flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors motion-reduce:transition-none"
        >
          <i
            aria-hidden="true"
            :class="[
              action.icon,
              'text-secondary group-hover:text-accent text-sm transition-colors motion-reduce:transition-none',
            ]"
          />
        </div>
        <div class="min-w-0">
          <p class="text-primary truncate text-sm font-semibold">{{ action.label }}</p>
          <p class="text-tertiary truncate text-xs">{{ action.description }}</p>
        </div>
      </RouterLink>
    </div>
  </div>
</template>

<script setup lang="ts">
const actions = [
  {
    description: 'مشاهده و ویرایش آهنگ‌ها',
    icon: 'pi pi-play-circle',
    label: 'مدیریت آهنگ‌ها',
    to: '/admin/tracks',
  },
  {
    description: 'مشاهده و ویرایش هنرمندان',
    icon: 'pi pi-users',
    label: 'مدیریت هنرمندان',
    to: '/admin/artists',
  },
  {
    description: 'مشاهده و ویرایش آلبوم‌ها',
    icon: 'pi pi-book',
    label: 'مدیریت آلبوم‌ها',
    to: '/admin/albums',
  },
  {
    description: 'مشاهده و ویرایش ژانرها',
    icon: 'pi pi-tags',
    label: 'مدیریت ژانرها',
    to: '/admin/genres',
  },
]
</script>
