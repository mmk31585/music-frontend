<template>
  <section
    v-if="items.length"
    ref="heroRef"
    class="relative mb-12 overflow-hidden rounded-2xl"
    :style="{ height: `${heroHeight}px` }"
    aria-roledescription="carousel"
    :aria-label="'اسلایدر ویژه'"
    tabindex="0"
    @mouseenter="pauseAutoRotate"
    @mouseleave="resumeAutoRotate"
    @focusin="pauseAutoRotate"
    @focusout="resumeAutoRotate"
    @keydown.space="pauseAutoRotate"
  >
    <!-- Video background (loop) -->
    <video
      v-if="videoSrc"
      :key="activeIndex"
      :src="videoSrc"
      class="absolute inset-0 h-full w-full object-cover"
      autoplay
      muted
      loop
      playsinline
    />
    <!-- Fallback blurred image background when no video -->
    <div v-else class="absolute inset-0 overflow-hidden">
      <CoverImage
        v-for="(item, i) in items"
        :key="i"
        :src="item.image"
        :alt="item.title"
        container-class="absolute inset-0 h-full w-full"
        img-class="object-cover transition-opacity duration-700"
        :style="{
          opacity: i === activeIndex ? 1 : 0,
          filter: 'blur(40px) saturate(1.3)',
          transform: 'scale(1.1)',
        }"
        aria-hidden="true"
      />
    </div>
    <div class="absolute inset-0 bg-linear-to-l from-transparent via-black/40 to-black/80" />

    <!-- Content card overlay -->
    <div class="relative z-10 flex h-full items-center px-6 md:px-10">
      <div class="flex w-full items-center justify-between">
        <div
          class="bg-surface-1 max-w-lg rounded-2xl border border-white/10 px-8 py-8 shadow-2xl"
          :style="{
            opacity: slideVisible ? 1 : 0,
            transform: slideVisible ? 'translateY(0)' : 'translateY(12px)',
            transition: 'opacity 400ms ease, transform 400ms ease',
          }"
        >
          <span
            class="mb-3 inline-block rounded-full px-3 py-1 text-[11px] font-bold"
            :class="badgeClass"
          >
            {{ currentItem.badge }}
          </span>
          <h2
            class="font-hero text-4xl leading-tight font-black text-white md:text-5xl lg:text-6xl"
            style="letter-spacing: -0.03em"
          >
            {{ currentItem.title }}
          </h2>
          <p class="mt-3 text-lg text-white/60 md:text-xl">
            {{ currentItem.subtitle }}
          </p>
          <div class="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              class="bg-accent transition: background-color 150ms ease, 150ms ease hover:bg-accent-hover focus-visible:ring-spotify inline-flex h-12 transform cursor-pointer items-center gap-2 rounded-full px-8 text-base font-bold text-black hover:scale-105 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden active:scale-95"
              :aria-label="'پخش ' + currentItem.title"
              @click="$emit('play', currentItem)"
            >
              <Play aria-hidden="true" class="text-sm" />
              پخش
            </button>
            <button
              type="button"
              class="transition: background-color 150ms ease, 150ms ease focus-visible:ring-spotify inline-flex h-12 transform cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/4 px-6 text-base font-medium text-white hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden active:scale-95"
              @click="$emit('add-to-library', currentItem)"
            >
              <Plus aria-hidden="true" class="text-sm" />
              افزودن به کتابخانه
            </button>
          </div>
        </div>

        <!-- Floating art (desktop only) -->
        <div class="hidden shrink-0 md:block relative">
          <CoverImage
            v-if="currentItem.image"
            :src="currentItem.image"
            :alt="currentItem.title"
            fetchpriority="high"
            container-class="h-44 w-44 rounded-2xl shadow-2xl md:h-52 md:w-52"
            img-class="object-cover"
            :style="{
              transform: 'rotate(-3deg)',
              boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
            }"
          />
          <button
            type="button"
            class="bg-spotify absolute -right-2 -bottom-2 flex h-8 w-8 items-center justify-center rounded-full text-black shadow-lg"
            :aria-label="'پخش ' + currentItem.title"
            @click="$emit('play', currentItem)"
          >
            <Play aria-hidden="true" class="text-xs" />
          </button>
        </div>
      </div>
    </div>

    <!-- Arrow buttons -->
    <button
      type="button"
      class="bg-surface-2 absolute top-1/2 right-4 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 text-white transition hover:bg-white/10 md:flex"
      :class="showArrows ? 'opacity-100' : 'opacity-0'"
      aria-label="اسلاید قبلی"
      @click="prev"
    >
      <ChevronRight aria-hidden="true" class="text-sm" />
    </button>
    <button
      type="button"
      class="bg-surface-2 absolute top-1/2 left-4 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 text-white transition hover:bg-white/10 md:flex"
      :class="showArrows ? 'opacity-100' : 'opacity-0'"
      aria-label="اسلاید بعدی"
      @click="next"
    >
      <ChevronLeft aria-hidden="true" class="text-sm" />
    </button>

    <!-- Indicators -->
    <div class="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
      <button
        v-for="(item, i) in items"
        :key="i"
        type="button"
        class="cursor-pointer rounded-full transition-transform"
        :class="i === activeIndex ? 'w-6 bg-white' : 'w-2 bg-white/30'"
        :style="{ height: '8px', transition: 'width 300ms cubic-bezier(0.19, 1, 0.22, 1)' }"
        :aria-label="'برو به اسلاید ' + (i + 1)"
        @click="goTo(i)"
      />
    </div>

    <!-- Pause auto-rotate button -->
    <button
      type="button"
      class="bg-surface-2 absolute top-4 left-4 z-20 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/10 text-white/60 transition hover:bg-white/10"
      :aria-label="autoRotating ? 'توقف چرخش خودکار' : 'شروع چرخش خودکار'"
      @click="toggleAutoRotate"
    >
      <component :is="autoRotating ? Pause : Play" class="text-xs" />
    </button>
  </section>
