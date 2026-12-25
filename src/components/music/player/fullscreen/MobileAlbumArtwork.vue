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
          class="artwork-scale-wrap relative"
          :class="isPlaying && !isLoading ? 'artwork-scale-wrap--playing' : 'artwork-scale-wrap--paused'"
        >
          <!-- Subtle ambient glow behind artwork (separate layer so pausing never snaps transform) -->
          <div
            aria-hidden="true"
            class="artwork-ambient-glow pointer-events-none absolute -inset-3 -z-10 rounded-[36px]"
            :class="isPlaying && !isLoading ? 'artwork-ambient-glow--playing' : 'artwork-ambient-glow--paused'"
            :style="ambientGlowStyle"
          />

          <div
            class="artwork-frame relative aspect-square w-[min(84vw,356px,42dvh)] overflow-hidden rounded-[28px] border border-white/12 bg-[#141720]"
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
              class="from-accent/25 via-accent/10 flex h-full w-full items-center justify-center bg-linear-to-br to-white/5"
            >
              <Music aria-hidden="true" class="h-16 w-16 text-white/35" />
            </div>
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

const transitionName = computed(() =>
  lastSwipeDirection.value === 'prev' ? 'art-slide-prev' : 'art-slide-next',
)

const ambientGlowStyle = computed(() => ({
  background: `radial-gradient(circle, color-mix(in srgb, ${props.progressColor} 38%, transparent) 0%, transparent 70%)`,
}))

const shadowStyle = computed(() => {
  if (!props.isPlaying || props.isLoading) {
    return { boxShadow: '0 16px 38px rgba(0, 0, 0, 0.48)' }
  }
  return {
    boxShadow: `0 24px 60px color-mix(in srgb, ${props.progressColor} 30%, transparent), 0 12px 28px rgba(0, 0, 0, 0.42)`,
  }
})
</script>

<style scoped>
/* Pure transition-only scale — no competing @keyframes on the same transform property */
.artwork-scale-wrap {
  transform-origin: center center;
  backface-visibility: hidden;
  transition:
    transform 420ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 320ms ease;
  will-change: transform;
}

.artwork-scale-wrap--playing {
  opacity: 1;
  transform: scale(1) translateZ(0);
}

.artwork-scale-wrap--paused {
  opacity: 0.92;
  transform: scale(0.94) translateZ(0);
}

.artwork-frame {
  transition: box-shadow 480ms cubic-bezier(0.22, 1, 0.36, 1);
}

/* Dedicated ambient glow layer uses animation-play-state so pausing never jumps */
.artwork-ambient-glow {
  filter: blur(26px);
  animation: glow-breathe 5.2s ease-in-out infinite;
  transition: opacity 420ms ease;
  will-change: opacity;
}

.artwork-ambient-glow--playing {
  opacity: 0.72;
  animation-play-state: running;
}

.artwork-ambient-glow--paused {
  opacity: 0;
  animation-play-state: paused;
}

@keyframes glow-breathe {
  0%,
  100% {
    transform: scale(0.96);
  }
  50% {
    transform: scale(1.06);
  }
}

.art-slide-next-enter-active,
.art-slide-next-leave-active,
.art-slide-prev-enter-active,
.art-slide-prev-leave-active {
  transition:
    transform 280ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 220ms ease;
}

.art-slide-next-enter-from {
  opacity: 0;
  transform: translate3d(38px, 0, 0) scale(0.95);
}
.art-slide-next-leave-to {
  opacity: 0;
  transform: translate3d(-38px, 0, 0) scale(0.95);
}

.art-slide-prev-enter-from {
  opacity: 0;
  transform: translate3d(-38px, 0, 0) scale(0.95);
}
.art-slide-prev-leave-to {
  opacity: 0;
  transform: translate3d(38px, 0, 0) scale(0.95);
}

@media (prefers-reduced-motion: reduce) {
  .artwork-scale-wrap,
  .artwork-frame,
  .artwork-ambient-glow,
  .art-slide-next-enter-active,
  .art-slide-next-leave-active,
  .art-slide-prev-enter-active,
  .art-slide-prev-leave-active {
    animation: none !important;
    transition: none !important;
  }
  .artwork-scale-wrap--playing,
  .artwork-scale-wrap--paused {
    transform: none;
  }
}
</style>
