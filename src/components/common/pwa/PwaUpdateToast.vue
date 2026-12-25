<template>
  <Transition name="pwa-update-fade">
    <div
      v-if="hasUpdate"
      dir="rtl"
      role="status"
      aria-live="polite"
      class="pwa-toast-pos pointer-events-none fixed inset-x-3 z-60 flex items-start justify-center sm:inset-x-auto sm:inset-e-5 sm:items-end"
    >
      <div
        class="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-accent/25 bg-[#12151e]/95 px-3.5 py-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:w-auto sm:min-w-[300px]"
      >
        <div
          class="bg-accent/15 text-accent flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/20"
        >
          <Sparkles
            v-if="!isApplyingUpdate"
            aria-hidden="true"
            class="h-4.5 w-4.5"
          />
          <RefreshCw
            v-else
            aria-hidden="true"
            class="h-4 w-4 animate-spin motion-reduce:animate-none"
          />
        </div>

        <div class="min-w-0 flex-1">
          <p class="text-primary truncate text-xs font-bold sm:text-[13px]">
            {{ statusTitle }}
          </p>
          <p class="text-tertiary mt-0.5 truncate text-[11px]">
            {{ statusSubtitle }}
          </p>
        </div>

        <button
          v-if="deferredUntilPause && !isApplyingUpdate"
          type="button"
          class="bg-accent text-accent-text hover:bg-accent-hover min-h-8 shrink-0 cursor-pointer rounded-full px-3 text-[11px] font-bold transition-transform duration-150 active:scale-95 motion-reduce:transition-none"
          @click="applyNow"
        >
          الان
        </button>

        <button
          v-if="!isApplyingUpdate"
          type="button"
          aria-label="بستن اعلان به‌روزرسانی"
          class="text-tertiary hover:bg-white/10 hover:text-primary flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors motion-reduce:transition-none"
          @click="dismissUpdate"
        >
          <X aria-hidden="true" class="h-4 w-4" />
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { RefreshCw, Sparkles, X } from 'lucide-vue-next'
import { computed } from 'vue'

import { usePwa } from '@/composables/usePwa'

const { applyUpdate, deferredUntilPause, dismissUpdate, hasUpdate, isApplyingUpdate } = usePwa()

const statusTitle = computed(() => {
  if (isApplyingUpdate.value) return 'در حال اعمال نسخه جدید…'
  if (deferredUntilPause.value) return 'نسخه جدید آماده است'
  return 'میوز به‌زودی به‌روزرسانی می‌شود'
})

const statusSubtitle = computed(() => {
  if (isApplyingUpdate.value) return 'چند لحظه صبر کنید'
  if (deferredUntilPause.value) return 'پس از توقف پخش خودکار اعمال می‌شود'
  return 'به‌صورت خودکار اعمال خواهد شد'
})

function applyNow() {
  void applyUpdate({ force: true })
}
</script>

<style scoped>
.pwa-toast-pos {
  top: calc(4.5rem + env(safe-area-inset-top, 0px));
}

@media (min-width: 640px) {
  .pwa-toast-pos {
    top: auto;
    bottom: 6rem;
  }
}

.pwa-update-fade-enter-active,
.pwa-update-fade-leave-active {
  transition:
    opacity 220ms ease,
    transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
}
.pwa-update-fade-enter-from,
.pwa-update-fade-leave-to {
  opacity: 0;
  transform: translate3d(0, -10px, 0) scale(0.98);
}

@media (min-width: 640px) {
  .pwa-update-fade-enter-from,
  .pwa-update-fade-leave-to {
    transform: translate3d(0, 10px, 0) scale(0.98);
  }
}

@media (prefers-reduced-motion: reduce) {
  .pwa-update-fade-enter-active,
  .pwa-update-fade-leave-active {
    transition: none;
  }
}
</style>
