<template>
  <section v-if="shouldRender" :id="sectionId" class="mb-10 scroll-mt-6 md:mb-12">
    <HomeSectionHeader
      :eyebrow="eyebrow"
      :title="title"
      :subtitle="subtitle"
      :see-all-label="seeAllLabel || $t('home.see_all')"
      :see-all-route="seeAllRoute"
    >
      <template v-if="$slots.leading" #leading>
        <slot name="leading" />
      </template>
      <template v-if="$slots.actions" #actions>
        <slot name="actions" />
      </template>
    </HomeSectionHeader>

    <!-- Loading skeleton matching the responsive shelf/grid layout -->
    <div
      v-if="showSkeleton"
      class="shelf-skeleton flex gap-3 overflow-hidden sm:grid sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5"
      aria-busy="true"
      aria-live="polite"
    >
      <div
        v-for="idx in skeletonCount"
        :key="idx"
        class="skeleton-card w-[42vw] max-w-[180px] min-w-[144px] shrink-0 rounded-2xl p-2.5 sm:w-auto sm:max-w-none sm:min-w-0 sm:shrink"
      >
        <div class="skeleton-block aspect-square w-full rounded-xl" />
        <div class="mt-3 space-y-2 px-0.5">
          <div class="skeleton-block h-3.5 w-3/4 rounded-md" />
          <div class="skeleton-block h-3 w-1/2 rounded-md" />
        </div>
      </div>
    </div>

    <!-- Empty state -->
    <div v-else-if="state === 'empty'" class="state-card flex flex-col items-center justify-center rounded-2xl px-6 py-10 text-center">
      <slot name="empty">
        <div class="state-icon-wrap mb-3 flex h-11 w-11 items-center justify-center rounded-2xl">
          <Music2 class="h-5 w-5" aria-hidden="true" />
        </div>
        <p class="state-text text-sm font-medium">{{ emptyMessage || $t('home.empty_section') }}</p>
      </slot>
    </div>

    <!-- Unavailable state -->
    <div v-else-if="state === 'unavailable'" class="state-card flex flex-col items-center justify-center rounded-2xl px-6 py-8 text-center">
      <div class="state-icon-wrap mb-2.5 flex h-10 w-10 items-center justify-center rounded-2xl">
        <CloudOff class="h-4.5 w-4.5" aria-hidden="true" />
      </div>
      <p class="state-text text-sm font-medium">
        {{ errorMessage || $t('home.unavailable_section') }}
      </p>
      <button
        type="button"
        class="retry-btn mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors"
        @click="onRetry"
      >
        <RotateCw class="h-3.5 w-3.5" aria-hidden="true" />
        <span>{{ $t('common.retry') }}</span>
      </button>
    </div>

    <!-- Error state -->
    <div v-else-if="state === 'error'" class="state-card state-card-error flex flex-col items-center justify-center rounded-2xl px-6 py-8 text-center">
      <div class="state-icon-wrap state-icon-error mb-2.5 flex h-10 w-10 items-center justify-center rounded-2xl">
        <AlertCircle class="h-4.5 w-4.5" aria-hidden="true" />
      </div>
      <p class="state-text-error text-sm font-medium">
        {{ errorMessage || $t('common.error') }}
      </p>
      <button
        type="button"
        class="retry-btn mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors"
        @click="onRetry"
      >
        <RotateCw class="h-3.5 w-3.5" aria-hidden="true" />
        <span>{{ $t('common.retry') }}</span>
      </button>
    </div>

    <!-- Content (success, stale, or refreshing with existing content) -->
    <div v-else class="relative">
      <slot />

      <!-- Subtle refreshing indicator -->
      <div
        v-if="state === 'refreshing' || (isRefreshing && state === 'stale')"
        class="stale-pill mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-medium"
      >
        <RotateCw class="h-3 w-3 animate-spin" aria-hidden="true" />
        <span>{{ $t('common.loading') }}</span>
      </div>

      <!-- Stale / offline cache badge -->
      <div
        v-else-if="state === 'stale'"
        class="stale-pill mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium"
      >
        <WifiOff class="h-3 w-3" aria-hidden="true" />
        <span>{{ $t('home.stale_offline') }}</span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { AlertCircle, CloudOff, Music2, RotateCw, WifiOff } from 'lucide-vue-next'
