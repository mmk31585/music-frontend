<template>
  <!-- OS-aware Native Release + PWA Install Banner -->
  <Transition name="pwa-slide">
    <div
      v-if="showNativeOrPwa"
      dir="rtl"
      role="status"
      class="glass-panel border-border-default fixed inset-x-3 bottom-36 z-40 mx-auto flex max-w-md items-center gap-3 rounded-2xl border px-3.5 py-3 shadow-2xl md:inset-x-auto md:inset-e-5 md:bottom-24 md:w-[390px]"
      style="margin-bottom: env(safe-area-inset-bottom, 0px)"
    >
      <div class="bg-accent-subtle flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
        <img
          src="/assets/brand/logo/muse-symbol.svg"
          alt="MUSE"
          class="h-6 w-6 object-contain"
        />
      </div>

      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5">
          <p class="text-primary truncate text-sm font-bold">
            {{ installOption?.title || 'نصب اپلیکیشن MUSE' }}
          </p>
          <span
            v-if="installOption"
            dir="ltr"
            class="bg-accent-subtle text-accent shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold"
          >
            {{ installOption.badge }}
          </span>
        </div>
        <p class="text-tertiary mt-0.5 truncate text-xs">
          {{
            installOption?.version
              ? `نسخه رسمی ${installOption.version} • دسترسی سریع‌تر و پخش روان‌تر`
              : 'دسترسی سریع‌تر، پنجره مستقل و تجربه روان‌تر'
          }}
        </p>
      </div>

      <div class="flex shrink-0 items-center gap-1.5">
        <a
          v-if="installOption"
          :href="installOption.downloadUrl"
          rel="noopener noreferrer"
          target="_blank"
          class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold transition-transform duration-150 active:scale-95 motion-reduce:transition-none"
        >
          <Download aria-hidden="true" class="h-3.5 w-3.5" />
          <span>دانلود</span>
        </a>
        <button
          v-if="showInstallBanner"
          type="button"
          class="border-border-default text-primary hover:bg-surface-hover min-h-9 shrink-0 cursor-pointer rounded-full border px-3 text-xs font-semibold transition-colors motion-reduce:transition-none"
          @click="onInstall"
        >
          وب‌اپ
        </button>
      </div>

      <button
        type="button"
        aria-label="بستن پیشنهاد نصب"
        class="text-tertiary hover:bg-surface-hover hover:text-primary flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors motion-reduce:transition-none"
        @click="onDismiss"
      >
        <X aria-hidden="true" class="h-4 w-4" />
      </button>
    </div>
  </Transition>

  <!-- iOS Safari manual Add to Home Screen guide -->
  <Transition name="pwa-slide">
    <div
      v-if="showIOS"
      dir="rtl"
      role="status"
      class="glass-panel border-border-default fixed inset-x-3 bottom-36 z-40 mx-auto flex max-w-md items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-2xl"
      style="margin-bottom: env(safe-area-inset-bottom, 0px)"
    >
      <div class="bg-info-subtle text-info flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
        <Share2 aria-hidden="true" class="h-4 w-4" />
      </div>

      <div class="min-w-0 flex-1">
        <p class="text-primary text-sm font-bold">افزودن MUSE به صفحه اصلی</p>
        <p class="text-secondary mt-1 text-xs leading-relaxed">
          روی دکمه
          <span class="bg-surface-hover text-primary mx-0.5 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium">
            <Share2 aria-hidden="true" class="h-3 w-3" />
            اشتراک‌گذاری
          </span>
          بزنید و سپس گزینه
          <span class="bg-surface-hover text-primary mx-0.5 inline-flex rounded px-1.5 py-0.5 text-[11px] font-medium">
            Add to Home Screen
          </span>
          را انتخاب کنید.
        </p>
      </div>

      <button
        type="button"
        aria-label="بستن راهنمای نصب"
        class="text-tertiary hover:bg-surface-hover hover:text-primary flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors motion-reduce:transition-none"
        @click="dismissIOSInstructions"
      >
        <X aria-hidden="true" class="h-4 w-4" />
      </button>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { Download, Share2, X } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'

import { useAppInstall } from '@/composables/useAppInstall'
import { usePwa } from '@/composables/usePwa'

const route = useRoute()
const {
  dismissInstall,
  dismissIOSInstructions,
  promptInstall,
  showInstallBanner,
  showIOSBanner,
} = usePwa()
const { fetchLatestReleases, installOption, isNative, os } = useAppInstall()

const DISMISS_KEY = 'muse:native_install_dismissed_at'
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

const readyToShow = ref(false)
const nativeDismissed = ref(false)
let delayTimer: null | ReturnType<typeof setTimeout> = null

const isHomeRoute = computed(() => {
  const name = String(route.name || '')
  return name === 'app.home' || route.path === '/' || route.path === '/home'
})

function checkNativeDismissed(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_KEY)
    if (!raw) return false
    return Date.now() - Number(raw) < DISMISS_TTL_MS
  } catch {
    return false
  }
}

const showNativeOrPwa = computed(() => {
  if (!readyToShow.value || isNative || !isHomeRoute.value) return false
  if (os === 'ios') return false
  return showInstallBanner.value || (Boolean(installOption.value) && !nativeDismissed.value)
})

const showIOS = computed(() => readyToShow.value && !isNative && isHomeRoute.value && showIOSBanner.value)

async function onInstall() {
  await promptInstall()
}

function onDismiss() {
  nativeDismissed.value = true
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
  } catch {
    // ignore storage errors
  }
  dismissInstall()
}

onMounted(() => {
  nativeDismissed.value = checkNativeDismissed()
  if (!isNative) {
    void fetchLatestReleases()
  }
  delayTimer = setTimeout(() => {
    readyToShow.value = true
  }, 4500)
})

onUnmounted(() => {
  if (delayTimer) clearTimeout(delayTimer)
})
</script>

<style scoped>
.pwa-slide-enter-active,
.pwa-slide-leave-active {
  transition:
    opacity 0.25s ease,
    transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.pwa-slide-enter-from,
.pwa-slide-leave-to {
  opacity: 0;
  transform: translateY(12px);
}
@media (prefers-reduced-motion: reduce) {
  .pwa-slide-enter-active,
  .pwa-slide-leave-active {
    transition: none;
  }
}
</style>
