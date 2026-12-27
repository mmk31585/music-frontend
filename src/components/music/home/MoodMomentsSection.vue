<template>
  <section class="mb-7 md:mb-10" aria-labelledby="home-moments-title">
    <div class="mb-3.5 flex items-center justify-between gap-2 px-0.5">
      <div class="text-start">
        <h2 id="home-moments-title" class="moments-title text-base font-extrabold sm:text-lg">
          الان به چه موسیقی‌ای نیاز داری؟
        </h2>
        <p class="moments-subtitle mt-0.5 text-xs">
          انتخاب بر اساس حال‌وهوای لحظه‌ای، جدا از سلیقه همیشگی
        </p>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
      <button
        v-for="moment in moments"
        :key="moment.id"
        type="button"
        class="moment-card group flex items-center gap-3 rounded-2xl p-3 text-start transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 sm:p-3.5"
        :style="{ '--moment-accent': moment.accent }"
        @click="openMoment(moment.query)"
      >
        <div class="moment-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105">
          <component :is="moment.icon" class="h-5 w-5" aria-hidden="true" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="moment-label truncate text-xs font-bold sm:text-sm">{{ moment.title }}</p>
          <p class="moment-desc truncate text-[11px]">{{ moment.subtitle }}</p>
        </div>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { Brain, Car, Moon, Zap } from 'lucide-vue-next'
import { useRouter } from 'vue-router'

import { useUserAuthStore } from '@/stores/user-auth'

const router = useRouter()
const auth = useUserAuthStore()

const moments = [
  {
    accent: '#38bdf8',
    icon: Car,
    id: 'night_drive',
    query: 'رانندگی شبانه اتمسفریک',
    subtitle: 'اتمسفریک و روان',
    title: 'رانندگی شبانه',
  },
  {
    accent: '#2dd4bf',
    icon: Brain,
    id: 'focus',
    query: 'آرام برای تمرکز و مطالعه',
    subtitle: 'آرام و بی‌حاشیه',
    title: 'تمرکز و مطالعه',
  },
  {
    accent: '#f59e0b',
    icon: Zap,
    id: 'energy',
    query: 'پرانرژی و متفاوت',
    subtitle: 'ریتم تند و تازه',
    title: 'شروع پرانرژی',
  },
  {
    accent: '#a78bfa',
    icon: Moon,
    id: 'unwind',
    query: 'ملایم برای استراحت بدون غم',
    subtitle: 'ملایم و سبک',
    title: 'آرامش آخر شب',
  },
]

function openMoment(query: string) {
  if (auth.isAuthenticated && !auth.isGuest) {
    void router.push({ name: 'ai.mood-explorer', query: { prompt: query } })
    return
  }
  void router.push({ name: 'app.search', query: { q: query } })
}
</script>

<style scoped>
.moments-title {
  color: var(--c-on-surface, rgba(255, 255, 255, 0.94));
}

.moments-subtitle {
  color: var(--c-text-muted, rgba(255, 255, 255, 0.58));
}

.moment-card {
  border: 1px solid rgba(255, 255, 255, 0.08);
  background:
    radial-gradient(ellipse 90% 100% at 100% 0%, color-mix(in srgb, var(--moment-accent) 14%, transparent), transparent 65%),
    color-mix(in srgb, var(--c-surface-container, #13151d) 88%, transparent);
  cursor: pointer;
}

.moment-card:hover {
  border-color: color-mix(in srgb, var(--moment-accent) 45%, transparent);
  transform: translateY(-1px);
}

.moment-card:focus-visible {
  outline-color: var(--moment-accent);
}

.moment-icon {
  background: color-mix(in srgb, var(--moment-accent) 16%, transparent);
  color: var(--moment-accent);
}

.moment-label {
  color: var(--c-on-surface, rgba(255, 255, 255, 0.94));
}

.moment-desc {
  color: var(--c-text-muted, rgba(255, 255, 255, 0.58));
}

@media (prefers-reduced-motion: reduce) {
  .moment-card,
  .moment-icon {
    transition: none;
  }
  .moment-card:hover {
    transform: none;
  }
}
</style>
