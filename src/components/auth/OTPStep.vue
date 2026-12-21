<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

import { toEnglishDigits } from '@/utils/persian'

// WebOTP API — not yet typed in lib.dom as of TS 5.4
interface OTPCredential extends Credential {
  readonly code: string
}

interface OTPCredentialRequestOptions extends CredentialRequestOptions {
  otp: { transport: string[] }
}

interface OTPStepEmits {
  (e: 'update:modelValue', value: string): void
  (e: 'update:username', value: string): void
  (e: 'submit'): void
  (e: 'resend'): void
  (e: 'change-number'): void
}

interface OTPStepProps {
  error: null | string
  modelValue: string
  phone?: string
  remainingAttempts: null | number
  resendCountdown: number
  resendDisabled: boolean
  sending: boolean
  username?: string
  usernameError?: null | string
  usernameRequired?: boolean
}

const OTP_LENGTH = 6

const props = defineProps<OTPStepProps>()
const emit = defineEmits<OTPStepEmits>()

const boxes = ref<Array<string>>(Array(OTP_LENGTH).fill(''))
const boxRefs = ref<Array<HTMLInputElement | null>>([])
const codeInput = ref<HTMLInputElement | null>(null)

const code = computed({
  get: () => props.modelValue,
  set: (value: string) => {
    const digits = toEnglishDigits(value).replace(/\D/g, '').slice(0, OTP_LENGTH)
    emit('update:modelValue', digits)
  },
})

const username = computed({
  get: () => props.username ?? '',
  set: (value: string) => emit('update:username', value),
})

const canAutoSubmit = computed(() => !props.usernameRequired || !!props.username?.trim())

/** Fill boxes from box 0 — used by paste, WebOTP, and mobile multi-char input. */
function distributeCode(value: string) {
  const digits = toEnglishDigits(value).replace(/\D/g, '').slice(0, OTP_LENGTH)
  if (!digits) return
  boxes.value = digits.split('').concat(Array(OTP_LENGTH - digits.length).fill(''))
  const joined = emitCode()
  nextTick(() => focusBox(Math.min(digits.length, OTP_LENGTH - 1)))
  submitIfReady(joined)
}

function emitCode() {
  const joined = boxes.value.join('')
  emit('update:modelValue', joined)
  return joined
}

function focusBox(index: number) {
  const target = Math.max(0, Math.min(OTP_LENGTH - 1, index))
  const el = boxRefs.value[target]
  el?.focus()
  el?.select()
}

function focusInput() {
  const emptyIndex = boxes.value.findIndex((v) => !v)
  focusBox(emptyIndex === -1 ? OTP_LENGTH - 1 : emptyIndex)
}

function onBoxFocus(event: FocusEvent) {
  ;(event.target as HTMLInputElement).select()
}

function onBoxInput(event: Event, index: number) {
  const target = event.target as HTMLInputElement
  const raw = toEnglishDigits(target.value).replace(/\D/g, '')

  // Multi-char input (mobile autofill / IME) — distribute from box 0
  if (raw.length > 1) {
    distributeCode(raw)
    return
  }

  if (!raw) {
    boxes.value[index] = ''
    emitCode()
    return
  }

  boxes.value[index] = raw
  const joined = emitCode()

  if (index < OTP_LENGTH - 1) focusBox(index + 1)
  submitIfReady(joined)
}

function onBoxKeydown(event: KeyboardEvent, index: number) {
  const key = event.key
  const current = boxes.value[index]

  if (key === 'Backspace') {
    event.preventDefault()
    if (current) {
      // Clear current box
      boxes.value[index] = ''
      emitCode()
    } else if (index > 0) {
      // Move back AND clear the previous box (quick correction)
      boxes.value[index - 1] = ''
      emitCode()
      focusBox(index - 1)
    }
    return
  }

  if (key === 'Delete') {
    event.preventDefault()
    boxes.value[index] = ''
    emitCode()
    return
  }

  if (key === 'ArrowLeft') {
    event.preventDefault()
    focusBox(index - 1)
    return
  }

  if (key === 'ArrowRight') {
    event.preventDefault()
    focusBox(index + 1)
    return
  }

  if (key === 'Home') {
    event.preventDefault()
    focusBox(0)
    return
  }

  if (key === 'End') {
    event.preventDefault()
    focusBox(OTP_LENGTH - 1)
    return
  }

  // Block non-numeric printable keys (allow Tab, Enter, Escape, modifiers)
  if (
    key.length === 1 &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !/^[0-9]$/.test(key)
  ) {
    event.preventDefault()
  }
}

