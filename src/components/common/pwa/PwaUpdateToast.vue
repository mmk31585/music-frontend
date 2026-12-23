<template>
  <Transition name="pwa-update-fade">
    <div
      v-if="hasUpdate"
      dir="rtl"
      role="status"
      aria-live="polite"
      class="pointer-events-none fixed inset-x-3 top-4 z-50 flex justify-center sm:inset-x-auto sm:inset-e-5 sm:top-auto sm:bottom-24"
    >
      <div
        class="glass-panel border-border-default pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border px-3.5 py-2.5 shadow-2xl"
      >
        <div
          class="bg-accent-subtle text-accent flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
        >
          <RefreshCw
            aria-hidden="true"
            class="h-4 w-4"
            :class="{ 'animate-spin motion-reduce:animate-none': isApplyingUpdate }"
          />
        </div>

        <div class="min-w-0 flex-1">
          <p class="text-primary truncate text-xs font-bold sm:text-sm">
            نسخه جدید MUSE آماده است
          </p>
          <p v-if="deferredUntilPause" class="text-accent mt-0.5 text-[11px]">
            پس از توقف پخش، به‌صورت خودکار اعمال می‌شود.
          </p>
          <p v-else-if="player.isPlaying" class="text-tertiary mt-0.5 text-[11px]">
            برای قطع‌نشدن پخش، بعد از توقف اعمال می‌شود.
          </p>
        </div>

        <button
          type="button"
          :disabled="isApplyingUpdate"
          class="bg-accent text-accent-text hover:bg-accent-hover min-h-8 shrink-0 cursor-pointer rounded-full px-3 text-xs font-bold transition-transform duration-150 active:scale-95 disabled:opacity-60 motion-reduce:transition-none"
          @click="handleUpdateClick"
        >
          {{ buttonLabel }}
        </button>

        <button
          type="button"
          aria-label="بعداً یادآوری کن"
          class="text-tertiary hover:bg-surface-hover hover:text-primary flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors motion-reduce:transition-none"
          @click="dismissUpdate"
        >
          <X aria-hidden="true" class="h-4 w-4" />
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { RefreshCw, X } from 'lucide-vue-next'
import { computed } from 'vue'

import { usePwa } from '@/composables/usePwa'
import { usePlayerStore } from '@/stores/player'

const { applyUpdate, deferredUntilPause, dismissUpdate, hasUpdate, isApplyingUpdate } = usePwa()
const player = usePlayerStore()

const buttonLabel = computed(() => {
  if (isApplyingUpdate.value) return 'در حال اعمال…'
  if (deferredUntilPause.value) return 'اعمال الان'
  return 'به‌روزرسانی'
})

function handleUpdateClick() {
  // First click while playing defers cleanly; second click ("اعمال الان") saves state and reloads.
  const force = deferredUntilPause.value || !player.isPlaying
  void applyUpdate({ force })
}
</script>

<style scoped>
.pwa-update-fade-enter-active,
.pwa-update-fade-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}
.pwa-update-fade-enter-from,
.pwa-update-fade-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
@media (prefers-reduced-motion: reduce) {
  .pwa-update-fade-enter-active,
  .pwa-update-fade-leave-active {
    transition: none;
  }
}
</style>
