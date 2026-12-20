<template>
  <header class="mb-8" dir="rtl">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div class="min-w-0">
        <p
          v-if="eyebrow"
          class="text-accent mb-1.5 text-xs font-bold"
        >
          {{ eyebrow }}
        </p>

        <h1 class="text-primary text-2xl font-bold md:text-3xl">
          {{ title }}
        </h1>

        <p v-if="description" class="text-secondary mt-2 max-w-2xl text-sm leading-relaxed">
          {{ description }}
        </p>
      </div>

      <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-2.5">
        <slot name="actions" />
      </div>
    </div>

    <div
      class="mt-6 h-px"
      style="background: linear-gradient(to left, var(--border-strong), var(--border-subtle), transparent)"
    />
  </header>
</template>

<script setup lang="ts">
defineProps<{
  description?: string
  eyebrow?: string
  title: string
}>()
</script>