</template>

<script setup lang="ts">
import { ChevronLeft, ChevronRight, Pause, Play, Plus } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref } from 'vue'

import CoverImage from '@/components/common/CoverImage.vue'

export interface HeroItem {
  badge: string
  badgeVariant?: 'green' | 'purple'
  id: string
  image: string
  subtitle: string
  title: string
  type: 'album' | 'artist' | 'playlist'
  videoSrc?: string
}

const props = withDefaults(
  defineProps<{
    interval?: number
    items: HeroItem[]
  }>(),
  {
    interval: 8000,
  },
)

defineEmits<{
  'add-to-library': [item: HeroItem]
  play: [item: HeroItem]
}>()

const activeIndex = ref(0)
const autoRotating = ref(true)
const showArrows = ref(false)
const slideVisible = ref(true)
const heroRef = ref<HTMLElement | null>(null)
let timer: null | ReturnType<typeof setInterval> = null
let reducedMotion = false

const currentItem = computed((): HeroItem => props.items[activeIndex.value] ?? props.items[0]!)

const videoSrc = computed(() => currentItem.value.videoSrc || '')

const heroHeight = computed(() => {
  if (typeof window !== 'undefined' && window.innerWidth < 768) return 360
  return 520
})

const badgeClass = computed(() => {
  const v = currentItem.value.badgeVariant || 'green'
  return v === 'purple' ? 'bg-aurora-purple/20 text-aurora-purple' : 'bg-spotify/20 text-spotify'
})

function crossfade(toIndex: number) {
  if (toIndex === activeIndex.value) return
  slideVisible.value = false
  setTimeout(() => {
    activeIndex.value = toIndex
    slideVisible.value = true
  }, 50)
}

function goTo(index: number) {
  crossfade(index)
  if (autoRotating.value && !reducedMotion) {
    startTimer()
  }
}

function next() {
  const next = (activeIndex.value + 1) % props.items.length
  crossfade(next)
}

function pauseAutoRotate() {
  if (!reducedMotion) {
    showArrows.value = true
    stopTimer()
  }
}

function prev() {
  const prev = (activeIndex.value - 1 + props.items.length) % props.items.length
  crossfade(prev)
}

function resumeAutoRotate() {
  if (autoRotating.value && !reducedMotion) {
    showArrows.value = false
    startTimer()
  }
}

function startTimer() {
  stopTimer()
  if (reducedMotion) return
  timer = setInterval(() => {
    next()
  }, props.interval)
}

function stopTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function toggleAutoRotate() {
  autoRotating.value = !autoRotating.value
  if (autoRotating.value) {
    startTimer()
  } else {
    stopTimer()
  }
}

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (autoRotating.value && !reducedMotion) {
    startTimer()
  }
})

onUnmounted(() => {
  stopTimer()
})
</script>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .slide-fade-enter-active,
  .slide-fade-leave-active {
    transition: none;
  }
  .slide-fade-enter-from,
  .slide-fade-leave-to {
    opacity: 1;
    transform: none;
  }
}

.slide-fade-enter-active,
.slide-fade-leave-active {
  transition:
    opacity 250ms cubic-bezier(0.4, 0, 0.2, 1),
    transform 250ms cubic-bezier(0.4, 0, 0.2, 1);
}
.slide-fade-enter-from {
  opacity: 0;
}
.slide-fade-enter-from .w-80 {
  transform: translateX(100%);
}
.slide-fade-leave-to {
  opacity: 0;
}
.slide-fade-leave-to .w-80 {
  transform: translateX(100%);
}
</style>
