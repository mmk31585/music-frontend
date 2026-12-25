<template>
  <div class="mb-3 flex items-end justify-between gap-2 sm:gap-4 md:mb-4">
    <div class="min-w-0 flex-1">
      <div v-if="eyebrow" class="mb-1 flex items-center gap-2">
        <slot name="leading" />
        <p class="section-eyebrow text-[11px] font-semibold tracking-wide">
          {{ eyebrow }}
        </p>
      </div>
      <div class="flex items-center gap-2.5">
        <slot v-if="!eyebrow" name="leading" />
        <h2 class="section-title truncate text-lg font-extrabold tracking-tight md:text-2xl">
          {{ title }}
        </h2>
      </div>
      <p v-if="subtitle" class="section-subtitle mt-0.5 truncate text-xs md:text-sm">
        {{ subtitle }}
      </p>
    </div>

    <div class="flex shrink-0 items-center gap-2">
      <slot name="actions" />
      <RouterLink
        v-if="seeAllRoute"
        :to="seeAllRoute"
        class="section-link inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 sm:min-h-0"
      >
        <span>{{ seeAllLabel || $t('home.see_all') }}</span>
        <ChevronLeft aria-hidden="true" class="h-3.5 w-3.5 shrink-0" />
      </RouterLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ChevronLeft } from 'lucide-vue-next'

defineProps<{
  eyebrow?: string
  seeAllLabel?: string
  seeAllRoute?: string
  subtitle?: string
  title: string
}>()
</script>

<style scoped>
.section-eyebrow {
  color: var(--c-primary, var(--accent, #10b981));
}

.section-title {
  color: var(--c-on-surface, var(--text-primary, rgba(255, 255, 255, 0.94)));
  letter-spacing: -0.02em;
}

.section-subtitle {
  color: var(--c-text-muted, var(--text-secondary, rgba(255, 255, 255, 0.6)));
}

.section-link {
  color: var(--c-text-muted, var(--text-secondary, rgba(255, 255, 255, 0.6)));
  background: transparent;
}

.section-link:hover {
  color: var(--c-on-surface, var(--text-primary, rgba(255, 255, 255, 0.94)));
  background: color-mix(in srgb, var(--c-surface, var(--surface-2, #14151c)) 80%, transparent);
}

.section-link:focus-visible {
  outline-color: var(--c-primary, var(--accent, #10b981));
}

@media (prefers-reduced-motion: reduce) {
  .section-link {
    transition: none;
  }
}
</style>
