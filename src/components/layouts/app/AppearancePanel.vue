<template>
  <div class="space-y-4">
    <!-- Theme Mode -->
    <div>
      <p class="text-tertiary mb-2 text-[11px] font-semibold tracking-wider uppercase">Theme</p>
      <div
        role="group"
        aria-label="Theme mode"
        class="bg-surface-overlay grid grid-cols-3 gap-1 rounded-xl p-1"
      >
        <button
          v-for="option in themeOptions"
          :key="option.value"
          type="button"
          :aria-pressed="theme.state.mode === option.value"
          :class="[
            'flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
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
      <p class="text-tertiary mb-2 text-[11px] font-semibold tracking-wider uppercase">
        Accent Color
      </p>
      <div role="group" aria-label="Accent color" class="flex flex-wrap gap-2">
        <button
          v-for="color in theme.availablePrimaries"
          :key="color"
          type="button"
          :aria-label="formatLabel(color)"
          :aria-pressed="theme.state.primary === color"
          :title="formatLabel(color)"
          :class="[
            'ring-border-default flex h-7 w-7 items-center justify-center rounded-full ring-1 transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2',
            theme.state.primary === color
              ? 'ring-primary scale-105 ring-2'
              : 'opacity-85 hover:opacity-100',
          ]"
          :style="{ backgroundColor: color }"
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
      <p class="text-tertiary mb-2 text-[11px] font-semibold tracking-wider uppercase">Surface</p>
      <div role="group" aria-label="Surface palette" class="grid grid-cols-2 gap-1.5">
        <button
          v-for="surface in theme.availableSurfaces"
          :key="surface"
          type="button"
          :aria-pressed="theme.state.surface === surface"
          :class="[
            'flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors',
            theme.state.surface === surface
              ? 'bg-surface-active text-primary ring-border-strong ring-1'
              : 'bg-surface-hover/60 text-tertiary hover:bg-surface-hover hover:text-secondary',
          ]"
          @click="theme.setSurface(surface)"
        >
          <span
            class="ring-border-default h-3.5 w-3.5 shrink-0 rounded-full ring-1"
            :style="{ backgroundColor: theme.surfacePalettes[surface][700] }"
          />
          <!--
            Inline backgroundColor is redundant — the button's conditional classes
            (bg-surface-active / bg-surface-hover-60) already handle the visual state.
            The CSS variable --s-700 is set by useTheme.applyTheme() and propagates
            to the rest of the app automatically.
          -->
          <span class="truncate capitalize">{{ surface }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Check, Monitor, Moon, Sun } from 'lucide-vue-next'
import { type Component } from 'vue'

import { useTheme } from '@/composables/useTheme'

type ThemeMode = 'dark' | 'light' | 'system'

interface ThemeOption {
  icon: Component
  label: string
  value: ThemeMode
}

const theme = useTheme()

const themeOptions: ThemeOption[] = [
  { icon: Moon, label: 'Dark', value: 'dark' },
  { icon: Sun, label: 'Light', value: 'light' },
  { icon: Monitor, label: 'System', value: 'system' },
]

function formatLabel(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
</script>