/** Paste handler for any visible box — always distributes from box 0. */
function onBoxPaste(event: ClipboardEvent) {
  event.preventDefault()
  distributeCode(event.clipboardData?.getData('text') ?? '')
}

function onChangeNumber() {
  emit('change-number')
}

/** Paste handler for the hidden autofill input. */
function onPaste(event: ClipboardEvent) {
  event.preventDefault()
  distributeCode(event.clipboardData?.getData('text') ?? '')
}

function onResend() {
  if (props.resendDisabled || props.sending) return
  emit('resend')
}

function setBoxRef(el: unknown, index: number) {
  boxRefs.value[index] = (el as HTMLInputElement | null) ?? null
}

function submitIfReady(digits: string) {
  if (digits.length === OTP_LENGTH && canAutoSubmit.value) emit('submit')
}

function syncFromModel(value: string) {
  const digits = toEnglishDigits(value).replace(/\D/g, '').slice(0, OTP_LENGTH)
  boxes.value = digits.split('').concat(Array(OTP_LENGTH - digits.length).fill(''))
}

let otpAbortController: AbortController | null = null

// WebOTP API: listen for OTP SMS on supported browsers
onMounted(() => {
  focusInput()
  if (typeof window === 'undefined' || !('OTPCredential' in window)) return
  otpAbortController = new AbortController()
  navigator.credentials
    .get({
      otp: { transport: ['sms'] },
      signal: otpAbortController.signal,
    } as OTPCredentialRequestOptions)
    .then((cred) => {
      const otpCred = cred as null | OTPCredential
      if (otpCred?.code) distributeCode(otpCred.code)
    })
    .catch(() => {
      // WebOTP not supported or user declined — silent fallback
    })
})

onUnmounted(() => {
  otpAbortController?.abort()
  otpAbortController = null
})

watch(() => props.modelValue, syncFromModel, { immediate: true })

defineExpose({ focusInput })
</script>

