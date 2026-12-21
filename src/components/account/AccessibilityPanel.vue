<script setup lang="ts">
import { Accessibility, Contrast, Languages, RotateCcw, Subtitles, Type, Wind } from 'lucide-vue-next'

import type { Locale } from '@/locales'
import type { FontScale, LyricsMode, MotionPreference } from '@/stores/accessibility'

import { useAccessibilityStore } from '@/stores/accessibility'
import { useLocaleStore } from '@/stores/locale'

const localeStore = useLocaleStore()
const accessibilityStore = useAccessibilityStore()

const LANGUAGE_OPTIONS: Array<{ key: Locale; label: string }> = [
  { key: 'fa', label: 'فارسی (RTL)' },
  { key: 'en', label: 'English (LTR)' },
]

const FONT_SCALE_OPTIONS: Array<{ key: FontScale; label: string }> = [
  { key: 'default', label: 'پیش‌فرض' },
  { key: 'large', label: 'بزرگ' },
  { key: 'xlarge', label: 'خیلی بزرگ' },
]

const MOTION_OPTIONS: Array<{ key: MotionPreference; label: string }> = [
  { key: 'system', label: 'هماهنگ با سیستم' },
  { key: 'reduce', label: 'کاهش انیمیشن' },
  { key: 'allow', label: 'فعال' },
]

const LYRICS_MODE_OPTIONS: Array<{ key: LyricsMode; label: string }> = [
  { key: 'synced', label: 'هماهنگ با پخش' },
  { key: 'manual', label: 'مطالعه دستی' },
  { key: 'plain', label: 'متن ساده' },
]
</script>

<template>
  <div class="a11y-panel rounded-2xl p-4 sm:rounded-3xl sm:p-8" dir="rtl">
    <div class="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div class="flex items-start gap-3">
        <div class="a11y-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
          <Accessibility aria-hidden="true" class="h-5 w-5" />
        </div>
        <div>
          <h3 class="a11y-title text-base font-bold">زبان و دسترس‌پذیری</h3>
          <p class="a11y-muted mt-0.5 text-xs leading-5">
            تغییرات بلافاصله اعمال می‌شوند و به‌صورت محلی در مرورگر شما ذخیره می‌گردند.
          </p>
        </div>
      </div>

      <button
        type="button"
        class="a11y-reset-btn inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
        @click="accessibilityStore.resetAccessibility()"
      >
        <RotateCcw aria-hidden="true" class="h-3.5 w-3.5" />
        <span>بازنشانی</span>
      </button>
    </div>

    <div class="space-y-6">
      <!-- UI Language -->
      <fieldset class="space-y-2.5">
        <legend class="a11y-label flex items-center gap-2 text-sm font-semibold">
          <Languages aria-hidden="true" class="a11y-accent h-4 w-4" />
          <span>زبان رابط کاربری</span>
        </legend>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            v-for="opt in LANGUAGE_OPTIONS"
            :key="opt.key"
            type="button"
            :aria-pressed="localeStore.locale === opt.key"
            class="a11y-option flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl px-4 text-sm font-semibold"
            :class="{ 'is-selected': localeStore.locale === opt.key }"
            @click="localeStore.setLocale(opt.key)"
          >
            {{ opt.label }}
          </button>
        </div>
      </fieldset>

      <!-- Text Size -->
      <fieldset class="space-y-2.5">
        <legend class="a11y-label flex items-center gap-2 text-sm font-semibold">
          <Type aria-hidden="true" class="a11y-accent h-4 w-4" />
          <span>اندازه متن</span>
        </legend>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            v-for="opt in FONT_SCALE_OPTIONS"
            :key="opt.key"
            type="button"
            :aria-pressed="accessibilityStore.fontScale === opt.key"
            class="a11y-option flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl px-4 text-sm font-semibold"
            :class="{ 'is-selected': accessibilityStore.fontScale === opt.key }"
            @click="accessibilityStore.setFontScale(opt.key)"
          >
            {{ opt.label }}
          </button>
        </div>
      </fieldset>

      <!-- Motion -->
      <fieldset class="space-y-2.5">
        <legend class="a11y-label flex items-center gap-2 text-sm font-semibold">
          <Wind aria-hidden="true" class="a11y-accent h-4 w-4" />
          <span>انیمیشن و حرکت</span>
        </legend>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            v-for="opt in MOTION_OPTIONS"
            :key="opt.key"
            type="button"
            :aria-pressed="accessibilityStore.motion === opt.key"
            class="a11y-option flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl px-4 text-sm font-semibold"
            :class="{ 'is-selected': accessibilityStore.motion === opt.key }"
            @click="accessibilityStore.setMotion(opt.key)"
          >
            {{ opt.label }}
          </button>
        </div>
      </fieldset>

      <!-- High Contrast Switch -->
      <div class="a11y-switch-row flex items-center justify-between gap-4 rounded-2xl p-4">
        <div class="flex min-w-0 items-start gap-3">
          <Contrast aria-hidden="true" class="a11y-accent mt-0.5 h-4 w-4 shrink-0" />
          <div class="min-w-0">
            <p class="a11y-title text-sm font-semibold">کنتراست بالا</p>
            <p class="a11y-muted mt-0.5 text-xs leading-5">
              افزایش کنتراست متن‌ها، حاشیه‌ها و حلقه فوکوس صفحه‌کلید
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          :aria-checked="accessibilityStore.highContrast"
          aria-label="کنتراست بالا"
          class="a11y-switch shrink-0 cursor-pointer"
          :class="{ 'is-on': accessibilityStore.highContrast }"
          @click="accessibilityStore.setHighContrast(!accessibilityStore.highContrast)"
        >
          <span class="a11y-switch-track">
            <span class="a11y-switch-thumb" />
          </span>
        </button>
      </div>

      <!-- Lyrics Reading Mode -->
      <fieldset class="space-y-2.5">
        <legend class="a11y-label flex items-center gap-2 text-sm font-semibold">
          <Subtitles aria-hidden="true" class="a11y-accent h-4 w-4" />
          <span>حالت مطالعه متن آهنگ</span>
        </legend>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            v-for="opt in LYRICS_MODE_OPTIONS"
            :key="opt.key"
            type="button"
            :aria-pressed="accessibilityStore.lyricsMode === opt.key"
            class="a11y-option flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl px-4 text-sm font-semibold"
            :class="{ 'is-selected': accessibilityStore.lyricsMode === opt.key }"
            @click="accessibilityStore.setLyricsMode(opt.key)"
          >
            {{ opt.label }}
          </button>
        </div>
      </fieldset>
    </div>
  </div>
