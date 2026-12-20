<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  error?: null | string
  loading?: boolean
  modelValue: string
}>()

const emit = defineEmits<{
  submit: []
  'update:modelValue': [value: string]
}>()

const usernameValid = computed(() =>
  /^[a-zA-Z0-9_]{3,30}$/.test(props.modelValue.trim())
)

const canSubmit = computed(() =>
  usernameValid.value && !props.loading
)
</script>

<template>
  <form class="profile-step space-y-6" @submit.prevent="emit('submit')">
    <header class="space-y-1.5 text-center">
      <h2 class="text-xl font-bold tracking-tight">
        انتخاب نام کاربری
      </h2>
      <p class="text-xs auth-muted">
        هویت تو در MUSE
      </p>
    </header>

    <div class="space-y-2">
      <div class="relative flex items-center" dir="ltr">
        <span
          aria-hidden="true"
          class="pointer-events-none absolute left-4 text-sm font-medium auth-muted select-none"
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
          class="auth-input w-full rounded-xl py-3.5 pr-4 pl-9 text-left text-sm tracking-wide outline-none transition-all duration-200"
          @input="emit(
            'update:modelValue',
            ($event.target as HTMLInputElement).value
          )"
        />
      </div>

      <p class="text-center text-xs auth-muted">
        ۳ تا ۳۰ کاراکتر — حروف انگلیسی، اعداد و _
      </p>
    </div>

    <Transition name="fade-slide">
      <p
        v-if="error"
        role="alert"
        class="text-center text-xs text-red-400"
      >
        {{ error }}
      </p>
    </Transition>

    <button
      type="submit"
      :disabled="!canSubmit"
      class="auth-primary-button w-full rounded-xl px-4 py-3.5 text-sm font-semibold transition-all duration-200 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
    >
      {{ loading ? 'در حال ثبت...' : 'شروع' }}
    </button>
  </form>
</template>

<style scoped>
.auth-input {
  background: var(--c-surface-container, var(--p-surface-800));
  color: var(--c-on-surface, var(--p-surface-0));
  border: 1px solid var(--c-border, var(--p-surface-700));
}

.auth-input:focus {
  border-color: var(--c-primary, var(--p-primary-500));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--c-primary, #8b5cf6) 22%, transparent);
}

.auth-muted {
  color: var(--c-text-muted, var(--p-surface-400));
}

.auth-primary-button {
  background: var(--c-primary, var(--p-primary-500));
  color: var(--c-on-primary, white);
}

.auth-primary-button:not(:disabled):hover {
  filter: brightness(1.08);
  transform: translateY(-1px);
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: opacity 180ms ease, transform 180ms ease;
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
  .auth-primary-button:not(:disabled):hover {
    transform: none;
  }
}
</style>
