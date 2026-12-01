<template>
  <div class="auth-card surface-card w-full rounded-2xl border border-white/10 p-8 shadow-2xl">
    <div class="animate-fade-up mb-8 text-center">
      <div
        class="bg-aurora-purple/10 mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-xl"
      >
        <Sparkles aria-hidden="true" class="text-aurora-purple text-2xl" />
      </div>
      <h1 class="font-display text-2xl font-bold tracking-tight text-white">
        {{ $t('auth.join_muse') }}
      </h1>
    </div>

    <form class="space-y-4" @submit.prevent="onSubmit">
      <!-- Display name -->
      <div class="group">
        <label
          for="register-display-name"
          class="group-focus-within:text-spotify mb-1.5 block text-sm font-medium text-white/60 transition-colors duration-200"
        >
          {{ $t('auth.display_name_placeholder') }}
        </label>
        <span class="relative block">
          <User
            aria-hidden="true"
            class="absolute top-1/2 left-3 -translate-y-1/2 text-sm text-white/30"
          />
          <InputText
            id="register-display-name"
            v-model.trim="form.displayName"
            autocomplete="name"
            :placeholder="$t('auth.display_name_placeholder')"
            class="auth-input w-full pl-10"
            :class="{ 'ring-1 ring-red-500/50': errors.displayName }"
            :aria-describedby="errors.displayName ? 'register-display-name-error' : undefined"
            aria-required="true"
          />
        </span>
        <Transition name="fade-slide">
          <small
            v-if="errors.displayName"
            id="register-display-name-error"
            class="mt-1 block text-xs text-red-400"
            role="alert"
          >
            {{ errors.displayName }}
          </small>
        </Transition>
      </div>

      <!-- Username -->
      <div class="group">
        <label
          for="register-username"
          class="group-focus-within:text-spotify mb-1.5 block text-sm font-medium text-white/60 transition-colors duration-200"
        >
          {{ $t('auth.username') }}
        </label>
        <span class="relative block">
          <AtSign
            aria-hidden="true"
            class="absolute top-1/2 left-3 -translate-y-1/2 text-sm text-white/30"
          />
          <InputText
            id="register-username"
            v-model.trim="form.username"
            autocomplete="username"
            :placeholder="$t('auth.username_placeholder')"
            class="auth-input w-full pl-10"
            :class="{ 'ring-1 ring-red-500/50': errors.username }"
            :aria-describedby="errors.username ? 'register-username-error' : undefined"
            aria-required="true"
          />
        </span>
        <Transition name="fade-slide">
          <small
            v-if="errors.username"
            id="register-username-error"
            class="mt-1 block text-xs text-red-400"
            role="alert"
          >
            {{ errors.username }}
          </small>
        </Transition>
      </div>

      <!-- Email -->
      <div class="group">
        <label
          for="register-email"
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
            id="register-email"
            v-model.trim="form.email"
            type="email"
            autocomplete="email"
            :placeholder="$t('auth.email_placeholder')"
            class="auth-input w-full pl-10"
            :class="{ 'ring-1 ring-red-500/50': errors.email }"
            :aria-describedby="errors.email ? 'register-email-error' : undefined"
            aria-required="true"
          />
        </span>
        <Transition name="fade-slide">
          <small
            v-if="errors.email"
            id="register-email-error"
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
          for="register-password"
          class="group-focus-within:text-spotify mb-1.5 block text-sm font-medium text-white/60 transition-colors duration-200"
        >
          {{ $t('auth.password') }}
        </label>
        <span class="relative block">
          <Password
            id="register-password"
            v-model="form.password"
            autocomplete="new-password"
            :placeholder="$t('auth.password_placeholder_register')"
            class="w-full"
            input-class="auth-input w-full pl-10"
            :feedback="true"
            toggle-mask
            :class="{ 'ring-1 ring-red-500/50': errors.password }"
            :aria-describedby="errors.password ? 'register-password-error' : undefined"
            aria-required="true"
          />
        </span>
        <Transition name="fade-slide">
          <small
            v-if="errors.password"
            id="register-password-error"
            class="mt-1 block text-xs text-red-400"
            role="alert"
          >
            {{ errors.password }}
          </small>
        </Transition>
      </div>

      <!-- Invite code -->
      <div class="group">
        <label
          for="register-invite-code"
          class="group-focus-within:text-spotify mb-1.5 block text-sm font-medium text-white/60 transition-colors duration-200"
        >
          {{ $t('auth.invite_code') }}
        </label>
        <span class="relative block">
          <Ticket
            aria-hidden="true"
            class="absolute top-1/2 left-3 -translate-y-1/2 text-sm text-white/30"
          />
          <InputText
            id="register-invite-code"
            v-model.trim="form.inviteCode"
            autocomplete="off"
            :placeholder="$t('auth.invite_code_placeholder')"
            class="auth-input w-full pl-10"
            :class="{ 'ring-1 ring-red-500/50': errors.inviteCode }"
            :aria-describedby="errors.inviteCode ? 'register-invite-code-error' : undefined"
            aria-required="true"
          />
        </span>
        <Transition name="fade-slide">
          <small
            v-if="errors.inviteCode"
            id="register-invite-code-error"
            class="mt-1 block text-xs text-red-400"
            role="alert"
          >
            {{ errors.inviteCode }}
          </small>
        </Transition>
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
        :label="$t('auth.create_account')"
        icon="pi pi-arrow-right"
        icon-pos="right"
        :loading="loading"
        :disabled="loading"
        class="auth-btn bg-spotify hover:bg-spotify-hover transition: background-color 150ms ease, box-shadow 150ms ease mt-6 w-full border-0 font-semibold text-black"
      />

      <!-- Switch to login -->
      <p class="text-center text-sm text-white/40">
        {{ $t('auth.has_account') }}
        <RouterLink
          to="/auth/login"
          class="text-spotify hover:text-spotify-hover font-medium transition-colors duration-200"
        >
          {{ $t('nav.login') }}
        </RouterLink>
      </p>
    </form>
  </div>
</template>

<script setup lang="ts">
import { AlertCircle, AtSign, Mail, Sparkles, Ticket, User } from 'lucide-vue-next'

import { useRegisterForm } from '@/composables/auth/useRegisterForm'

const { apiError, errors, form, loading, onSubmit } = useRegisterForm()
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

:deep(.p-password .p-inputtext) {
  background: var(--surface-hover) !important;
  border: 1px solid var(--border-default) !important;
  color: var(--text-primary) !important;
  border-radius: 12px !important;
  padding-top: 10px !important;
  padding-bottom: 10px !important;
  font-size: 0.875rem !important;
}

:deep(.p-password .p-inputtext:focus) {
  background: var(--surface-active) !important;
  border-color: var(--accent) !important;
  box-shadow: 0 0 0 3px var(--accent-muted) !important;
}

:deep(.p-password .p-input-icon) {
  color: var(--text-tertiary) !important;
}

:deep(.p-password-panel) {
  background: var(--surface-elevated) !important;
  border: 1px solid var(--border-default) !important;
  border-radius: 12px !important;
}

:deep(.p-password .p-password-toggle-icon) {
  color: var(--text-tertiary) !important;
  right: 12px !important;
}

:deep(.p-password) {
  display: flex !important;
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
