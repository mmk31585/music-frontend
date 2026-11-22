<template>
  <div
    :class="['relative overflow-hidden', containerClass]"
    :style="containerStyle"
    :aria-label="alt"
    role="img"
  >
    <img
      v-if="src && !hasError"
      ref="imgRef"
      :src="src"
      :alt="alt"
      :loading="lazy ? 'lazy' : undefined"
      class="h-full w-full object-cover"
      :class="imgClass"
      :width="width"
      :height="height"
      @error="onError"
      @load="onLoad"
    />
    <div
      v-else
      class="bg-surface-2 text-muted flex h-full w-full items-center justify-center rounded-lg"
    >
      <i aria-hidden="true" :class="fallbackIcon" class="text-lg" :style="{ fontSize: iconSize }" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface Props {
  alt?: string
  containerClass?: string
  containerStyle?: string
  fallbackIcon?: string
  height?: number
  iconSize?: string
  imgClass?: string
  lazy?: boolean
  src?: null | string
  width?: number
}

withDefaults(defineProps<Props>(), {
  alt: '',
  containerClass: '',
  containerStyle: '',
  fallbackIcon: 'pi pi-music',
  height: 400,
  iconSize: '1.5rem',
  imgClass: '',
  lazy: true,
  src: '',
  width: 400,
})

const emit = defineEmits(['load', 'error'])

const hasError = ref(false)

function onError(event: Event) {
  hasError.value = true
  emit('error', event)
}

function onLoad(event: Event) {
  emit('load', event)
}

// onLoad is already defined above with proper event parameter
</script>