</template>

<style scoped>
.a11y-panel {
  background: color-mix(in srgb, var(--surface-1) 86%, transparent);
  backdrop-filter: blur(18px);
  border: 1px solid var(--border-subtle);
  box-shadow: var(--shadow-card);
}

.a11y-icon {
  background: var(--accent-subtle);
  color: var(--accent);
}

.a11y-title {
  color: var(--text-primary);
}

.a11y-label {
  color: var(--text-secondary);
}

.a11y-muted {
  color: var(--text-tertiary);
}

.a11y-accent {
  color: var(--accent);
}

.a11y-reset-btn {
  background: var(--surface-2);
  border: 1px solid var(--border-default);
  color: var(--text-primary);
  transition:
    background-color 160ms ease,
    border-color 160ms ease;
}

.a11y-reset-btn:hover {
  background: var(--surface-hover);
  border-color: var(--border-strong);
}

.a11y-option {
  background: var(--surface-2);
  border: 1px solid var(--border-default);
  color: var(--text-secondary);
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease;
}

.a11y-option:hover {
  background: var(--surface-hover);
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.a11y-option.is-selected {
  background: var(--accent-subtle);
  border-color: var(--accent);
  color: var(--text-primary);
}

.a11y-switch-row {
  background: var(--surface-2);
  border: 1px solid var(--border-subtle);
}

.a11y-switch {
  display: inline-flex;
  min-width: 48px;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: transparent;
}

.a11y-switch-track {
  position: relative;
  display: inline-flex;
  width: 44px;
  height: 24px;
  align-items: center;
  padding: 2px;
  border-radius: 999px;
  background: var(--surface-4);
  border: 1px solid var(--border-default);
  transition:
    background-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.a11y-switch.is-on .a11y-switch-track {
  background: var(--accent);
  border-color: transparent;
}

.a11y-switch-thumb {
  width: 18px;
  height: 18px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.28);
  transform: translateX(0);
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

[dir='rtl'] .a11y-switch.is-on .a11y-switch-thumb {
  transform: translateX(-20px);
}

[dir='ltr'] .a11y-switch.is-on .a11y-switch-thumb {
  transform: translateX(20px);
}

.a11y-reset-btn:focus-visible,
.a11y-option:focus-visible,
.a11y-switch:focus-visible {
  outline: var(--ring-width, 2px) solid var(--ring-focus, var(--accent));
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  html:not(.allow-motion) .a11y-reset-btn,
  html:not(.allow-motion) .a11y-option,
  html:not(.allow-motion) .a11y-switch-track,
  html:not(.allow-motion) .a11y-switch-thumb {
    transition: none;
  }
}
</style>
