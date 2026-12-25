<script setup lang="ts">
import { computed } from 'vue'

import AvatarPicker from '@/components/common/AvatarPicker.vue'

const props = defineProps<{
  avatarUrl?: string
  error?: null | string
  loading?: boolean
  modelValue: string
}>()

const emit = defineEmits<{
  submit: []
  'update:avatarUrl': [value: string]
  'update:modelValue': [value: string]
}>()

const usernameValid = computed(() => /^[a-zA-Z0-9_]{3,30}$/.test(props.modelValue.trim()))

const canSubmit = computed(() => usernameValid.value && !props.loading)
</script>

<template>
  <form class="profile-step space-y-6" @submit.prevent="emit('submit')">
    <header class="space-y-2 text-center">
      <span class="auth-new-badge inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold">
        کاربر جدید
      </span>
      <h2 class="auth-heading text-xl font-bold tracking-tight">
        انتخاب نام کاربری
      </h2>
      <p class="auth-muted text-xs leading-5">
        هویت تو در MUSE — بعد از این می‌ریم سراغ شناخت سلیقه موسیقیت.
      </p>
    </header>

    <AvatarPicker
      :model-value="avatarUrl"
      compact
      title="آواتار خودت را انتخاب کن"
      @update:model-value="emit('update:avatarUrl', $event)"
    />

    <div class="space-y-2">
      <label for="username" class="sr-only">نام کاربری</label>
      <div class="relative flex items-center" dir="ltr">
        <span
          aria-hidden="true"
          class="auth-muted pointer-events-none absolute left-4 text-sm font-medium select-none"
        >
          @
        </span>
        <input
          id="username"
          :value="modelValue"
          type="text"
          dir="ltr"
          maxlength="30"
          autocomplete="username"
          placeholder="your_username"
          autofocus
          class="auth-input min-h-12 w-full rounded-xl py-3 pr-4 pl-9 text-left text-sm tracking-wide transition-all duration-200 outline-none"
          :aria-invalid="!!error"
          :aria-describedby="error ? 'username-error' : 'username-hint'"
          @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <p id="username-hint" class="auth-muted text-center text-xs">
        ۳ تا ۳۰ کاراکتر — حروف انگلیسی، اعداد و _
      </p>
    </div>

    <Transition name="fade-slide">
      <p
        v-if="error"
        id="username-error"
        role="alert"
        class="text-center text-xs text-danger"
      >
        {{ error }}
      </p>
    </Transition>

    <button
      type="submit"
      :disabled="!canSubmit"
      class="auth-primary-button min-h-12 w-full cursor-pointer rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
    >
      {{ loading ? 'در حال ثبت...' : 'ادامه و شناخت سلیقه' }}
    </button>
  </form>
</template>

<style scoped>
.auth-new-badge {
  background: var(--accent-subtle);
  color: var(--accent);
  border: 1px solid color-mix(in srgb, var(--accent) 26%, transparent);
}

.auth-heading {
  color: var(--text-primary);
}

.auth-input {
  background: var(--surface-2);
  color: var(--text-primary);
  border: 1px solid var(--border-default);
}

.auth-input::placeholder {
  color: var(--text-muted);
}

.auth-input:hover {
  border-color: var(--border-strong);
}

.auth-input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-subtle);
}

.auth-muted {
  color: var(--text-tertiary);
}

.auth-primary-button {
  background: var(--accent);
  color: var(--accent-text);
}

.auth-primary-button:not(:disabled):hover {
  background: var(--accent-hover);
  transform: translateY(-1px);
}

.auth-primary-button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (prefers-reduced-motion: reduce) {
  .auth-input,
  .auth-primary-button,
  .fade-slide-enter-active,
  .fade-slide-leave-active {
    transition: none;
  }
  .auth-primary-button:not(:disabled):hover,
  .auth-primary-button:active {
    transform: none;
  }
}
</style>
