<template>
  <slot :proceed="handleAction" />
  <GuestUpgradePrompt v-model:visible="showPrompt" />
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { useGuestSession } from '@/composables/useGuestSession'
import { useUserAuthStore } from '@/stores'

import GuestUpgradePrompt from './GuestUpgradePrompt.vue'

const props = defineProps<{
  action: 'follow' | 'like' | 'play' | 'playlist'
}>()

const emit = defineEmits<{
  proceed: []
}>()

const { isAuthenticated } = useUserAuthStore()
const { canPlay, incrementPlay } = useGuestSession()

const showPrompt = ref(false)

function handleAction() {
  if (isAuthenticated) {
    emit('proceed')
    return
  }

  if (props.action === 'play' && canPlay()) {
    incrementPlay()
    emit('proceed')
    return
  }

  showPrompt.value = true
}
</script>
