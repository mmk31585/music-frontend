<template>
  <div
    class="artwork-fallback relative flex h-full w-full items-center justify-center overflow-hidden select-none"
    :style="{ background: styleTokens.background }"
    aria-hidden="true"
  >
    <div
      class="artwork-fallback-ring flex items-center justify-center rounded-full"
      :class="ringSizeClass"
      :style="{
        borderColor: `${styleTokens.accent}42`,
        backgroundColor: `${styleTokens.accent}1a`,
        color: styleTokens.accent,
      }"
    >
      <span
        v-if="monogram"
        class="font-extrabold leading-none"
        :class="textSizeClass"
      >
        {{ monogram }}
      </span>
      <User v-else-if="variant === 'artist'" :class="iconSizeClass" />
      <Disc3 v-else-if="variant === 'album'" :class="iconSizeClass" />
      <ListMusic v-else-if="variant === 'playlist'" :class="iconSizeClass" />
      <Music2 v-else :class="iconSizeClass" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Disc3, ListMusic, Music2, User } from 'lucide-vue-next'
import { computed } from 'vue'

import { getMonogram, getMonogramStyle } from '@/utils/coverFallback'

const props = withDefaults(
  defineProps<{
    label?: null | string
    size?: 'lg' | 'md' | 'sm' | 'xs'
    variant?: 'album' | 'artist' | 'playlist' | 'track'
  }>(),
  {
    label: '',
    size: 'md',
    variant: 'track',
  },
)

const monogram = computed(() => getMonogram(props.label))
const styleTokens = computed(() => getMonogramStyle(props.label || props.variant))

const ringSizeClass = computed(() => {
  switch (props.size) {
    case 'lg':
      return 'h-16 w-16'
    case 'sm':
      return 'h-9 w-9'
    case 'xs':
      return 'h-7 w-7'
    default:
      return 'h-12 w-12 sm:h-14 sm:w-14'
  }
})

const textSizeClass = computed(() => {
  switch (props.size) {
    case 'lg':
      return 'text-2xl'
    case 'sm':
      return 'text-sm'
    case 'xs':
      return 'text-xs'
    default:
      return 'text-lg sm:text-xl'
  }
})

const iconSizeClass = computed(() => {
  switch (props.size) {
    case 'lg':
      return 'h-7 w-7 opacity-80'
    case 'sm':
      return 'h-4 w-4 opacity-80'
    case 'xs':
      return 'h-3.5 w-3.5 opacity-80'
    default:
      return 'h-5 w-5 opacity-80 sm:h-6 sm:w-6'
  }
})
</script>

<style scoped>
.artwork-fallback-ring {
  border-width: 1px;
  border-style: solid;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
}
</style>
