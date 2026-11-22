<template>
  <div class="auth-card surface-card w-full rounded-2xl border border-white/10 p-8 shadow-2xl">
    <div class="animate-fade-up mb-8 text-center">
      <div class="bg-spotify/10 mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-xl">
        <Headphones aria-hidden="true" class="text-spotify text-2xl" />
      </div>
      <h1 class="font-display text-2xl font-bold tracking-tight text-white">
        {{ $t('auth.login_title') }}
      </h1>
    </div>

    <form class="space-y-5" @submit.prevent="onSubmit">
      <!-- Email -->
      <div class="group">
        <label
          for="login-email"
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
            id="login-email"
            v-model="form.email"
            type="email"
            autocomplete="email"
            placeholder="you@example.com"
            class="auth-input w-full pl-10"
            :class="{ 'ring-1 ring-red-500/50': errors.email }"
            :aria-describedby="errors.email ? 'login-email-error' : undefined"
            aria-required="true"
            @blur="validateField('email')"
          />
        </span>
        <Transition name="fade-slide">
          <small
            v-if="errors.email"
            id="login-email-error"
            class="mt-1 block text-xs text-red-400"
            role="alert"
          >
            {{ errors.email }}
          </small>
        </Transition>
      </div>

      <!-- Password -->
      <div class="group">
        <label
          for="login-password"
          class="group-focus-within:text-spotify mb-1.5 block text-sm font-medium text-white/60 transition-colors duration-200"
        >
          {{ $t('auth.password') }}
        </label>
        <span class="relative block">
          <Password
            id="login-password"
            v-model="form.password"
            autocomplete="current-password"
            :placeholder="$t('auth.password_placeholder_login')"
            class="w-full"
            input-class="auth-input w-full pl-10"
            :feedback="false"
            toggle-mask
            :class="{ 'ring-1 ring-red-500/50': errors.password }"
            :aria-describedby="errors.password ? 'login-password-error' : undefined"
            aria-required="true"
            @blur="validateField('password')"
          />
        </span>
        <Transition name="fade-slide">
          <small
            v-if="errors.password"
            id="login-password-error"
            class="mt-1 block text-xs text-red-400"
            role="alert"
          >
            {{ errors.password }}
          </small>
        </Transition>
      </div>

      <!-- Forgot password -->
      <div class="-mt-3 flex justify-end">
        <RouterLink
          to="/auth/forgot-password"
          class="hover:text-spotify text-xs text-white/40 transition"
        >
          {{ $t('auth.forgot_password') }}
        </RouterLink>
      </div>

      <!-- API error -->
      <Transition name="fade-slide">
        <div
          v-if="apiError"
          class="flex items-start gap-2.5 rounded-xl border border-red-500/20 bg-red-500/8 px-4 py-3 text-sm text-red-300"
          role="alert"
        >
          <AlertCircle aria-hidden="true" class="mt-0.5 shrink-0 text-red-400" />
          <span>{{ apiError }} {{ $t('auth.please_check_credentials') }}</span>
        </div>
      </Transition>

      <!-- Submit -->
      <Button
        type="submit"
        :label="$t('nav.login')"
        icon="pi pi-arrow-right"
        icon-pos="right"
        :loading="loading"
        class="auth-btn bg-spotify hover:bg-spotify-hover w-full border-0 font-semibold text-black transition-[background-color,box-shadow,transform] duration-150 ease-out"
      />

      <!-- Divider -->
      <div class="relative my-6">
        <div class="absolute inset-0 flex items-center">
          <div class="w-full border-t border-white/6" />
        </div>
        <div class="relative flex justify-center text-xs">
          <span class="bg-black/40 px-3 text-white/30">{{ $t('common.or') }}</span>
        </div>
      </div>

      <!-- Switch to register -->
      <p class="text-center text-sm text-white/40">
        {{ $t('auth.no_account') }}
        <RouterLink
          to="/auth/register"
          class="text-spotify hover:text-spotify-hover font-medium transition-colors duration-200"
        >
          {{ $t('nav.register') }}
        </RouterLink>
      </p>
    </form>
  </div>
</template>

<script setup lang="ts">
import { AlertCircle, Headphones, Mail } from 'lucide-vue-next'

import { useLoginForm } from '@/composables/auth/useLoginForm.ts'

const { apiError, errors, form, loading, onSubmit, validateField } = useLoginForm()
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
    background-color 150ms ease,
    border-color 150ms ease !important;
}

:deep(.auth-input:focus-visible) {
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

:deep(.p-password-input) {
  /* Password component wraps inputtext, ensure the input gets the same styling */
}

:deep(.p-password .p-inputtext) {
  background: var(--surface-hover) !important;
  border: 1px solid var(--border-default) !important;
  color: var(--text-primary) !important;
  border-radius: 12px !important;
  padding-top: 10px !important;
  padding-bottom: 10px !important;
  padding-left: 40px !important;
  font-size: 0.875rem !important;
}

:deep(.p-password .p-inputtext:focus-visible) {
  background: var(--surface-active) !important;
  border-color: var(--accent) !important;
  box-shadow: 0 0 0 3px var(--accent-muted) !important;
  outline: none !important;
}

:deep(.p-password .p-input-icon) {
  color: var(--text-tertiary) !important;
}

:deep(.p-password-panel) {
  background: var(--surface-elevated) !important;
  border: 1px solid var(--border-default) !important;
  border-radius: 12px !important;
}

/* PrimeVue password toggle icon */
:deep(.p-password .p-password-toggle-icon) {
  color: var(--text-tertiary) !important;
  right: 12px !important;
}

/* PrimeVue password input wrapper */
:deep(.p-password) {
  display: flex !important;
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition:
    opacity 150ms ease,
    transform 150ms ease;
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
