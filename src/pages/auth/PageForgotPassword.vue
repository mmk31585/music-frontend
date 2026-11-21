<template>
  <div class="bg-surface-base wave-bg flex min-h-screen items-center justify-center px-5 py-8">
    <div class="wave-bg pointer-events-none absolute inset-0 overflow-hidden">
      <svg class="h-full w-full" preserveAspectRatio="none" viewBox="0 0 1000 1000">
        <path d="M0 100 C 200 150 400 50 600 100 L 600 0 L 0 0 Z" fill="var(--accent)" />
        <path
          d="M0 80 C 300 40 500 100 700 80 L 700 0 L 0 0 Z"
          fill="var(--accent)"
          style="opacity: 0.2"
        />
      </svg>
    </div>
    <div
      class="auth-card w-full max-w-105 rounded-2xl border border-white/6 bg-black/40 p-8 shadow-2xl"
    >
      <div class="animate-fade-up mb-8 text-center">
        <div
          class="bg-spotify/10 mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-xl"
        >
          <div class="bg-spotify/10 h-full w-full rounded-xl"></div>
        </div>
        <h1 class="font-display text-2xl font-bold tracking-tight text-white">
          {{ $t('auth.forgot_password_title') }}
        </h1>
        <p class="mt-1.5 text-sm text-white/40">{{ $t('auth.forgot_password_subtitle') }}</p>
      </div>

      <Transition name="fade-slide">
        <div
          v-if="sent"
          class="border-spotify/20 bg-spotify/8 text-spotify-300 mb-6 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm"
          role="alert"
        >
          <CheckCircle aria-hidden="true" class="text-spotify mt-0.5 shrink-0" />
          <span>{{ $t('auth.reset_email_sent') }}</span>
        </div>
      </Transition>

      <form v-if="!sent" class="space-y-5" @submit.prevent="onSubmit">
        <!-- Email -->
        <div class="group">
          <label
            for="reset-email"
            class="group-focus-within:text-spotify mb-1.5 block text-sm font-medium text-white/60 transition-colors duration-200"
          >
            {{ $t('auth.email') }}
          </label>
          <span class="relative block">
            <Mail
              aria-hidden="true"
              class="absolute top-1/2 left-3 -translate-y-1/2 text-sm text-white/30"
            />
            <InputText
              id="reset-email"
              v-model="email"
              type="email"
              autocomplete="email"
              placeholder="you@example.com"
              class="auth-input w-full pl-10"
              :class="{ 'ring-1 ring-red-500/50': error }"
              aria-required="true"
            />
          </span>
          <Transition name="fade-slide">
            <small v-if="error" class="mt-1 block text-xs text-red-400" role="alert">
              {{ error }}
            </small>
          </Transition>
        </div>

        <Button
          type="submit"
          :label="$t('auth.send_reset_link')"
          icon="pi pi-send"
          icon-pos="right"
          :loading="loading"
          class="auth-btn bg-spotify hover:bg-spotify-hover w-full border-0 font-semibold text-black transition-transform duration-200"
        />
      </form>

      <div class="mt-6 text-center text-sm text-white/40">
        <RouterLink
          to="/auth/login"
          class="text-spotify hover:text-spotify-hover font-medium transition-colors duration-200"
        >
          <ArrowLeft aria-hidden="true" class="mr-1" />
          {{ $t('auth.back_to_login') }}
        </RouterLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeft, CheckCircle, Mail } from 'lucide-vue-next'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { axiosClient } from '@/plugins'

const email = ref('')
const error = ref('')
const loading = ref(false)
const sent = ref(false)
const { t } = useI18n()

async function onSubmit() {
  error.value = ''

  if (!email.value.trim()) {
    error.value = t('auth.email_required')
    return
  }

  loading.value = true
  try {
    await axiosClient.post('/auth/forgot-password', { email: email.value.trim() })
    sent.value = true
  } catch {
    // Always show success to prevent email enumeration
    sent.value = true
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-card {
  animation: card-enter 0.5s var(--ease-out-expo, cubic-bezier(0.19, 1, 0.22, 1)) both;
}

@keyframes card-enter {
  from {
    opacity: 0;
    transform: translateY(16px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

:deep(.auth-input) {
  background: var(--surface-hover) !important;
  border: 1px solid var(--border-default) !important;
  color: var(--text-primary) !important;
  border-radius: 12px !important;
  padding-top: 10px !important;
  padding-bottom: 10px !important;
  font-size: 0.875rem !important;
  transition:
    background-color 0.2s ease,
    color 0.2s ease;
}

:deep(.auth-input:focus) {
  background: var(--surface-active) !important;
  border-color: var(--accent) !important;
  box-shadow: 0 0 0 3px var(--accent-muted) !important;
  outline: none !important;
}

:deep(.auth-input::placeholder) {
  color: var(--text-muted) !important;
}

:deep(.auth-btn) {
  border-radius: 12px !important;
  padding: 10px 0 !important;
  font-size: 0.9rem !important;
  box-shadow: 0 4px 16px var(--accent-glow) !important;
}

:deep(.auth-btn:hover) {
  box-shadow: 0 6px 24px var(--accent-glow) !important;
  transform: translateY(-1px);
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition:
    background-color 0.2s ease,
    color 0.2s ease;
}

.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
.animate-fade-up {
  animation: fade-up 0.8s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes fade-up {
  from {
    opacity: 0;
    transform: translateY(18px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .animate-fade-up {
    animation: none !important;
    opacity: 1;
    transform: none;
  }
}
</style>