<template>
  <div class="otp-step otp-step-view flex flex-col items-center gap-3" dir="rtl">

    <header class="space-y-1.5 text-center">
      <h2 class="text-primary text-xl font-bold tracking-tight">
        کد تأیید ۶ رقمی
      </h2>

      <!-- Phone number -->
      <p
        v-if="props.phone"
        class="otp-phone text-center text-sm font-medium text-secondary tabular-nums"
        dir="ltr"
      >
        {{ props.phone }}
      </p>
      <p class="text-tertiary text-xs leading-5">
        کد پیامک‌شده را وارد کنید تا وارد حسابتان شوید.
      </p>
    </header>

    <!-- Username (required when creating a new account) -->
    <div v-if="props.usernameRequired" class="username-field mt-4 w-full">
      <label for="otp-username" class="field-label mb-1 block text-sm font-medium text-tertiary">
        {{ $t('auth.username') }}
      </label>
      <input
        id="otp-username"
        v-model="username"
        type="text"
        autocomplete="username"
        :placeholder="$t('auth.username_placeholder')"
        :class="[
          'username-input w-full rounded-md border bg-surface-2 px-3 py-2 text-base text-primary',
          'transition-all duration-(--duration-fast)',
          'focus:border-accent focus:outline-none focus:ring-(length:--ring-width) focus:ring-accent-muted',
          props.usernameError
            ? 'border-danger! ring-(length:--ring-width) ring-danger-muted'
            : 'border-surface-border',
        ]"
        :aria-invalid="!!props.usernameError"
        :aria-describedby="props.usernameError ? 'otp-username-error' : undefined"
      />
      <Transition name="fade-slide">
        <small
          v-if="props.usernameError"
          id="otp-username-error"
          class="mt-1 block text-xs text-danger"
          role="alert"
        >
          {{ props.usernameError }}
        </small>
      </Transition>
    </div>

    <!-- Remaining attempts -->
    <div
      v-if="props.remainingAttempts != null"
      class="attempts mt-2 text-center text-sm text-tertiary"
    >
      {{ $t('auth.attempts_remaining', { count: props.remainingAttempts }) }}
    </div>

    <!-- OTP input: 6 boxes + hidden field for autofill/WebOTP -->
    <div class="otp-field mt-6 flex w-full flex-col items-center gap-2">
      <input
        ref="codeInput"
        v-model="code"
        type="text"
        inputmode="numeric"
        dir="ltr"
        autocomplete="one-time-code"
        maxlength="6"
        tabindex="-1"
        class="otp-hidden-input pointer-events-none absolute m-0 h-0 w-0 border-0 p-0 opacity-0"
        :aria-label="$t('auth.otp_code')"
        :aria-invalid="!!props.error"
        aria-describedby="otp-error"
        @paste="onPaste"
      />

      <div
        class="otp-boxes flex w-full justify-center gap-1.5 sm:gap-2"
        role="region"
        dir="ltr"
        :aria-label="$t('auth.otp_code')"
      >
        <input
          v-for="(n, i) in OTP_LENGTH"
          :key="i"
          :ref="(el) => setBoxRef(el, i)"
          :data-otp-box="i + 1"
          type="text"
          inputmode="numeric"
          dir="ltr"
          maxlength="1"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="off"
          spellcheck="false"
          :value="boxes[i]"
          :class="[
            'otp-box flex h-12 w-10 min-w-0 flex-1 max-w-14 items-center justify-center rounded-md border bg-surface-2 text-center text-xl font-bold uppercase tabular-nums text-primary transition-all duration-(--duration-fast) sm:h-14 sm:w-14 sm:text-2xl',
            'focus:outline-none focus:ring-(length:--ring-width) focus:ring-accent-muted',
            boxes[i] && 'filled bg-surface-3!',
            props.error
              ? 'border-danger! text-danger! error'
              : boxes[i]
                ? 'border-accent!'
                : 'border-surface-border focus:border-accent',
          ]"
          :aria-label="$t('auth.otp_digit', { n: i + 1 })"
          :aria-invalid="!!props.error"
          @input="onBoxInput($event, i)"
          @keydown="onBoxKeydown($event, i)"
          @focus="onBoxFocus"
          @paste="onBoxPaste"
        />
      </div>

      <Transition name="fade-slide">
        <small v-if="props.error" id="otp-error" class="mt-2 block text-xs text-danger" role="alert">
          {{ props.error }}
        </small>
      </Transition>
    </div>

    <!-- Manual verify (new accounts requiring username or fallback if auto-submit fails) -->
    <Button
      v-if="props.usernameRequired"
      type="button"
      :label="$t('auth.continue_button')"
      :loading="props.sending"
      :disabled="props.sending || code.length !== OTP_LENGTH"
      class="verify-btn mt-5 w-full rounded-lg! px-0! py-2! text-base! font-semibold!"
      @click="emit('submit')"
    />
    <Button
      v-else
      type="button"
      label="تأیید و ادامه"
      :loading="props.sending"
      :disabled="props.sending || code.length !== OTP_LENGTH"
      class="verify-btn mt-5 w-full rounded-lg! px-0! py-2! text-base! font-semibold!"
      @click="emit('submit')"
    />

    <!-- Resend -->
    <div class="resend mt-5 flex w-full flex-row items-center justify-between gap-2">
      <button
        type="button"
        :disabled="props.resendDisabled || props.sending"
        class="resend-btn inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border-none bg-transparent px-1 font-[inherit] text-sm font-medium text-accent transition-colors duration-(--duration-fast) enabled:hover:text-(--accent-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:text-muted"
        @click="onResend"
      >
        <span v-if="props.resendCountdown > 0">
          {{ $t('auth.resend_in', { seconds: props.resendCountdown }) }}
        </span>
        <span v-else>{{ $t('auth.resend_code') }}</span>
      </button>
      <button
        type="button"
        class="change-number min-h-9 cursor-pointer rounded-lg border-none bg-transparent px-1 font-[inherit] text-xs text-tertiary underline underline-offset-4 transition-colors duration-(--duration-fast) hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        @click="onChangeNumber"
      >
        {{ $t('auth.change_number') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: opacity var(--duration-fast) ease, transform var(--duration-fast) ease;
}

.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20%, 60% { transform: translateX(-4px); }
  40%, 80% { transform: translateX(4px); }
}

.otp-box.error {
  animation: shake 250ms ease;
}

@media (prefers-reduced-motion: reduce) {
  .fade-slide-enter-active,
  .fade-slide-leave-active {
    transition: none;
  }
  .otp-box.error {
    animation: none;
  }
}
</style>