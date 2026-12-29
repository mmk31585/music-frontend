<template>
  <header
    class="relative z-10 flex shrink-0 items-center justify-between gap-2 px-3 pb-1"
    style="padding-top: max(0.5rem, env(safe-area-inset-top, 0.5rem))"
  >
    <button
      type="button"
      class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/75 transition-colors duration-150 hover:bg-white/10 hover:text-white active:scale-95 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
      aria-label="بستن پخش‌کننده"
      title="بستن"
      @click="$emit('close')"
    >
      <ChevronDown aria-hidden="true" class="h-6 w-6" />
    </button>

    <div class="min-w-0 flex-1 text-center">
      <p class="truncate text-[11px] font-semibold tracking-wide text-white/70">
        {{ subtitle }}
      </p>
      <p v-if="title" class="text-xs font-bold text-white/90">
        <MarqueeText align="center" :text="title" :speed="34" />
      </p>
    </div>

    <button
      v-if="showBackToArtwork"
      type="button"
      class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/75 transition-colors duration-150 hover:bg-white/10 hover:text-white active:scale-95 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
      aria-label="بازگشت به کاور آهنگ"
      title="نمایش کاور"
      @click="$emit('back-to-artwork')"
    >
      <Disc3 aria-hidden="true" class="h-5 w-5" />
    </button>
    <button
      v-else
      type="button"
      class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/80 transition-all duration-150 hover:bg-white/10 hover:text-white active:scale-90 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none disabled:opacity-30"
      :disabled="!canAddToPlaylist"
      aria-label="گزینه‌های بیشتر"
      title="گزینه‌های بیشتر"
      @click="$emit('open-menu')"
    >
      <MoreHorizontal aria-hidden="true" class="h-5 w-5" />
    </button>
  </header>
</template>

<script setup lang="ts">
import { ChevronDown, Disc3, MoreHorizontal } from 'lucide-vue-next'

import MarqueeText from '@/components/common/MarqueeText.vue'

defineProps<{
  canAddToPlaylist?: boolean
  showBackToArtwork?: boolean
  subtitle: string
  title?: string
}>()

defineEmits<{
  'add-to-playlist': []
  'back-to-artwork': []
  close: []
  'open-menu': []
}>()
</script>
