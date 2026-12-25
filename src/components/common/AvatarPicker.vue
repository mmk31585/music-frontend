<script setup lang="ts">
import { Check } from 'lucide-vue-next'

import { PRESET_AVATARS } from '@/constants/avatars'

withDefaults(
  defineProps<{
    compact?: boolean
    modelValue?: null | string
    title?: string
  }>(),
  {
    compact: false,
    modelValue: null,
    title: 'انتخاب آواتار',
  },
)

const emit = defineEmits<{
  'update:modelValue': [url: string]
}>()

function selectAvatar(url: string) {
  emit('update:modelValue', url)
}
</script>

<template>
  <div dir="rtl" class="space-y-2.5">
    <p v-if="title" class="text-secondary text-xs font-semibold">
      {{ title }}
    </p>

    <div
      role="radiogroup"
      :aria-label="title || 'انتخاب آواتار'"
      class="grid gap-2.5"
      :class="compact ? 'grid-cols-5' : 'grid-cols-3 sm:grid-cols-5'"
    >
      <button
        v-for="avatar in PRESET_AVATARS"
        :key="avatar.id"
        type="button"
        role="radio"
        :aria-checked="modelValue === avatar.url"
        :aria-label="`${avatar.name} - ${avatar.subtitle}`"
        class="avatar-option group relative flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-2 transition-all duration-200 focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none motion-reduce:transition-none"
        :class="
          modelValue === avatar.url
            ? 'border-accent bg-accent/10 shadow-sm'
            : 'border-border-subtle bg-surface-2/60 hover:border-border-default hover:bg-surface-2'
        "
        @click="selectAvatar(avatar.url)"
      >
        <div
          class="relative overflow-hidden rounded-full transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none"
          :class="compact ? 'h-12 w-12' : 'h-14 w-14 sm:h-16 sm:w-16'"
          :style="
            modelValue === avatar.url
              ? { boxShadow: `0 0 0 2px ${avatar.accent}` }
              : undefined
          "
        >
          <img
            :src="avatar.url"
            :alt="avatar.name"
            class="h-full w-full object-cover"
            loading="lazy"
          />
          <span
            v-if="modelValue === avatar.url"
            aria-hidden="true"
            class="bg-accent text-accent-text absolute inset-e-0 bottom-0 flex h-4.5 w-4.5 items-center justify-center rounded-full shadow"
          >
            <Check class="h-3 w-3" :stroke-width="3" />
          </span>
        </div>

        <div class="min-w-0 text-center leading-tight">
          <p
            class="truncate font-bold"
            :class="[
              compact ? 'text-[11px]' : 'text-xs',
              modelValue === avatar.url ? 'text-primary' : 'text-secondary',
            ]"
          >
            {{ avatar.name }}
          </p>
          <p v-if="!compact" class="text-tertiary mt-0.5 truncate text-[10px]">
            {{ avatar.subtitle }}
          </p>
        </div>
      </button>
    </div>
  </div>
</template>
