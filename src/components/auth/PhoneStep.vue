<script setup lang="ts">
import { computed, ref } from 'vue'

import { isValidIranianMobile, normalizePhone } from '@/utils/persian'

interface PhoneStepProps {
  /** Current phone value (raw, may contain Persian digits/spaces). */
  modelValue: string
  sending: boolean
  error: string | null
  apiError: string | null
  inviteCodeRequired: boolean
  inviteCode: string
  inviteCodeError: string | null
}

interface PhoneStepEmits {
  (e: 'update:modelValue', value: string): void
  (e: 'update:inviteCode', value: string): void
  (e: 'submit'): void
  (e: 'back-to-login'): void
}

const props = defineProps<PhoneStepProps>()
const emit = defineEmits<PhoneStepEmits>()

const phoneInput = ref<HTMLInputElement | null>(null)

const rawPhone = computed({
  get: () => props.modelValue,
  set: (value: string) => {
    const normalized = normalizePhone(value)
    emit('update:modelValue', normalized)
  },
})

const isValidPhone = computed(() => isValidIranianMobile(props.modelValue))

function onInput(event: Event) {
  const target = event.target as HTMLInputElement
  const value = target.value
  const normalized = normalizePhone(value)
  // Keep cursor-friendly: show normalized digits, write back to model
  emit('update:modelValue', normalized)
  target.value = normalized
}

function onPaste(event: ClipboardEvent) {
  event.preventDefault()
  const pasted = (event.clipboardData?.getData('text') ?? '').replace(/\s/g, '')
  emit('update:modelValue', normalizePhone(pasted))
}

function onSubmit() {
  if (!isValidPhone.value || props.sending) return
  emit('submit')
}

function focusInput() {
  phoneInput.value?.focus()
}

defineExpose({ focusInput, isValidPhone })
</script>

<template>
  <div class="otp-step phone-step" dir="rtl">
    <h2 class="otp-title">{{ $t('auth.phone_title') }}</h2>
    <p class="otp-subtitle">{{ $t('auth.phone_subtitle') }}</p>

    <form class="phone-form" @submit.prevent="onSubmit">
      <div class="phone-field group">
        <label for="otp-phone" class="field-label">
          {{ $t('auth.phone') }}
        </label>
        <span class="phone-wrapper relative block">
          <span class="country-code">+98</span>
          <input
            ref="phoneInput"
            id="otp-phone"
            type="text"
            inputmode="tel"
            dir="ltr"
            v-model="rawPhone"
            :placeholder="$t('auth.phone_placeholder')"
            autocomplete="tel"
            :class="[
              'phone-input w-full pl-12',
              { 'input-error': !!props.error },
            ]"
            :aria-invalid="!!props.error"
            aria-label="{{ $t('auth.phone') }}"
            aria-describedby="otp-phone-error"
            @input="onInput"
            @paste="onPaste"
          />
        </span>
        <Transition name="fade-slide">
          <small
            v-if="props.error"
            id="otp-phone-error"
            class="mt-1 block text-xs text-red-400"
            role="alert"
          >
            {{ props.error }}
          </small>
        </Transition>
      </div>

      <!-- Invite code only when backend requires it -->
      <div
        v-if="props.inviteCodeRequired"
        class="invite-field group mt-4"
      >
        <label for="otp-invite-code" class="field-label">
          {{ $t('auth.invite_code') }}
        </label>
        <span class="invite-wrapper relative block">
          <input
            id="otp-invite-code"
            type="text"
            :value="props.inviteCode"
            :placeholder="$t('auth.invite_code_placeholder')"
            autocomplete="off"
            class="invite-input w-full pl-4"
            :aria-invalid="!!props.inviteCodeError"
            aria-label="{{ $t('auth.invite_code') }}"
            @input="emit('update:inviteCode', $event.target.value)"
          />
        </span>
        <small
          v-if="props.inviteCodeError"
          class="mt-1 block text-xs text-red-400"
          role="alert"
        >
          {{ props.inviteCodeError }}
        </small>
      </div>

      <!-- API-level error banner -->
      <div
        v-if="props.apiError"
        class="error-banner mt-4 flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/8 px-4 py-3 text-sm text-red-300"
        role="alert"
      >
        <span class="shrink-0 text-red-400" aria-hidden="true">!</span>
        <span>{{ props.apiError }}</span>
      </div>

      <Button
        type="submit"
        :label="$t('auth.send_code')"
        :loading="props.sending"
        :disabled="props.sending || !isValidPhone"
        class="send-btn mt-6 w-full"
      />
    </form>

    <div class="otp-footer mt-6 text-center text-sm text-white/40">
      {{ $t('auth.have_account') }}
      <button type="button" class="text-spotify hover:text-spotify-hover font-medium transition" @click="$emit('back-to-login')">
        {{ $t('nav.login') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.phone-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--s-3);
}

.phone-field,
.invite-field {
  width: 100%;
}

.field-label {
  display: block;
  margin-bottom: var(--s-1);
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--c-on-surface-variant);
}

.phone-wrapper {
  display: flex;
  align-items: center;
}

.country-code {
  display: inline-flex;
  align-items: center;
  padding: 0 var(--s-2);
  color: var(--c-on-surface-variant);
  font-size: 0.875rem;
  user-select: none;
}

.phone-input {
  padding-left: 0 !important;
  text-align: left;
}

.input-error {
  border-color: var(--c-error) !important;
}

.invite-wrapper {
  display: flex;
}

.invite-input {
  padding-left: 0 !important;
}

.error-banner {
  display: flex;
  align-items: flex-start;
}

.send-btn {
  border-radius: var(--r-lg) !important;
  padding: var(--s-2) 0 !important;
  font-size: 0.95rem !important;
  font-weight: 600 !important;
}

.otp-footer button {
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font-family: inherit;
}
</style>
