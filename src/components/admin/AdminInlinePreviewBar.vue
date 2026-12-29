<template>
  <Transition name="preview-slide">
    <div
      v-if="hasActivePreview"
      aria-label="پیش‌نمایش صوتی فعال"
      class="border-accent/30 bg-surface-2/95 flex flex-col gap-2 rounded-xl border px-3 py-2.5 shadow-sm sm:flex-row sm:items-center sm:gap-3"
      role="region"
    >
      <div class="flex min-w-0 items-center gap-2.5 sm:w-56 sm:shrink-0">
        <button
          :aria-label="playing ? 'توقف پیش‌نمایش' : 'پخش پیش‌نمایش'"
          class="bg-accent text-accent-text hover:bg-accent-hover flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 motion-reduce:transition-none"
          type="button"
          @click="toggleCurrent"
        >
          <Loader2
            v-if="loading"
            aria-hidden="true"
            class="h-4 w-4 animate-spin motion-reduce:animate-none"
          />
          <Pause v-else-if="playing" aria-hidden="true" class="h-4 w-4" />
          <Play v-else aria-hidden="true" class="ms-0.5 h-4 w-4" />
        </button>

        <div class="min-w-0 flex-1">
          <p class="text-primary truncate text-xs font-semibold" dir="auto">
            {{ previewTitle }}
          </p>
          <p v-if="previewSubtitle" class="text-tertiary truncate text-[11px]" dir="auto">
            {{ previewSubtitle }}
          </p>
        </div>
      </div>

      <div class="flex min-w-0 flex-1 items-center gap-2.5" dir="ltr">
        <span class="text-tertiary w-10 text-end text-[11px] tabular-nums">
          {{ formatTimePersian(currentTime) }}
        </span>
        <div
          ref="seekBarRef"
          :aria-valuemax="duration"
          :aria-valuemin="0"
          :aria-valuenow="currentTime"
          aria-label="نوار زمان پیش‌نمایش صدا"
          class="bg-surface-active relative h-2 flex-1 cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
          role="slider"
          tabindex="0"
          @click="onSeekClick"
          @keydown.left.prevent="skipSeconds(-5)"
          @keydown.right.prevent="skipSeconds(5)"
        >
          <div
            class="bg-accent absolute inset-y-0 inset-s-0 rounded-full transition-[width] duration-100 motion-reduce:transition-none"
            :style="{ width: `${progressPercent}%` }"
          />
        </div>
        <span class="text-tertiary w-10 text-start text-[11px] tabular-nums">
          {{ formatTimePersian(duration) }}
        </span>
      </div>

      <div class="flex items-center justify-between gap-2 sm:justify-end">
        <p v-if="error" class="text-danger text-[11px]" role="alert">
          {{ error }}
        </p>
        <button
          aria-label="بستن پیش‌نمایش صدا"
          class="text-tertiary hover:bg-surface-hover hover:text-primary flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 motion-reduce:transition-none"
          type="button"
          @click="stop"
        >
          <X aria-hidden="true" class="h-4 w-4" />
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { Loader2, Pause, Play, X } from 'lucide-vue-next'
import { computed, ref } from 'vue'

import { useSharedAudioPreview } from '@/composables/admin/useSharedAudioPreview'
import { formatTimePersian } from '@/utils/persian'

const {
  currentTime,
  duration,
  error,
  hasActivePreview,
  loading,
  playing,
  previewId,
  previewSrc,
  previewSubtitle,
  previewTitle,
  seekToRatio,
  skipSeconds,
  stop,
  togglePreview,
} = useSharedAudioPreview()

const seekBarRef = ref<HTMLElement | null>(null)

const progressPercent = computed(() => {
  if (!duration.value || !Number.isFinite(duration.value)) return 0
  return Math.max(0, Math.min(100, (currentTime.value / duration.value) * 100))
})

function onSeekClick(event: MouseEvent) {
  const bar = seekBarRef.value
  if (!bar || !duration.value) return
  const rect = bar.getBoundingClientRect()
  if (rect.width <= 0) return
  seekToRatio((event.clientX - rect.left) / rect.width)
}

function toggleCurrent() {
  if (!previewId.value || !previewSrc.value) return
  void togglePreview({
    id: previewId.value,
    src: previewSrc.value,
    subtitle: previewSubtitle.value,
    title: previewTitle.value,
  })
}
</script>

<style scoped>
.preview-slide-enter-active,
.preview-slide-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.preview-slide-enter-from,
.preview-slide-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
@media (prefers-reduced-motion: reduce) {
  .preview-slide-enter-active,
  .preview-slide-leave-active {
    transition: none;
  }
}
</style>
