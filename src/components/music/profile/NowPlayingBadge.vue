<template>
  <div
    v-if="musicStatus?.playing"
    class="now-playing-badge inline-flex max-w-full items-center gap-2.5 rounded-full px-3 py-1.5"
  >
    <template v-if="musicStatus.currentTrack">
      <img
        v-if="resolvedCoverUrl && !coverFailed"
        :src="resolvedCoverUrl"
        :alt="musicStatus.currentTrack.title"
        referrerpolicy="no-referrer"
        class="h-7 w-7 shrink-0 rounded-lg object-cover"
        loading="lazy"
        @error="coverFailed = true"
      />
      <div
        v-else
        class="now-playing-cover-fallback flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
      >
        <Music aria-hidden="true" class="h-3.5 w-3.5" />
      </div>

      <div class="flex min-w-0 items-center gap-2">
        <span class="eq-bars flex h-4 shrink-0 items-end gap-0.5" aria-hidden="true">
          <span class="eq-bar eq-bar-1 w-0.5 rounded-full" />
          <span class="eq-bar eq-bar-2 w-0.5 rounded-full" />
          <span class="eq-bar eq-bar-3 w-0.5 rounded-full" />
        </span>
        <span class="now-playing-text truncate text-xs">
          <span class="now-playing-label font-semibold">در حال پخش</span>
          <span class="mx-1 opacity-40">•</span>
          <bdi>{{ musicStatus.currentTrack.title }}</bdi>
          <template v-if="musicStatus.currentTrack.artist">
            <span class="mx-1 opacity-40">•</span>
            <bdi class="opacity-75">{{ musicStatus.currentTrack.artist }}</bdi>
          </template>
        </span>
      </div>

      <button
        v-if="showListenAlong"
        type="button"
        aria-label="هم‌گوشی با این آهنگ"
        class="now-playing-cta shrink-0 rounded-full px-3 py-1 text-[11px] font-bold"
        @click="$emit('listen-along', musicStatus.currentTrack.id)"
      >
        هم‌گوشی
      </button>
    </template>

    <template v-else>
      <span class="eq-bars flex h-4 shrink-0 items-end gap-0.5" aria-hidden="true">
        <span class="eq-bar eq-bar-1 w-0.5 rounded-full" />
        <span class="eq-bar eq-bar-2 w-0.5 rounded-full" />
        <span class="eq-bar eq-bar-3 w-0.5 rounded-full" />
      </span>
      <span class="now-playing-text text-xs">در حال گوش دادن...</span>
    </template>
  </div>
</template>

<script setup lang="ts">
import { Music } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'

import { normalizeMediaUrl } from '@/utils/helpers'

const props = defineProps<{
  musicStatus?: null | {
    currentTrack?: null | {
      artist: string
      coverUrl: string
      id: string
      title: string
    }
    playing: boolean
  }
  showListenAlong?: boolean
}>()

defineEmits<{
  'listen-along': [trackId: string]
}>()

const coverFailed = ref(false)
const resolvedCoverUrl = computed(() => normalizeMediaUrl(props.musicStatus?.currentTrack?.coverUrl) ?? '')
watch(
  resolvedCoverUrl,
  () => {
    coverFailed.value = false
  },
)
</script>

<style scoped>
.now-playing-badge {
  background: color-mix(in srgb, var(--surface-2, var(--c-surface-container, #14151c)) 86%, transparent);
  backdrop-filter: blur(12px);
  border: 1px solid var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.08)));
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
}

.now-playing-cover-fallback {
  background: var(--surface-3, rgba(255, 255, 255, 0.08));
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.45)));
}

.eq-bar {
  background: var(--accent, var(--c-primary, #10b981));
}

.now-playing-text {
  color: var(--text-secondary, rgba(255, 255, 255, 0.72));
}

.now-playing-label {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.now-playing-cta {
  background: var(--accent, var(--c-primary, #10b981));
  color: var(--accent-text, #050608);
  transition:
    background-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 120ms cubic-bezier(0.22, 1, 0.36, 1);
}

.now-playing-cta:hover {
  background: var(--accent-hover, #34d399);
}

.now-playing-cta:active {
  transform: scale(0.96);
}

.now-playing-cta:focus-visible {
  outline: 2px solid var(--accent, var(--c-primary, #10b981));
  outline-offset: 2px;
}

@keyframes eq-bar {
  0%,
  100% {
    height: 4px;
  }
  50% {
    height: 15px;
  }
}

.eq-bar-1 {
  animation: eq-bar 0.8s ease-in-out infinite;
}
.eq-bar-2 {
  animation: eq-bar 0.8s ease-in-out infinite 0.15s;
}
.eq-bar-3 {
  animation: eq-bar 0.8s ease-in-out infinite 0.3s;
}

@media (prefers-reduced-motion: reduce) {
  .eq-bar-1,
  .eq-bar-2,
  .eq-bar-3 {
    animation: none;
    height: 9px;
  }
  .now-playing-cta {
    transition: none;
  }
}
</style>