import { computed } from 'vue'

import HomeSectionHeader from '@/components/music/home/HomeSectionHeader.vue'

const props = withDefaults(
  defineProps<{
    emptyMessage?: string
    errorMessage?: null | string
    eyebrow?: string
    hasContent?: boolean
    hideWhenEmpty?: boolean
    isRefreshing?: boolean
    sectionId?: string
    seeAllLabel?: string
    seeAllRoute?: string
    skeletonCount?: number
    state: 'empty' | 'error' | 'loading' | 'refreshing' | 'stale' | 'success' | 'unavailable'
    subtitle?: string
    title: string
  }>(),
  {
    emptyMessage: undefined,
    errorMessage: null,
    eyebrow: undefined,
    hasContent: false,
    hideWhenEmpty: false,
    isRefreshing: false,
    sectionId: undefined,
    seeAllLabel: undefined,
    seeAllRoute: undefined,
    skeletonCount: 5,
    subtitle: undefined,
  },
)

const emit = defineEmits<{
  retry: []
}>()

const shouldRender = computed(() => {
  if (props.state === 'empty' && props.hideWhenEmpty) return false
  return true
})

const showSkeleton = computed(() => {
  if (props.state === 'loading') return true
  if (props.state === 'refreshing' && !props.hasContent) return true
  return false
})

function onRetry() {
  emit('retry')
}
</script>

<style scoped>
.skeleton-card {
  background: color-mix(in srgb, var(--c-surface, var(--surface-1, #0e0f14)) 75%, transparent);
  border: 1px solid var(--c-border, var(--border-subtle, rgba(255, 255, 255, 0.05)));
}

.skeleton-block {
  background: linear-gradient(
    90deg,
    var(--c-surface-container, var(--surface-2, #14151c)) 0%,
    var(--surface-3, #1e202b) 50%,
    var(--c-surface-container, var(--surface-2, #14151c)) 100%
  );
  background-size: 200% 100%;
  animation: home-shimmer 1.5s ease-in-out infinite;
}

.state-card {
  background: color-mix(in srgb, var(--c-surface, var(--surface-1, #0e0f14)) 82%, transparent);
  border: 1px dashed var(--c-border, var(--border-default, rgba(255, 255, 255, 0.09)));
}

.state-card-error {
  border-style: solid;
  border-color: color-mix(in srgb, var(--danger, #ef4444) 28%, var(--c-border, rgba(255, 255, 255, 0.08)));
}

.state-icon-wrap {
  background: color-mix(in srgb, var(--c-primary, var(--accent, #10b981)) 12%, transparent);
  color: var(--c-primary, var(--accent, #10b981));
}

.state-icon-error {
  background: color-mix(in srgb, var(--danger, #ef4444) 14%, transparent);
  color: var(--danger, #f87171);
}

.state-text {
  color: var(--c-text-muted, var(--text-secondary, rgba(255, 255, 255, 0.65)));
}

.state-text-error {
  color: var(--danger, #fca5a5);
}

.retry-btn {
  background: color-mix(in srgb, var(--c-surface-container, var(--surface-2, #14151c)) 95%, transparent);
  border: 1px solid var(--c-border, var(--border-default, rgba(255, 255, 255, 0.12)));
  color: var(--c-on-surface, var(--text-primary, rgba(255, 255, 255, 0.9)));
  cursor: pointer;
}

.retry-btn:hover {
  border-color: var(--c-primary, var(--accent, #10b981));
  color: var(--c-primary, var(--accent, #10b981));
}

.retry-btn:focus-visible {
  outline: 2px solid var(--c-primary, var(--accent, #10b981));
  outline-offset: 2px;
}

.stale-pill {
  background: color-mix(in srgb, var(--c-surface-container, var(--surface-2, #14151c)) 90%, transparent);
  border: 1px solid var(--c-border, var(--border-default, rgba(255, 255, 255, 0.08)));
  color: var(--c-text-muted, var(--text-secondary, rgba(255, 255, 255, 0.6)));
}

@keyframes home-shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .skeleton-block {
    animation: none;
  }
  .retry-btn,
  .animate-spin {
    animation: none !important;
    transition: none;
  }
}
</style>
