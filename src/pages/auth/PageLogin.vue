<script setup lang="ts">
import { useToast } from 'primevue/usetoast'
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AuthHeroPanel from '@/components/auth/AuthHeroPanel.vue'
import LoginForm from '@/components/auth/LoginForm.vue'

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
    <div class="hidden flex-1 lg:block">
      <AuthHeroPanel />
    </div>
    <div class="flex flex-1 items-center justify-center px-5 py-8">
      <div class="w-full max-w-105">
        <!-- Suspended / disabled account screen -->
        <div v-if="status === 'blocked' || status === 'suspended' || status === 'disabled'" class="text-center p-8">
          <div class="flex w-12 h-12 items-center justify-center rounded-full bg-red-500/10 mx-auto mb-4">
            <span class="text-red-400" aria-hidden="true">!</span>
          </div>
          <h2 class="text-lg font-bold text-white">{{ $t('suspended.title') }}</h2>
          <p class="mt-2 text-sm text-slate-400">{{ $t('suspended.subtitle') }}</p>

          <div class="mt-8 p-6 rounded-2xl border border-red-500/20 bg-red-500/3">
            <h3 class="text-sm font-semibold text-red-400 uppercase tracking-wider">{{ $t('suspended.support_title') }}</h3>
            <p class="mt-1 text-sm text-slate-400">{{ $t('suspended.support_text') }}</p>
            <p class="mt-2 text-sm text-slate-300">{{ $t('suspended.support_email') }}</p>
          </div>

          <button
            type="button"
            class="mt-6 w-full rounded-full border border-white/10 bg-white/4 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-white/8"
            @click="router.push({ name: 'auth.login', query: {} })"
          >
            {{ $t('suspended.login_anyway') }}
          </button>
        </div>

        <!-- Normal login form -->
        <LoginForm v-else />
      </div>
    </div>
  </div>
</template>
