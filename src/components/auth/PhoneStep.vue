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

const rawPhone = computed({
  get: () => props.modelValue,
  set: (value: string) => {
    emit('update:modelValue', normalizePhone(value))
  },
})

const isValidPhone = computed(() => isValidIranianMobile(props.modelValue))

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
  emit('update:inviteCode', (event.target as HTMLInputElement).value)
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

defineExpose({ focusInput, isValidPhone })
</script>

<template>
  <div class="phone-step flex flex-col items-center gap-3" dir="rtl">
    <p class="otp-subtitle text-center text-sm text-tertiary">
      {{ $t('auth.phone_subtitle') }}
    </p>

    <form class="phone-form w-full" @submit.prevent="onSubmit">
      <!-- Phone field -->
      <div class="phone-field group w-full">
        <label
          for="otp-phone"
          class="field-label mb-1 block text-sm font-medium text-tertiary"
        >
          {{ $t('auth.phone') }}
        </label>

        <span class="phone-wrapper relative flex items-center">
          <input
            ref="phoneInput"
            id="otp-phone"
            v-model="rawPhone"
            type="text"
            inputmode="tel"
            dir="ltr"
            :placeholder="$t('auth.phone_placeholder')"
            autocomplete="tel"
            :class="[
              'phone-input flex-1 rounded-md border-2 outline-0! border-accent  px-3 py-2 pl-0! text-left text-base',
              'transition-all duration-(--duration-fast)',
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
              'invite-input flex-1 rounded-md border bg-surface-2 px-3 py-2 pl-0! text-base text-primary',
              'transition-all duration-(--duration-fast)',
              'focus:border-accent! focus:bg-surface-hover focus:ring-(length:--ring-width) focus:ring-accent-muted focus:outline-none',
              props.inviteCodeError
                ? 'border-danger! ring-(length:--ring-width) ring-danger-muted'
                : 'border-surface-border hover:border-surface-border-hover',
            ]"
            :aria-invalid="!!props.inviteCodeError"
            aria-label="{{ $t('auth.invite_code') }}"
            @input="onInviteCodeInput"
          />
        </span>

        <small
          v-if="props.inviteCodeError"
          class="mt-1 block text-xs text-danger"
          role="alert"
        >
          {{ props.inviteCodeError }}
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
        :disabled="props.sending || !isValidPhone"
        class="send-btn mt-6 w-full rounded-lg! px-0! py-2! text-base! font-semibold!"
      />

      <div class="otp-footer mt-6 text-center text-sm text-muted">
        <template v-if="props.mode === 'login'">
          {{ $t('auth.no_account') }}
          <button
            type="button"
            class="cursor-pointer border-none bg-transparent p-0 font-[inherit] font-medium text-accent transition-colors duration-(--duration-fast) hover:text-(--accent-hover)"
            @click="$emit('back-to-login')"
          >
            {{ $t('nav.register') }}
          </button>
        </template>
        <template v-else>
          {{ $t('auth.have_account') }}
          <button
            type="button"
            class="cursor-pointer border-none bg-transparent p-0 font-[inherit] font-medium text-accent transition-colors duration-(--duration-fast) hover:text-(--accent-hover)"
            @click="$emit('back-to-login')"
          >
            {{ $t('nav.login') }}
          </button>
        </template>
      </div>
    </form>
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
</style>