<template>
  <div dir="rtl" class="space-y-4">
    <!-- Theme Mode -->
    <div>
      <p class="text-tertiary mb-2 text-[11px] font-semibold">پوسته</p>
      <div
        role="group"
        aria-label="حالت نمایش"
        class="bg-surface-overlay grid grid-cols-3 gap-1 rounded-xl p-1"
      >
        <button
          v-for="option in themeOptions"
          :key="option.value"
          type="button"
          :aria-pressed="theme.state.mode === option.value"
          :class="[
            'flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors motion-reduce:transition-none',
            theme.state.mode === option.value
              ? 'bg-surface-active text-primary shadow-sm'
              : 'text-tertiary hover:text-secondary',
          ]"
          @click="theme.setMode(option.value)"
        >
          <component :is="option.icon" aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
          <span>{{ option.label }}</span>
        </button>
      </div>
    </div>

    <!-- Primary Accent Color -->
    <div>
      <p class="text-tertiary mb-2 text-[11px] font-semibold">رنگ تأکید</p>
      <div role="group" aria-label="رنگ تأکید" class="flex flex-wrap gap-2">
        <button
          v-for="color in theme.availablePrimaries"
          :key="color"
          type="button"
          :aria-label="getPrimaryLabel(color)"
          :aria-pressed="theme.state.primary === color"
          :title="getPrimaryLabel(color)"
          :class="[
            'ring-border-default flex h-7 w-7 items-center justify-center rounded-full ring-1 transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transform-none motion-reduce:transition-none',
            theme.state.primary === color
              ? 'ring-primary scale-105 ring-2'
              : 'opacity-85 hover:opacity-100',
          ]"
          :style="{ backgroundColor: theme.primaryPalettes[color]?.[500] ?? color }"
          @click="theme.setPrimary(color)"
        >
          <Check
            v-if="theme.state.primary === color"
            aria-hidden="true"
            class="h-3.5 w-3.5 text-white drop-shadow"
          />
        </button>
      </div>
    </div>

    <!-- Surface Palette -->
    <div>
      <p class="text-tertiary mb-2 text-[11px] font-semibold">پس‌زمینه</p>
      <div role="group" aria-label="پالت پس‌زمینه" class="grid grid-cols-2 gap-1.5">
        <button
          v-for="surface in theme.availableSurfaces"
          :key="surface"
          type="button"
          :aria-pressed="theme.state.surface === surface"
          :class="[
            'flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors motion-reduce:transition-none',
            theme.state.surface === surface
              ? 'bg-surface-active text-primary ring-border-strong ring-1'
              : 'bg-surface-hover/60 text-tertiary hover:bg-surface-hover hover:text-secondary',
          ]"
          @click="theme.setSurface(surface)"
        >
          <span
            class="ring-border-default h-4 w-4 shrink-0 rounded-full ring-1"
            :style="{ backgroundColor: getSurfaceSwatch(surface) }"
          />
          <span class="truncate">{{ getSurfaceLabel(surface) }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Check, Monitor, Moon, Sun } from 'lucide-vue-next'
import { type Component, computed } from 'vue'

import { type SurfaceColor, useTheme } from '@/composables/useTheme'

type ThemeMode = 'dark' | 'light' | 'system'

interface ThemeOption {
  icon: Component
  label: string
  value: ThemeMode
}

const primaryLabels: Record<string, string> = {
  amber: 'کهربایی',
  cyan: 'فیروزه‌ای',
  emerald: 'زمردی',
  indigo: 'نیلی',
  rose: 'رز',
  violet: 'بنفش',
}

const surfaceLabels: Record<string, string> = {
  graphite: 'گرافیت',
  midnight: 'نیمه‌شب',
  stone: 'سنگی',
  warm: 'گرم',
}

const theme = useTheme()

const isDarkMode = computed(() => {
  if (theme.state.mode === 'dark') return true
  if (theme.state.mode === 'light') return false
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
})

function getSurfaceSwatch(surface: SurfaceColor): string {
  const palette = theme.surfacePalettes[surface]
  return isDarkMode.value ? (palette['800'] ?? '#27272a') : (palette['100'] ?? '#e4e4e7')
}

const themeOptions: ThemeOption[] = [
  { icon: Moon, label: 'تیره', value: 'dark' },
  { icon: Sun, label: 'روشن', value: 'light' },
  { icon: Monitor, label: 'سیستم', value: 'system' },
]

function getPrimaryLabel(value: string): string {
  return primaryLabels[value] ?? value
}

function getSurfaceLabel(value: string): string {
  return surfaceLabels[value] ?? value
}
</script>