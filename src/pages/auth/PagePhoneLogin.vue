<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import OTPStep from '@/components/auth/OTPStep.vue'
import PhoneStep from '@/components/auth/PhoneStep.vue'
import { useUserAuthStore } from '@/stores/user-auth'

const route = useRoute()
const router = useRouter()
const store = useUserAuthStore()
const { t } = useI18n()

const redirectTo = (route.query.redirect as string) || '/'
const showWelcome = ref(false)

const phone = ref('')
const inviteCode = ref('')
const otpCode = ref('')
const phoneError = ref<null | string>(null)
const inviteCodeError = ref<null | string>(null)
const apiError = ref<null | string>(null)

const isPhoneStep = computed(() => store.isOtpPhoneStep)
const isOtpStep = computed(() => store.isOtpOtpStep)
const isSuccess = computed(() => store.isOtpSuccess)
const sending = computed(() => store.otpLoading)
const resendSending = computed(() => store.otpResendLoading)
const resendCountdown = computed(() => store.otpResendCountdown)
const otpError = computed(() => store.otpError)
const remainingAttempts = computed(() => store.otpError?.remainingAttempts ?? null)
const inviteCodeRequired = computed(() => store.inviteCodeRequired)

const deviceId = computed(() => store.deviceId || '')

onMounted(() => {
  // Ensure a stable device id exists for OTP requests
  if (!deviceId.value) store.createDeviceId()
})

function onBackToLogin() {
  store.clearOtpFlow()
  void router.push({ name: 'auth.login', query: { redirect: redirectTo } })
}

function onChangeNumber() {
  store.changeNumber()
  phone.value = store.otpRequest?.phone ?? ''
  apiError.value = null
}

async function onResendCode() {
  const requestId = store.otpRequest?.requestId
  if (!requestId) return
  apiError.value = null
  try {
    await store.resendOTP(requestId)
  } catch (error: any) {
    const normalized = store.normalizeOtpError(error)
    apiError.value = normalized.message || t('auth.server_error')
  }
}

async function onSendCode() {
  phoneError.value = null
  inviteCodeError.value = null
  apiError.value = null

  try {
    await store.requestOTP(phone.value, deviceId.value, 'login')
  } catch (error: any) {
    const normalized = store.normalizeOtpError(error)
    if (normalized.code === 'INVITE_REQUIRED') {
      store.inviteCodeRequired = true
      inviteCodeError.value = t('auth.invite_code_required')
      return
    }
    if (normalized.code === 'INVALID_PHONE') {
      phoneError.value = normalized.message
      return
    }
    if (normalized.code === 'RATE_LIMITED') {
      apiError.value = normalized.message
      return
    }
    if (normalized.code === 'SMS_TEMPORARILY_UNAVAILABLE') {
      apiError.value = normalized.message
      return
    }
    apiError.value = normalized.message || t('auth.server_error')
  }
}

async function onVerifyCode() {
  apiError.value = null
  const requestId = store.otpRequest?.requestId
  if (!requestId) return

  try {
    const response = await store.verifyOTP(requestId, otpCode.value)

    // New user → welcome step if product has one, otherwise skip to intended route
    if (response.isNewUser) {
      showWelcome.value = true
      return
    }
    await router.push(redirectTo)
  } catch (error: any) {
    const normalized = store.normalizeOtpError(error)
    if (normalized.code === 'ACCOUNT_SUSPENDED' || normalized.code === 'ACCOUNT_DISABLED') {
      await router.push({
        name: 'auth.login',
        query: { redirect: redirectTo, status: normalized.code.toLowerCase() },
      })
      return
    }
    apiError.value = normalized.message || t('auth.server_error')
  }
}

// Keep local phone in sync with restored request
watch(
  () => store.otpRequest?.phone,
  (value) => {
    if (value) phone.value = value
  },
  { immediate: true },
)
</script>

<template>
  <div class="auth-page flex min-h-screen items-center justify-center px-4 py-8 bg-surface-base">
    <div class="w-full max-w-md">
      <!-- Phone step -->
      <PhoneStep
        v-if="isPhoneStep"
        v-model:modelValue="phone"
        :sending="sending"
        :error="phoneError"
        :api-error="apiError"
        :invite-code-required="inviteCodeRequired"
        v-model:invite-code="inviteCode"
        :invite-code-error="inviteCodeError"
        @submit="onSendCode"
        @back-to-login="onBackToLogin"
      />

      <!-- OTP step -->
      <OTPStep
        v-else-if="isOtpStep"
        v-model:modelValue="otpCode"
        :sending="sending"
        :resend-countdown="resendCountdown"
        :resend-disabled="resendCountdown > 0 || resendSending"
        :error="otpError?.message ?? null"
        :remaining-attempts="remainingAttempts"
        @submit="onVerifyCode"
        @resend="onResendCode"
        @change-number="onChangeNumber"
      />

      <!-- Welcome step (new user) -->
      <div v-else-if="showWelcome" class="welcome-card text-center p-6">
        <h2 class="text-lg font-bold">{{ $t('auth.welcome_title') }}</h2>
        <p class="text-white/60 mt-2">{{ $t('auth.welcome_subtitle') }}</p>
        <Button
          :label="$t('auth.continue_button')"
          class="mt-4 w-full"
          @click="() => { showWelcome.value = false; void router.push(redirectTo) }"
        />
      </div>

      <!-- Authenticated → intended route -->
      <div v-else-if="isSuccess" class="text-center text-sm text-green-400">
        {{ $t('auth.signing_in') }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.auth-page {
  min-height: 100dvh;
}

.welcome-card {
  border: 1px solid var(--c-outline-variant);
  background: var(--c-surface);
  border-radius: var(--r-lg);
}
</style>
