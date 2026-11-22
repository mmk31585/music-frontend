<script setup lang="ts">
import { useToast } from 'primevue/usetoast'
import { onMounted } from 'vue'

import AuthHeroPanel from '@/components/auth/AuthHeroPanel.vue'
import LoginForm from '@/components/auth/LoginForm.vue'

const toast = useToast()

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
    <div class="hidden flex-1 lg:block">
      <AuthHeroPanel />
    </div>
    <div class="flex flex-1 items-center justify-center px-5 py-8">
      <div class="w-full max-w-105">
        <LoginForm />
      </div>
    </div>
  </div>
</template>
