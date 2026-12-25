<template>
  <div class="flex flex-col items-center justify-center px-3 py-1">
    <div
      ref="artworkRef"
      class="artwork-swipe-zone relative touch-pan-y select-none"
      :style="dragStyle"
    >
      <Transition :name="transitionName" mode="out-in">
        <div
          :key="trackKey"
          class="artwork-frame relative aspect-square w-[min(84vw,356px,42dvh)] overflow-hidden rounded-[28px] border border-white/12 shadow-2xl"
          :class="{
            'artwork-frame--playing': isPlaying && !isLoading,
            'artwork-frame--paused': !isPlaying && !isLoading,
          }"
          :style="shadowStyle"
        >
          <CoverImage
            v-if="coverUrl"
            :src="coverUrl"
            :alt="title || 'کاور آهنگ'"
            container-class="h-full w-full"
            img-class="pointer-events-none h-full w-full object-cover"
          />
          <div
            v-else
            class="flex h-full w-full items-center justify-center bg-linear-to-br from-accent/25 via-accent/10 to-white/5"
          >
            <Music aria-hidden="true" class="h-16 w-16 text-white/35" />
          </div>
        </div>
      </Transition>

      <!-- Subtle drag hint chevron -->
      <div
        v-if="isDragging && Math.abs(dragX) > 22"
        aria-hidden="true"
        class="pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white/90 backdrop-blur-md"
        :class="dragX < 0 ? 'right-3' : 'left-3'"
      >
        <SkipForward v-if="dragX < 0 && hasNext" class="h-4 w-4" />
        <SkipBack v-else-if="dragX > 0 && hasPrevious" class="h-4 w-4" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Music, SkipBack, SkipForward } from 'lucide-vue-next'
import { computed, ref, toRef } from 'vue'

import CoverImage from '@/components/common/CoverImage.vue'
import { useArtworkSwipe } from '@/composables/player/useArtworkSwipe'

const props = defineProps<{
  coverUrl: null | string
  hasNext: boolean
  hasPrevious: boolean
  isLoading: boolean
  isPlaying: boolean
  progressColor: string
  title?: string
  trackKey: string
}>()

const emit = defineEmits<{
  next: []
  previous: []
}>()

const artworkRef = ref<HTMLElement | null>(null)

const { dragStyle, dragX, isDragging, lastSwipeDirection } = useArtworkSwipe({
  element: artworkRef,
  hasNext: toRef(props, 'hasNext'),
  hasPrevious: toRef(props, 'hasPrevious'),
  onNext: () => emit('next'),
  onPrevious: () => emit('previous'),
})

const transitionName = computed(() => {
  if (lastSwipeDirection.value === 'prev') return 'art-slide-prev'
  return 'art-slide-next'
})

const shadowStyle = computed(() => {
  if (!props.isPlaying) {
    return { boxShadow: '0 18px 42px rgba(0, 0, 0, 0.5)' }
  }
  return {
    boxShadow: `0 24px 68px color-mix(in srgb, ${props.progressColor} 34%, transparent), 0 12px 32px rgba(0, 0, 0, 0.45)`,
  }
})
</script>

<style scoped>
.artwork-frame {
  transition:
    transform 460ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 360ms ease,
    box-shadow 500ms ease;
  will-change: transform;
}

.artwork-frame--playing {
  transform: scale(1);
  animation: artwork-breathe 5.5s ease-in-out infinite;
}

.artwork-frame--paused {
  opacity: 0.9;
  transform: scale(0.92);
}

@keyframes artwork-breathe {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.018);
  }
}

.art-slide-next-enter-active,
.art-slide-next-leave-active,
.art-slide-prev-enter-active,
.art-slide-prev-leave-active {
  transition:
    transform 300ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 240ms ease;
}

.art-slide-next-enter-from {
  opacity: 0;
  transform: translate3d(42px, 0, 0) scale(0.94);
}
.art-slide-next-leave-to {
  opacity: 0;
  transform: translate3d(-42px, 0, 0) scale(0.94);
}

.art-slide-prev-enter-from {
  opacity: 0;
  transform: translate3d(-42px, 0, 0) scale(0.94);
}
.art-slide-prev-leave-to {
  opacity: 0;
  transform: translate3d(42px, 0, 0) scale(0.94);
}

@media (prefers-reduced-motion: reduce) {
  .artwork-frame,
  .art-slide-next-enter-active,
  .art-slide-next-leave-active,
  .art-slide-prev-enter-active,
  .art-slide-prev-leave-active {
    animation: none !important;
    transition: none !important;
  }
  .artwork-frame--playing,
  .artwork-frame--paused {
    transform: none;
  }
}
</style>
