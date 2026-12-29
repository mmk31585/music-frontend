<template>
  <div class="flex w-full min-w-0 items-center gap-3" :dir="dir">
    <button
      type="button"
      :aria-label="hasTrack ? `باز کردن پخش‌کننده تمام‌صفحه: ${title}` : 'باز کردن پخش‌کننده تمام‌صفحه'"
      class="focus-visible:ring-accent/60 focus-visible:ring-offset-surface-1 relative shrink-0 cursor-pointer rounded-xl focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      @click="$emit('open-fullscreen')"
    >
      <div
        class="border-border-default relative h-12 w-12 overflow-hidden rounded-xl border transition-transform duration-300 lg:h-14 lg:w-14"
        :class="isPlaying ? 'scale-100' : 'scale-[0.96] opacity-85'"
        :style="artworkStyle"
      >
        <img
          v-if="coverUrl && !imgFailed"
          :src="coverUrl"
          :alt="title"
          class="h-full w-full object-cover"
          loading="lazy"
          @error="imgFailed = true"
        />
        <div
          v-else
          class="from-accent/25 via-accent/10 to-surface-2 flex h-full w-full items-center justify-center bg-linear-to-br"
        >
          <Music class="text-tertiary h-5 w-5 lg:h-6 lg:w-6" aria-hidden="true" />
        </div>

        <!-- Subtle playing equalizer overlay inside artwork corner -->
        <div
          v-if="isPlaying"
          class="pointer-events-none absolute inset-x-0 bottom-0 flex h-5 items-end justify-center gap-0.5 bg-linear-to-t from-black/75 to-transparent pb-1"
          role="status"
          aria-live="polite"
          aria-label="در حال پخش"
        >
          <span
            class="animate-equalizer equalizer-bar-1 h-2.5 w-0.5 rounded-full"
            :style="{ backgroundColor: accentColor }"
          />
          <span
            class="animate-equalizer equalizer-bar-2 h-3 w-0.5 rounded-full"
            :style="{ backgroundColor: accentColor }"
          />
          <span
            class="animate-equalizer equalizer-bar-3 h-2 w-0.5 rounded-full"
            :style="{ backgroundColor: accentColor }"
          />
        </div>
      </div>
    </button>

    <div class="min-w-0 flex-1 text-start">
      <div class="flex min-w-0 items-center gap-1.5">
        <button
          type="button"
          class="text-primary focus-visible:ring-accent/60 min-w-0 flex-1 cursor-pointer rounded text-start text-[14px] leading-snug font-semibold transition-colors hover:underline focus-visible:ring-2 focus-visible:outline-none"
          :title="title"
          @click="$emit('open-fullscreen')"
        >
          <MarqueeText :text="title" />
        </button>

        <template v-if="hasTrack">
          <button
            type="button"
            class="hover:bg-surface-active focus-visible:ring-accent/60 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none active:scale-95"
            :class="liked ? 'text-rose-500' : 'text-tertiary hover:text-primary'"
            :aria-label="liked ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'"
            :aria-pressed="liked"
            @click.stop="$emit('toggle-like')"
          >
            <Heart
              class="size-4"
              :class="liked ? 'fill-current' : ''"
              :stroke-width="liked ? 1.8 : 2"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            class="text-tertiary hover:bg-surface-active hover:text-primary focus-visible:ring-accent/60 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none active:scale-95"
            aria-label="افزودن به پلی‌لیست"
            title="افزودن به پلی‌لیست"
            @click.stop="$emit('add-to-playlist')"
          >
            <Plus class="size-4" aria-hidden="true" />
          </button>
        </template>
      </div>

      <!-- Artists row -->
      <div
        v-if="artists && artists.length > 1"
        class="text-secondary mt-0.5 flex min-w-0 items-center gap-1 overflow-hidden text-xs leading-snug"
      >
        <template v-for="(artist, i) in artists" :key="artist.id ?? artist.name ?? i">
          <button
            v-if="artist.id"
            type="button"
            class="hover:text-primary focus-visible:ring-accent/60 cursor-pointer truncate rounded transition-colors hover:underline focus-visible:ring-1 focus-visible:outline-none"
            :aria-label="`مشاهده ${artist.name}`"
            @click.stop="$emit('navigate-artist', String(artist.id))"
          >
            <bdi>{{ artist.name }}</bdi>
          </button>
          <span v-else class="truncate"><bdi>{{ artist.name }}</bdi></span>
          <span v-if="i < artists.length - 1" class="text-tertiary shrink-0" aria-hidden="true">•</span>
        </template>
      </div>

      <button
        v-else-if="artistId"
        type="button"
        class="text-secondary hover:text-primary focus-visible:ring-accent/60 mt-0.5 block w-full max-w-full cursor-pointer rounded text-start text-xs leading-snug font-medium transition-colors hover:underline focus-visible:ring-1 focus-visible:outline-none"
        :aria-label="`مشاهده ${artistName}`"
        @click.stop="$emit('navigate-artist', artistId)"
      >
        <MarqueeText :text="artistName" :speed="32" />
      </button>

      <div v-else class="text-secondary mt-0.5 text-xs leading-snug font-medium">
        <MarqueeText :text="artistName" :speed="32" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Heart, Music, Plus } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'

import MarqueeText from '@/components/common/MarqueeText.vue'
import { useRTL } from '@/composables/useRTL'

interface Artist {
  id?: number | string
  name: string
}

const props = withDefaults(
  defineProps<{
    artistId?: string
    artistName: string
    artists?: Artist[]
    coverUrl?: string
    hasTrack?: boolean
    isPlaying: boolean
    liked: boolean
    progressColor?: string
    title: string
  }>(),
  {
    hasTrack: true,
  },
)

defineEmits<{
  'add-to-playlist': []
  'navigate-artist': [artistId: string]
  'open-fullscreen': []
  'toggle-like': []
}>()

const { dir } = useRTL()
const imgFailed = ref(false)

watch(
  () => props.coverUrl,
  () => {
    imgFailed.value = false
  },
)

const accentColor = computed(() => props.progressColor || 'var(--c-primary, var(--p-500, #2dd4bf))')

const artworkStyle = computed(() => {
  if (!props.isPlaying) return {}
  return {
    boxShadow: `0 10px 24px rgba(0, 0, 0, 0.45), 0 0 24px color-mix(in srgb, ${accentColor.value} 30%, transparent)`,
  }
})
</script>

<style scoped>
.animate-equalizer {
  animation: eq-wave 600ms ease-in-out infinite alternate;
  transform-origin: bottom;
}

.equalizer-bar-1 {
  animation-delay: 0ms;
}

.equalizer-bar-2 {
  animation-delay: 150ms;
}

.equalizer-bar-3 {
  animation-delay: 300ms;
}

@keyframes eq-wave {
  0% {
    transform: scaleY(0.35);
    opacity: 0.65;
  }
  100% {
    transform: scaleY(1);
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .animate-equalizer {
    animation: none;
    transform: scaleY(0.75);
    opacity: 0.9;
  }
  .transition-transform,
  .transition-colors {
    transition: none;
  }
}
</style>
