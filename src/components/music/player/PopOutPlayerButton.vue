<template>
  <button
    type="button"
    class="bg-surface-2 text-primary border-border-default hover:bg-surface-active flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
    :disabled="disabled"
    @click="onClick"
  >
    <ExternalLink aria-hidden="true" class="text-xs" />
    <span>{{ label }}</span>
  </button>
</template>

<script setup lang="ts">
import { ExternalLink } from 'lucide-vue-next'
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    active?: boolean
    disabled?: boolean
    supported?: boolean
  }>(),
  { active: false, disabled: false, supported: true },
)

const emit = defineEmits<{ click: [] }>()

const label = computed(() =>
  props.active ? 'Return Player' : props.supported ? 'Pop Out Player' : 'Pop Out Unavailable',
)

function onClick() {
  if (!props.disabled) emit('click')
}
</script>
