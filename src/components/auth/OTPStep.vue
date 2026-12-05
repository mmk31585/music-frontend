<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import { toEnglishDigits } from '@/utils/persian'

interface OTPStepProps {
  modelValue: string
  sending: boolean
  resendCountdown: number
  resendDisabled: boolean
  error: string | null
  remainingAttempts: number | null
}

interface OTPStepEmits {
  (e: 'update:modelValue', value: string): void
  (e: 'submit'): void
  (e: 'resend'): void
  (e: 'change-number'): void
}

const props = defineProps<OTPStepProps>()
const emit = defineEmits<OTPStepEmits>()

const boxes = ref<Array<string>>(['', '', '', '', '', ''])

const codeInput = ref<HTMLInputElement | null>(null)

const code = computed({
  get: () => props.modelValue,
  set: (value: string) => {
    const digits = toEnglishDigits(value).replace(/\D/g, '').slice(0, 6)
    emit('update:modelValue', digits)
  },
})

function distributeCode(value: string) {
  const digits = toEnglishDigits(value).replace(/\D/g, '').slice(0, 6)
  boxes.value = digits.split('').concat(Array(6 - digits.length).fill(''))
  emit('update:modelValue', digits)
  if (digits.length === 6) emit('submit')
}

function onBoxInput(event: Event, index: number) {
  const target = event.target as HTMLInputElement
  let value = toEnglishDigits(target.value).replace(/\D/g, '')
  if (value.length > 1) value = value.slice(-1)
  target.value = value
  boxes.value[index] = value
  const joined = boxes.value.join('')
  emit('update:modelValue', joined)
  if (value && index < 5) {
    const next = document.querySelector<HTMLInputElement>(`[data-otp-box="${index + 2}"]`)
    next?.focus()
  }
  if (joined.length === 6) emit('submit')
}

function onBoxKeydown(event: KeyboardEvent, index: number) {
  if (event.key === 'Backspace' && !boxes.value[index] && index > 0) {
    event.preventDefault()
    const prev = document.querySelector<HTMLInputElement>(`[data-otp-box="${index}"]`)
    prev?.focus()
  }
}

function onPaste(event: ClipboardEvent) {
  event.preventDefault()
  const pasted = (event.clipboardData?.getData('text') ?? '').replace(/\s/g, '')
  distributeCode(pasted)
  codeInput.value?.focus()
}

function onResend() {
  if (props.resendDisabled || props.sending) return
  emit('resend')
}

function onChangeNumber() {
  emit('change-number')
}

function focusInput() {
  codeInput.value?.focus()
}

// WebOTP API: listen for OTP SMS on supported browsers
onMounted(() => {
  if (typeof window === 'undefined' || !('OTPCredential' in window)) return
  const ac = new AbortController()
  // @ts-expect-error OTPCredential is a WebOTP API type
  navigator.credentials
    .get({ otp: { transport: ['sms'] }, signal: ac.signal })
    .then((cred: any) => {
      if (cred?.code) {
        distributeCode(cred.code)
      }
    })
    .catch(() => {
      // WebOTP not supported or user declined — silent fallback
    })
})

// Keep boxes in sync with model prop (e.g. after resend clears code)
watch(
  () => props.modelValue,
  (value) => {
    const digits = toEnglishDigits(value).replace(/\D/g, '').slice(0, 6)
    boxes.value = digits.split('').concat(Array(6 - digits.length).fill(''))
  },
)

defineExpose({ focusInput })
</script>

<template>
  <div class="otp-step otp-step-view" dir="rtl">
    <h2 class="otp-title">{{ $t('auth.otp_title') }}</h2>
    <p class="otp-subtitle">{{ $t('auth.otp_subtitle') }}</p>

    <!-- Remaining attempts -->
    <div v-if="props.remainingAttempts != null" class="attempts mt-2 text-sm text-white/50">
      {{ $t('auth.attempts_remaining', { count: props.remainingAttempts }) }}
    </div>

    <!-- OTP input: 6 boxes + hidden field for autofill/WebOTP -->
    <div class="otp-field mt-6">
      <input
        ref="codeInput"
        type="text"
        inputmode="numeric"
        dir="ltr"
        autocomplete="one-time-code"
        v-model="code"
        maxlength="6"
        class="otp-hidden-input"
        aria-label="{{ $t('auth.otp_code') }}"
        :aria-invalid="!!props.error"
        aria-describedby="otp-error"
        @paste="onPaste"
      />

      <div class="otp-boxes" role="region" aria-label="{{ $t('auth.otp_code') }}">
        <input
          v-for="(n, i) in 6"
          :key="i"
          :data-otp-box="i + 1"
          type="text"
          inputmode="numeric"
          dir="ltr"
          maxlength="1"
          :value="boxes[i]"
          class="otp-box"
          :class="{ filled: !!boxes[i], error: !!props.error }"
          :aria-label="$t('auth.otp_digit', { n: i + 1 })"
          :aria-valuenow="boxes[i]"
          :aria-invalid="!!props.error"
          @input="onBoxInput($event, i)"
          @keydown="onBoxKeydown($event, i)"
        />
      </div>

      <Transition name="fade-slide">
        <small v-if="props.error" id="otp-error" class="mt-2 block text-xs text-red-400" role="alert">
          {{ props.error }}
        </small>
      </Transition>
    </div>

    <!-- Resend -->
    <div class="resend mt-5 flex items-center justify-between">
      <button
        type="button"
        :disabled="props.resendDisabled || props.sending"
        class="resend-btn"
        @click="onResend"
      >
        <span v-if="props.resendCountdown > 0">
          {{ $t('auth.resend_in', { seconds: props.resendCountdown }) }}
        </span>
        <span v-else>{{ $t('auth.resend_code') }}</span>
      </button>
      <button
        type="button"
        class="change-number text-xs text-white/40 hover:text-white transition underline"
        @click="onChangeNumber"
      >
        {{ $t('auth.change_number') }}
      </button>
    </div>

    <!-- Auto-submit hint -->
    <p class="otp-hint mt-3 text-xs text-white/30 text-center">
      {{ $t('auth.otp_auto_submit') }}
    </p>
  </div>
</template>

<style scoped>
.otp-step-view {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--s-3);
}

.attempts {
  text-align: center;
}

.otp-field {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--s-2);
  width: 100%;
}

.otp-hidden-input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
  width: 0;
  height: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.otp-boxes {
  display: flex;
  gap: var(--s-1);
  justify-content: center;
}

.otp-box {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 3.5rem;
  height: 3.5rem;
  border-radius: var(--r-md);
  border: 1px solid var(--c-outline-variant);
  background: var(--c-surface-low);
  color: var(--c-on-surface);
  font-size: 1.5rem;
  font-weight: 700;
  text-align: center;
  font-variant-numeric: tabular-nums;
  text-transform: uppercase;
}

.otp-box.filled {
  border-color: var(--c-primary);
  background: var(--c-surface-container);
}

.otp-box.error {
  border-color: var(--c-error);
  color: var(--c-error);
  animation: shake 250ms ease;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20%, 60% { transform: translateX(-4px); }
  40%, 80% { transform: translateX(4px); }
}

.resend {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  gap: var(--s-2);
}

.resend-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--s-1);
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--c-primary);
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font-family: inherit;
}

.resend-btn:disabled {
  color: var(--c-on-surface-variant);
  cursor: not-allowed;
}

.change-number {
  cursor: pointer;
}

.otp-hint {
  text-align: center;
  max-width: 24rem;
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: opacity 150ms ease, transform 150ms ease;
}

.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
