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
      <h2 class="auth-heading text-xl font-bold tracking-tight">
        شماره موبایلت رو وارد کن
      </h2>
      <p class="auth-subtitle text-xs leading-5">
        کد تأیید ۶ رقمی پیامک میشه؛ اگر حساب نداشته باشی، همین‌جا ساخته میشه.
      </p>
    </header>

    <form class="phone-form w-full" @submit.prevent="onSubmit">
      <!-- Phone field -->
      <div class="phone-field group w-full">
        <label
          for="otp-phone"
          class="auth-label mb-1.5 block text-xs font-semibold"
        >
          {{ $t('auth.phone') }}
        </label>

        <span
          :class="[
            'phone-wrapper relative flex items-center rounded-xl border transition-all duration-(--duration-fast)',
            props.error && 'is-error',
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
            class="phone-input min-h-11 flex-1 bg-transparent px-3.5 py-2.5 text-left text-base tabular-nums outline-none"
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
            class="mt-1.5 block text-xs text-danger"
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
          class="auth-label mb-1.5 block text-xs font-semibold"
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
              'invite-input min-h-11 flex-1 rounded-xl border px-3.5 py-2.5 text-base outline-none transition-all duration-(--duration-fast)',
              displayedInviteCodeError && 'is-error',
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
          class="mt-1.5 block text-xs text-danger"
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
        <span class="shrink-0 font-bold" aria-hidden="true">!</span>
        <span>{{ props.apiError }}</span>
      </div>

      <Button
        type="submit"
        :label="$t('auth.send_code')"
        :loading="props.sending"
        :disabled="props.sending || !isValidPhone || !isInviteCodeValid"
        class="send-btn mt-6 min-h-11 w-full rounded-xl! px-0! py-2.5! text-sm! font-semibold!"
      />
    </form>
  </div>
</template>

<style scoped>
.auth-heading {
  color: var(--text-primary);
}

.auth-subtitle {
  color: var(--text-tertiary);
}

.auth-label {
  color: var(--text-secondary);
}

.phone-wrapper {
  background: var(--surface-2);
  border-color: var(--border-default);
}

.phone-wrapper:hover {
  border-color: var(--border-strong);
}

.phone-wrapper:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-subtle);
}

.phone-wrapper.is-error {
  border-color: var(--danger);
  box-shadow: 0 0 0 3px var(--danger-subtle);
}

.phone-input {
  color: var(--text-primary);
}

.phone-input::placeholder {
  color: var(--text-muted);
}

.invite-input {
  background: var(--surface-2);
  border-color: var(--border-default);
  color: var(--text-primary);
}

.invite-input::placeholder {
  color: var(--text-muted);
}

.invite-input:hover {
  border-color: var(--border-strong);
}

.invite-input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-subtle);
}

.invite-input.is-error {
  border-color: var(--danger);
  box-shadow: 0 0 0 3px var(--danger-subtle);
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition:
    opacity var(--duration-fast) ease,
    transform var(--duration-fast) ease;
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
