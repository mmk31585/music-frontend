<template>
  <span class="relative inline-flex items-center justify-center">
    <Transition name="shuffle-morph" mode="out-in">
      <component
        :is="iconComponent"
        :key="mode"
        :class="iconClass"
        aria-hidden="true"
      />
    </Transition>
  </span>
</template>

<script setup lang="ts">
import { Globe, Shuffle, Sparkles } from 'lucide-vue-next'
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    iconClass?: string
    mode: 'catalog' | 'off' | 'queue' | 'similar'
  }>(),
  {
    iconClass: 'h-4 w-4',
  },
)

const iconComponent = computed(() => {
  switch (props.mode) {
    case 'catalog':
      return Globe
    case 'similar':
      return Sparkles
    default:
      return Shuffle
  }
})
</script>

<style scoped>
.shuffle-morph-enter-active,
.shuffle-morph-leave-active {
  transition:
    transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1),
    opacity 140ms ease;
}

.shuffle-morph-enter-from {
  opacity: 0;
  transform: scale(0.55) rotate(-24deg);
}

.shuffle-morph-leave-to {
  opacity: 0;
  transform: scale(0.55) rotate(24deg);
}

@media (prefers-reduced-motion: reduce) {
  .shuffle-morph-enter-active,
  .shuffle-morph-leave-active {
    transition: none;
  }
}
</style>
