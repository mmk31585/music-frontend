<template>
  <Transition name="slide-fade" appear>
    <button
      v-if="modelValue"
      type="button"
      class="fixed inset-0 z-50 bg-black/60 lg:hidden"
      aria-label="Close navigation menu"
      @click="emit('update:modelValue', false)"
    >
      <!-- Safe-area respecting panel -->
      <div
        class="surface-sidebar border-border-default fixed inset-y-0 right-0 z-50 flex w-80 max-w-[90vw] flex-col border-l shadow-2xl"
        style="
          padding-top: max(0.75rem, env(safe-area-inset-top, 0.75rem));
          padding-bottom: max(0.75rem, env(safe-area-inset-bottom, 0.75rem));
        "
        @click.stop
      >
        <div class="flex h-12 items-center justify-between px-4">
          <RouterLink
            to="/"
            class="flex items-center gap-2.5"
            @click="emit('update:modelValue', false)"
          >
            <div
              class="bg-surface-3 text-primary border-border-default flex h-9 w-9 items-center justify-center rounded-xl border"
            >
              <Volume2 aria-hidden="true" class="h-5 w-5" />
            </div>
            <span class="text-primary font-black tracking-tight">Music App</span>
          </RouterLink>

          <button
            type="button"
            aria-label="Close navigation menu"
            class="bg-surface-3 text-primary border-border-default flex h-9 w-9 items-center justify-center rounded-xl border"
            @click="emit('update:modelValue', false)"
          >
            <X aria-hidden="true" class="h-5 w-5" />
          </button>
        </div>

        <nav
          role="navigation"
          aria-label="Mobile navigation"
          class="flex-1 space-y-0.5 overflow-y-auto px-3 py-3"
          style="scrollbar-width: none"
        >
          <!-- Browse -->
          <p class="text-muted px-3 pt-3 pb-1 text-[10px] font-bold tracking-[0.15em] uppercase">
            Browse
          </p>
          <RouterLink
            v-for="item in browseItems"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors"
            :class="
              activeNavBase === item.to
                ? 'bg-accent/10 text-primary border-accent border-r-2'
                : 'text-secondary hover:bg-surface-hover hover:text-primary'
            "
            @click="emit('update:modelValue', false)"
          >
            <i aria-hidden="true" :class="item.icon" class="text-lg" />
            <span>{{ item.label }}</span>
          </RouterLink>

          <!-- Library -->
          <p class="text-muted px-3 pt-3 pb-1 text-[10px] font-bold tracking-[0.15em] uppercase">
            Library
          </p>
          <RouterLink
            v-for="item in libraryItems"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors"
            :class="
              activeNavBase === item.to
                ? 'bg-accent/10 text-primary border-accent border-r-2'
                : 'text-secondary hover:bg-surface-hover hover:text-primary'
            "
            @click="emit('update:modelValue', false)"
          >
            <i aria-hidden="true" :class="item.icon" class="text-lg" />
            <span>{{ item.label }}</span>
          </RouterLink>

          <!-- Social -->
          <p class="text-muted px-3 pt-3 pb-1 text-[10px] font-bold tracking-[0.15em] uppercase">
            Social
          </p>
          <RouterLink
            v-for="item in socialItems"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors"
            :class="
              activeNavBase === item.to
                ? 'bg-accent/10 text-primary border-accent border-r-2'
                : 'text-secondary hover:bg-surface-hover hover:text-primary'
            "
            @click="emit('update:modelValue', false)"
          >
            <i aria-hidden="true" :class="item.icon" class="text-lg" />
            <span>{{ item.label }}</span>
          </RouterLink>

          <!-- More -->
          <p class="text-muted px-3 pt-3 pb-1 text-[10px] font-bold tracking-[0.15em] uppercase">
            More
          </p>
          <RouterLink
            v-for="item in moreItems"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors"
            :class="
              activeNavBase === item.to
                ? 'bg-accent/10 text-primary border-accent border-r-2'
                : 'text-secondary hover:bg-surface-hover hover:text-primary'
            "
            @click="emit('update:modelValue', false)"
          >
            <i aria-hidden="true" :class="item.icon" class="text-lg" />
            <span>{{ item.label }}</span>
          </RouterLink>
        </nav>

        <div class="border-border-default mt-auto space-y-2 border-t px-3 pt-4">
          <template v-if="store.isAuthenticated">
            <!-- User profile card -->
            <div
              class="bg-surface-2 border-border-default flex items-center gap-3 rounded-xl border px-3 py-2"
            >
              <AppAvatar :src="store.user?.avatarUrl" :fullName="displayName" size="md" />
              <div class="min-w-0 flex-1">
                <p class="text-primary truncate text-sm font-bold">{{ displayName }}</p>
                <p class="text-muted text-[10px]">{{ isAdmin ? 'مدیر' : 'گذارنده' }}</p>
              </div>
            </div>

            <button
              type="button"
              class="text-secondary hover:bg-surface-hover hover:text-danger flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-colors"
              @click="handleLogout"
            >
              <LogOut aria-hidden="true" class="h-5 w-5" />
              <span>خروج از حساب</span>
            </button>
          </template>

          <template v-else>
            <RouterLink
              to="/auth/login"
              class="bg-accent text-accent-text hover:bg-accent-hover flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-colors"
              @click="emit('update:modelValue', false)"
            >
              <LogIn aria-hidden="true" class="h-5 w-5" />
              <span>ورود به حساب</span>
            </RouterLink>

            <RouterLink
              to="/auth/register"
              class="border-border-default text-primary hover:bg-surface-hover flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition-colors"
              @click="emit('update:modelValue', false)"
            >
              <span>ثبت‌نام در میوز</span>
            </RouterLink>
          </template>
        </div>
      </div>
    </button>
  </Transition>
</template>

<script setup lang="ts">
import { LogIn, LogOut, Volume2, X } from 'lucide-vue-next'
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import AppAvatar from '@/components/common/AppAvatar.vue'
import { useAuth } from '@/composables/auth/useAuth'
import { usePageMeta } from '@/composables/usePageMeta'
import { useUserAuthStore } from '@/stores'

defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const route = useRoute()
const store = useUserAuthStore()
const { logout } = useAuth()
const { activeNavBase, browseItems, libraryItems, moreItems, socialItems } = usePageMeta(route)

const isAdmin = computed(() => store.isAdmin)
const displayName = computed(
  () => store.user?.displayName || store.user?.username || store.user?.name || '',
)
const _initials = computed(() => {
  const name = displayName.value || ''
  const words = name.split(/\s+/).filter(Boolean)
  return words.length >= 2
    ? (words[0]![0]! + words[words.length - 1]![0]!).toUpperCase()
    : name.slice(0, 2).toUpperCase()
})

function handleLogout() {
  emit('update:modelValue', false)
  void logout()
}
</script>

<style scoped>
.slide-fade-enter-active,
.slide-fade-leave-active {
  transition:
    background-color 250ms cubic-bezier(0.4, 0, 0.2, 1),
    color 250ms cubic-bezier(0.4, 0, 0.2, 1);
}
.slide-fade-enter-from {
  opacity: 0;
}
.slide-fade-enter-from .w-80 {
  transform: translateX(100%);
}
.slide-fade-leave-to {
  opacity: 0;
}
.slide-fade-leave-to .w-80 {
  transform: translateX(100%);
}
</style>
