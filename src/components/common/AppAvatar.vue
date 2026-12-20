<template>
  <div
    v-if="showImage"
    class="relative flex items-center justify-center overflow-hidden rounded-full"
    :class="[sizeClass, 'w-' + size + ' h-' + size]"
    :aria-label="fullName"
    role="img"
  >
    <img
      v-if="src && !hasError"
      :src="src"
      :alt="fullName"
      class="h-full w-full object-cover"
      @error="onError"
    />
    <div
      v-else
      class="absolute inset-0 flex items-center justify-center text-xs font-medium"
      :class="[sizeClass, 'text-white']"
    >
      {{ initials }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

type AvatarProps = {
  fullName?: string
  size?: 'lg' | 'md' | 'sm'
  src?: string
}

const props = withDefaults(defineProps<AvatarProps>(), {
  size: 'md',
})

// Size class mapping
const sizeClass = computed(() => {
  const sizes: Record<string, string> = {
    lg: 'text-base',
    md: 'text-sm',
    sm: 'text-xs',
  }
  return sizes[props.size] || sizes.md
})

// Determine if we should show the image
const showImage = computed(() => !!props.src)

// Track error state for the image
const hasError = ref(false)

// Initials derived from fullName
const initials = computed(() => {
  if (!props.fullName) return ''
  const name = props.fullName
  const words = name.split(/\s+/).filter(Boolean)
  return words.length >= 2
    ? (words[0]![0]! + words[words.length - 1]![0]!).toUpperCase()
    : name.slice(0, 2).toUpperCase()
})

// Error handler for image
const onError = (_e: Event) => {
  hasError.value = true
}
</script>

<style scoped>
/* Avatar base styles are applied via Tailwind classes */
</style>
