<template>
  <div
    v-if="hasError || !src"
    role="img"
    :aria-label="alt"
    class="flex items-center justify-center bg-white/5"
    :class="[containerClass, containerStyle]"
  >
    <Music
      aria-hidden="true"
      :class="fallbackIcon"
      class="text-slate-500"
      :style="{ fontSize: iconSize }"
    />
  </div>
  <img
    v-else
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
</template>

<script setup lang="ts">
import { Music } from 'lucide-vue-next'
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

const emit = defineEmits<{
  error: []
  load: []
}>()

const hasError = ref(false)

function onError() {
  hasError.value = true
  emit('error')
}

function onLoad() {
  emit('load')
}
</script>
