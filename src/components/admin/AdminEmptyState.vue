<template>
  <div class="flex flex-col items-center justify-center px-6 py-16 text-center" dir="rtl">
    <div
      class="glass-panel border-border-subtle mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border"
    >
      <i aria-hidden="true" :class="[icon, 'text-tertiary text-2xl']" />
    </div>

    <h3 class="text-primary text-base font-semibold">{{ title }}</h3>
    <p v-if="description" class="text-secondary mt-1.5 max-w-sm text-sm leading-relaxed">
      {{ description }}
    </p>

    <div v-if="$slots.action" class="mt-5">
      <slot name="action" />
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    description?: string
    icon?: string
    title: string
  }>(),
  {
    description: '',
    icon: 'pi pi-inbox',
  },
)
</script>
