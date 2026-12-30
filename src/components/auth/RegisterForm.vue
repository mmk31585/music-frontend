<script setup lang="ts">
import { Sparkles } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import GoogleAuthButton from '@/components/auth/GoogleAuthButton.vue'
// Phone OTP registration temporarily commented out so users sign in with Google only.
// import OTPStep from '@/components/auth/OTPStep.vue'
// import PhoneStep from '@/components/auth/PhoneStep.vue'
import { useUserAuthStore } from '@/stores/user-auth'

const route = useRoute()
const router = useRouter()
const store = useUserAuthStore()

const redirectTo = (route.query.redirect as string) || '/'

const apiError = ref<null | string>(null)
const deviceId = computed(() => store.deviceId || '')

onMounted(() => {
  if (!deviceId.value) store.createDeviceId()
})

async function onGoogleCredential(idToken: string) {
  apiError.value = null
  try {
    const result = await store.loginWithGoogle(idToken)
    if (result.isNewUser) {
      await router.push({ name: 'onboarding.genres' })
      return
    }
    await router.push(redirectTo)
  } catch (error) {
    const normalized = store.normalizeOtpError(error)
    apiError.value = normalized.message ?? 'ورود با گوگل ناموفق بود'
  }
}

/* Phone OTP script temporarily commented out:
const phone = ref('')
const inviteCode = ref('')
const otpCode = ref('')
const username = ref('')
const phoneError = ref<null | string>(null)
const inviteCodeError = ref<null | string>(null)
const usernameError = ref<null | string>(null)

const isPhoneStep = computed(() => store.isOtpPhoneStep)
const isOtpStep = computed(() => store.isOtpOtpStep)
const sending = computed(() => store.otpLoading)
const resendSending = computed(() => store.otpResendLoading)
const resendCountdown = computed(() => store.otpResendCountdown)
const otpError = computed(() => store.otpError)
const remainingAttempts = computed(() => store.otpError?.remainingAttempts ?? null)
const inviteCodeRequired = computed(() => store.inviteCodeRequired)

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
  } catch (error) {
    const normalized = store.normalizeOtpError(error)
    apiError.value = normalized.message ?? ''
  }
}

async function onSendCode() {
  phoneError.value = null
  inviteCodeError.value = null
  apiError.value = null

  try {
    await store.requestOTP(phone.value, deviceId.value, 'login')
  } catch (error) {
    const normalized = store.normalizeOtpError(error)
    if (normalized.code === 'INVITE_REQUIRED') {
      store.inviteCodeRequired = true
      inviteCodeError.value = normalized.message ?? ''
      return
    }
    if (normalized.code === 'INVALID_PHONE') {
      phoneError.value = normalized.message ?? ''
      return
    }
    apiError.value = normalized.message ?? ''
  }
}

function onSwitchToLogin() {
  store.clearOtpFlow()
  void router.push({ name: 'auth', query: { redirect: redirectTo } })
}

async function onVerifyCode() {
  apiError.value = null
  if (!validateUsername()) return

  const requestId = store.otpRequest?.requestId
  if (!requestId) return

  try {
    const response = await store.verifyOTP(requestId, otpCode.value, username.value.trim())

    if (response.isNewUser) {
      await router.push({ name: 'onboarding.genres' })
      return
    }
    await router.push(redirectTo)
  } catch (error) {
    const normalized = store.normalizeOtpError(error)
    if (normalized.code === 'ACCOUNT_SUSPENDED' || normalized.code === 'ACCOUNT_DISABLED') {
      await router.push({
        name: 'auth',
        query: { redirect: redirectTo, status: normalized.code.toLowerCase() },
      })
      return
    }
    if (normalized.code === 'OTP_INVALID' || normalized.code === 'OTP_EXPIRED') {
      apiError.value = normalized.message ?? ''
      return
    }
    apiError.value = normalized.message ?? ''
  }
}

function validateUsername(): boolean {
  const value = username.value.trim()
  if (!value) {
    usernameError.value = 'نام کاربری الزامی است'
    return false
  }
  if (!/^[a-zA-Z0-9._-]{3,20}$/.test(value)) {
    usernameError.value =
      'نام کاربری باید ۳ تا ۲۰ کاراکتر باشد و فقط شامل حروف، اعداد، نقطه، خط توسطی، یا خط زیرخطی باشد'
    return false
  }
  usernameError.value = null
  return true
}

watch(
  () => store.otpRequest?.phone,
  (value) => {
    if (value) phone.value = value
  },
  { immediate: true },
)
*/
</script>

<template>
  <div class="auth-card" style="
    background: var(--surface-dialog);
    border: 1px solid var(--surface-border);
    border-radius: var(--radius-2xl);
    padding: var(--space-8);
    box-shadow: var(--shadow-dialog);
    width: 100%;
  ">
    <div class="animate-fade-up" style="margin-bottom: var(--space-8); text-align: center;">
      <div style="
        background: var(--accent-subtle);
        margin: 0 auto var(--space-5);
        display: flex;
        height: 3.5rem;
        width: 3.5rem;
        align-items: center;
        justify-content: center;
        border-radius: var(--radius-xl);
      ">
        <Sparkles aria-hidden="true" style="color: var(--accent); font-size: 1.5rem;" />
      </div>
      <h1 style="
        font-family: var(--font-display);
        font-size: var(--text-2xl);
        font-weight: 700;
        letter-spacing: -0.02em;
        color: var(--text-primary);
      ">
        {{ $t('auth.join_muse') }}
      </h1>
    </div>

    <!-- Google OAuth (ID Token flow) -->
    <GoogleAuthButton
      @credential="onGoogleCredential"
      @error="(msg) => (apiError = msg)"
    />

    <p
      v-if="apiError"
      role="alert"
      style="margin-top: 1rem; text-align: center; font-size: var(--text-sm); color: var(--danger, #f87171);"
    >
      {{ apiError }}
    </p>

    <!-- Phone OTP registration temporarily commented out so users sign in with Google only.
    <PhoneStep
      v-if="isPhoneStep"
      mode="register"
      v-model:modelValue="phone"
      :sending="sending"
      :error="phoneError"
      :api-error="apiError"
      :invite-code-required="inviteCodeRequired"
      v-model:invite-code="inviteCode"
      :invite-code-error="inviteCodeError"
      @submit="onSendCode"
      @back-to-login="onSwitchToLogin"
    />

    <OTPStep
      v-else-if="isOtpStep"
      v-model:modelValue="otpCode"
      v-model:username="username"
      username-required
      :username-error="usernameError"
      :sending="sending"
      :resend-countdown="resendCountdown"
      :resend-disabled="resendCountdown > 0 || resendSending"
      :error="otpError?.message ?? null"
      :remaining-attempts="remainingAttempts"
      @submit="onVerifyCode"
      @resend="onResendCode"
      @change-number="onChangeNumber"
    />

    <div v-else style="text-align: center; color: var(--success); font-size: var(--text-sm);">
      {{ $t('auth.signing_in') }}
    </div>
    -->
  </div>
</template>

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
