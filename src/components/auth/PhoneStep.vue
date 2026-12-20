<script setup lang="ts">
import { computed, ref } from 'vue'

import { isValidIranianMobile, normalizePhone } from '@/utils/persian'

interface PhoneStepEmits {
  (e: 'update:modelValue', value: string): void
  (e: 'update:inviteCode', value: string): void
  (e: 'submit'): void
  (e: 'back-to-login'): void
}

interface PhoneStepProps {
  apiError: null | string
  error: null | string
  inviteCode: string
  inviteCodeError: null | string
  inviteCodeRequired: boolean
  mode?: 'login' | 'register'
  modelValue: string
  sending: boolean
}

const props = defineProps<PhoneStepProps>()
const emit = defineEmits<PhoneStepEmits>()

const phoneInput = ref<HTMLInputElement | null>(null)
const localInviteCodeError = ref<null | string>(null)

const rawPhone = computed({
  get: () => props.modelValue,
  set: (value: string) => {
    emit('update:modelValue', normalizePhone(value))
  },
})

const isValidPhone = computed(() => isValidIranianMobile(props.modelValue))
const isInviteCodeValid = computed(
  () => !props.inviteCodeRequired || props.inviteCode.trim().length > 0,
)
const displayedInviteCodeError = computed(
  () => props.inviteCodeError || localInviteCodeError.value,
)

function focusInput() {
  phoneInput.value?.focus()
}

function onInput(event: Event) {
  const target = event.target as HTMLInputElement
  const normalized = normalizePhone(target.value)
  emit('update:modelValue', normalized)
  target.value = normalized
}

function onInviteCodeInput(event: Event) {
  if (localInviteCodeError.value) localInviteCodeError.value = null
  emit('update:inviteCode', (event.target as HTMLInputElement).value)
}

function onPaste(event: ClipboardEvent) {
  event.preventDefault()
  const pasted = (event.clipboardData?.getData('text') ?? '').replace(/\s/g, '')
  emit('update:modelValue', normalizePhone(pasted))
}

function onSubmit() {
  if (!isValidPhone.value || props.sending) return
  if (props.inviteCodeRequired && !props.inviteCode.trim()) {
    localInviteCodeError.value = 'کد دعوت الزامی است.'
    return
  }
  localInviteCodeError.value = null
  emit('submit')
}

defineExpose({ focusInput, isValidPhone })
</script>

<template>
  <div class="phone-step flex flex-col items-center gap-3" dir="rtl">
    <header class="mb-2 space-y-1.5 text-center">
      <h2 class="text-xl font-bold tracking-tight">
        شماره موبایلت رو وارد کن
      </h2>
      <p class="auth-muted text-xs">
        کد تأیید ۶ رقمی به این شماره ارسال میشه
      </p>
    </header>

    <form class="phone-form w-full" @submit.prevent="onSubmit">
      <!-- Phone field -->
      <div class="phone-field group w-full">
        <label
          for="otp-phone"
          class="field-label mb-1 block text-sm font-medium text-tertiary"
        >
          {{ $t('auth.phone') }}
        </label>

        <span
          :class="[
            'phone-wrapper relative flex items-center rounded-md border border-border-default transition-all duration-(--duration-fast) focus-within:border-accent focus-within:ring-(length:--ring-width) focus-within:ring-accent-muted',
            props.error && 'is-error border-danger! ring-(length:--ring-width) ring-danger-muted',
          ]"
        >
          <input
            ref="phoneInput"
            id="otp-phone"
            v-model="rawPhone"
            type="text"
            inputmode="tel"
            dir="ltr"
            :placeholder="$t('auth.phone_placeholder')"
            autocomplete="tel"
            class="phone-input flex-1 bg-transparent px-3 py-2 text-left text-base outline-none"
            :aria-invalid="!!props.error"
            :aria-label="$t('auth.phone')"
            :aria-describedby="props.error ? 'otp-phone-error' : undefined"
            @input="onInput"
            @paste="onPaste"
          />
        </span>

        <Transition name="fade-slide">
          <small
            v-if="props.error"
            id="otp-phone-error"
            class="mt-1 block text-xs text-danger"
            role="alert"
          >
            {{ props.error }}
          </small>
        </Transition>
      </div>

      <!-- Invite code -->
      <div v-if="props.inviteCodeRequired" class="invite-field group mt-4 w-full">
        <label
          for="otp-invite-code"
          class="field-label mb-1 block text-sm font-medium text-tertiary"
        >
          {{ $t('auth.invite_code') }}
        </label>

        <span class="invite-wrapper relative flex">
          <input
            id="otp-invite-code"
            type="text"
            :value="props.inviteCode"
            :placeholder="$t('auth.invite_code_placeholder')"
            autocomplete="off"
            :class="[
              'invite-input flex-1 rounded-md border bg-surface-2 px-3 py-2 text-base text-primary',
              'transition-all duration-(--duration-fast)',
              'focus:border-accent! focus:bg-surface-hover focus:ring-(length:--ring-width) focus:ring-accent-muted focus:outline-none',
              displayedInviteCodeError
                ? 'border-danger! ring-(length:--ring-width) ring-danger-muted'
                : 'border-surface-border hover:border-surface-border-hover',
            ]"
            :aria-invalid="!!displayedInviteCodeError"
            :aria-describedby="displayedInviteCodeError ? 'otp-invite-code-error' : undefined"
            :aria-label="$t('auth.invite_code')"
            @input="onInviteCodeInput"
          />
        </span>

        <small
          v-if="displayedInviteCodeError"
          id="otp-invite-code-error"
          class="mt-1 block text-xs text-danger"
          role="alert"
        >
          {{ displayedInviteCodeError }}
        </small>
      </div>

      <!-- API error banner -->
      <div
        v-if="props.apiError"
        class="error-banner mt-4 flex items-start gap-2 rounded-xl border border-danger bg-danger-subtle px-4 py-3 text-sm text-danger"
        role="alert"
      >
        <span class="shrink-0" aria-hidden="true">!</span>
        <span>{{ props.apiError }}</span>
      </div>

      <Button
        type="submit"
        :label="$t('auth.send_code')"
        :loading="props.sending"
        :disabled="props.sending || !isValidPhone || !isInviteCodeValid"
        class="send-btn mt-6 w-full rounded-lg! px-0! py-2! text-base! font-semibold!"
      />
    </form>
  </div>
</template>

<style scoped>
.auth-muted {
  color: var(--c-text-muted, var(--p-surface-400));
}

.phone-wrapper {
  background: var(--c-surface-container, var(--p-surface-800));
  border-color: var(--border-default, var(--c-border, var(--p-surface-700)));
}

.phone-wrapper:focus-within {
  border-color: var(--border-accent, var(--c-primary, var(--p-primary-500)));
}

.phone-wrapper.is-error {
  border-color: var(--border-danger, var(--danger, #ef4444));
}

.phone-input {
  color: var(--c-on-surface, var(--p-surface-0));
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: opacity var(--duration-fast) ease, transform var(--duration-fast) ease;
}

.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (prefers-reduced-motion: reduce) {
  .phone-wrapper,
  .invite-input,
  .fade-slide-enter-active,
  .fade-slide-leave-active {
    transition: none;
  }
}
</style>