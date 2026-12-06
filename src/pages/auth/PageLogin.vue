<script setup lang="ts">
import { useToast } from 'primevue/usetoast'
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AuthView from '@/views/auth/AuthView.vue'

const router = useRouter()
const route = useRoute()
const toast = useToast()

const status = computed(() => (route.query.status as string) || '')

onMounted(() => {
  const reason = sessionStorage.getItem('auth_redirect_reason')
  if (reason) {
    sessionStorage.removeItem('auth_redirect_reason')
    toast.add({
      life: 5000,
      severity: 'info',
      summary: reason,
    })
  }
})
</script>

<template>
  <div class="bg-surface-base flex min-h-screen">
    <AuthView />
  </div>
</template>