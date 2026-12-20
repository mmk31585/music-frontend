
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import OTPStep from '@/components/auth/OTPStep.vue'
import PhoneStep from '@/components/auth/PhoneStep.vue'
import ProfileSetupStep from '@/components/auth/ProfileSetupStep.vue'
import { useUserAuthStore } from '@/stores/user-auth'
import { toPersianDigits } from '@/utils/persian'

type AuthStep = 'otp' | 'phone' | 'profile'

const route = useRoute()
const router = useRouter()
const store = useUserAuthStore()

const step = ref<AuthStep>('phone')

const phone = ref('')
const inviteCode = ref('')
const otpCode = ref('')
const username = ref('')

const phoneError = ref<null | string>(null)
const profileError = ref<null | string>(null)
const apiError = ref<null | string>(null)

const busy = ref(false)

const sending = computed(
  () => store.otpLoading || busy.value
)

const resendSending = computed(
  () => store.otpResendLoading
)

const resendCountdown = computed(
  () => store.otpResendCountdown
)

const otpError = computed(
  () => store.otpError?.message ?? null
)
const remainingAttempts = computed(
  () => store.otpError?.remainingAttempts ?? null
)

const inviteCodeRequired = computed(
  () => store.inviteCodeRequired
)

const deviceId = computed(
  () => store.deviceId || ''
)

const progress = computed(() => {
  const steps: AuthStep[] = ['phone', 'otp', 'profile']

  return {
    current: steps.indexOf(step.value) + 1,
    total: steps.length,
  }
})

const progressValueText = computed(
  () =>
    `مرحله ${toPersianDigits(progress.value.current)} از ${toPersianDigits(progress.value.total)}`,
)

const accountStatusMessage = computed(() => {
  const raw = Array.isArray(route.query.status)
    ? route.query.status[0]
    : route.query.status

  if (raw === 'account_suspended' || raw === 'account_disabled') {
    return 'حساب کاربری شما موقتاً معلق یا غیرفعال شده است.'
  }

  return null
})

function getSafeRedirect(value: unknown): null | string {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return null

  const trimmed = raw.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null

  return trimmed
}

onMounted(() => {
  if (store.otpHasActiveRequest) {
    if (store.otpRequest?.phone) {
      phone.value = store.otpRequest.phone
    }
    step.value = 'otp'
  }
})

watch(
  () => store.otpRequest?.phone,
  value => {
    if (value) phone.value = value
  }
)

function _resetFlow() {
  store.clearOtpFlow()

  phone.value = ''
  inviteCode.value = ''
  otpCode.value = ''
  username.value = ''

  clearErrors()
  step.value = 'phone'
}

function clearErrors() {
  phoneError.value = null
  profileError.value = null
  apiError.value = null
}

function onChangeNumber() {
  store.changeNumber()

  otpCode.value = ''
  apiError.value = null
  phoneError.value = null

  step.value = 'phone'
}

async function onCompleteProfile() {
  clearErrors()

  const user = username.value.trim()

  if (!/^[a-zA-Z0-9_]{3,30}$/.test(user)) {
    profileError.value =
      'نام کاربری باید ۳ تا ۳۰ کاراکتر انگلیسی، عدد یا _ باشد.'
    return
  }

  busy.value = true

  try {
    await store.completeProfile(user)

    await router.replace({ name: 'onboarding.genres' })
  } catch (error: unknown) {
    const normalized = store.normalizeOtpError(error)

    profileError.value =
      normalized.message || 'ثبت نام کاربری ناموفق بود.'
  } finally {
    busy.value = false
  }
}

async function onResendCode() {
  const requestId = store.otpRequest?.requestId

  if (!requestId || resendCountdown.value > 0) {
    return
  }

  apiError.value = null

  try {
    await store.resendOTP(requestId)
    otpCode.value = ''
  } catch (error: unknown) {
    const normalized = store.normalizeOtpError(error)

    apiError.value =
      normalized.message || 'ارسال مجدد ناموفق بود.'
  }
}

async function onSendCode() {
  clearErrors()

  try {
    await store.requestOTP(
      phone.value,
      deviceId.value,
      'login',
      inviteCode.value || undefined
    )

    otpCode.value = ''
    step.value = 'otp'
  } catch (error: unknown) {
    const normalized = store.normalizeOtpError(error)

    switch (normalized.code) {
      case 'INVALID_PHONE':
        phoneError.value = normalized.message ?? null
        break

      case 'INVITE_REQUIRED':
        apiError.value = normalized.message ?? null
        break

      default:
        apiError.value =
          normalized.message || 'ارسال کد تأیید ناموفق بود.'
    }
  }
}

async function onVerifyCode() {
  clearErrors()

  const requestId = store.otpRequest?.requestId

  if (!requestId || otpCode.value.length !== 6) {
    return
  }

  busy.value = true

  try {
    const response = await store.verifyOTP(
      requestId,
      otpCode.value
    )

    if (response.isNewUser || response.requiresCompletion) {
      // Backend can provide a suggested username.
      username.value = response.suggestedUsername || ''

      step.value = 'profile'
      return
    }

    // Existing user: restore requested internal destination or previous destination.
    const queryRedirect = getSafeRedirect(route.query.redirect)
    const resumeDestination = response.resumePath
      ? getSafeRedirect(`/${response.resumePath.replace(/^\/+/, '')}`)
      : null
    const destination = queryRedirect ?? resumeDestination ?? '/'

    await router.replace(destination)
  } catch (error: unknown) {
    const normalized = store.normalizeOtpError(error)

    if (
      normalized.code === 'ACCOUNT_SUSPENDED' ||
      normalized.code === 'ACCOUNT_DISABLED'
    ) {
      await router.replace({
        name: 'auth',
        query: {
          status: normalized.code.toLowerCase(),
        },
      })
      return
    }

    apiError.value =
      normalized.message || 'کد تأیید معتبر نیست.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main
    dir="rtl"
    class="auth-page relative flex min-h-dvh items-center
           justify-center overflow-hidden px-4 py-10"
  >
    <div class="auth-ambient" aria-hidden="true" />

    <div class="relative z-10 w-full max-w-md">

      <!-- Brand -->
      <header class="mb-8 text-center">
        <div class="auth-brand-mark mx-auto mb-3.5">
          <span aria-hidden="true">♫</span>
        </div>

        <h1 class="text-lg font-bold tracking-[0.22em]">
          MUSE
        </h1>
      </header>

      <!-- Auth Card -->
      <section class="auth-card overflow-hidden rounded-3xl p-6 sm:p-8">

        <!-- Progress -->
        <div
          class="mb-9 flex items-center gap-2"
          role="progressbar"
          aria-label="مراحل ورود"
          :aria-valuenow="progress.current"
          :aria-valuemin="1"
          :aria-valuemax="progress.total"
          :aria-valuetext="progressValueText"
        >
          <div
            v-for="index in progress.total"
            :key="index"
            class="h-1 flex-1 rounded-full transition-colors duration-300"
            :class="
              index <= progress.current
                ? 'auth-progress-active'
                : 'auth-progress-inactive'
            "
          />
        </div>

        <!-- Account status alert -->
        <div
          v-if="accountStatusMessage"
          role="alert"
          class="auth-status-alert mb-6 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm leading-6"
        >
          <span class="shrink-0 font-bold" aria-hidden="true">!</span>
          <span>{{ accountStatusMessage }}</span>
        </div>

        <!-- Steps -->
        <Transition name="auth" mode="out-in">

          <PhoneStep
            v-if="step === 'phone'"
            key="phone"
            v-model:modelValue="phone"
            v-model:invite-code="inviteCode"
            :error="phoneError"
            :invite-code-error="null"
            :invite-code-required="inviteCodeRequired"
            :sending="sending"
            :api-error="apiError"
            @submit="onSendCode"
          />

          <OTPStep
            v-else-if="step === 'otp'"
            key="otp"
            v-model:modelValue="otpCode"
            :error="otpError || apiError"
            :phone="phone"
            :remaining-attempts="remainingAttempts"
            :sending="sending"
            :resend-countdown="resendCountdown"
            :resend-disabled="
              resendCountdown > 0 || resendSending
            "
            @submit="onVerifyCode"
            @resend="onResendCode"
            @change-number="onChangeNumber"
          />

          <ProfileSetupStep
            v-else
            key="profile"
            v-model:modelValue="username"
            :error="profileError"
            :loading="sending"
            @submit="onCompleteProfile"
          />

        </Transition>

        <!-- General API error -->
        <p
          v-if="apiError && step === 'profile'"
          role="alert"
          class="mt-4 text-center text-sm text-red-500"
        >
          {{ apiError }}
        </p>

        <!-- Footer -->
        <footer class="auth-footer mt-7 space-y-3 border-t pt-4 text-center">
          <p class="text-[11px] leading-5 auth-muted">
            ورود یا ثبت‌نام به معنای پذیرش
            <router-link
              :to="{ name: 'privacy' }"
              class="underline decoration-dotted underline-offset-4 transition-opacity hover:opacity-80"
            >
              حریم خصوصی و قوانین
            </router-link>
            است.
          </p>
        </footer>
      </section>
    </div>
  </main>
</template>

<style scoped>
.auth-page {
  background: var(--c-background, var(--p-surface-950));
  color: var(--c-on-surface, var(--p-surface-0));
}

.auth-ambient {
  position: absolute;
  inset: -20%;
  pointer-events: none;
  background: radial-gradient(
    circle at 50% 35%,
    color-mix(in srgb, var(--c-primary, #8b5cf6) 14%, transparent),
    transparent 55%
  );
  animation: auth-breathe 9s ease-in-out infinite;
}

.auth-card {
  background: color-mix(in srgb, var(--c-surface, var(--p-surface-900)) 92%, transparent);
  backdrop-filter: blur(16px);
  border: 1px solid var(--c-border, var(--p-surface-800));
  box-shadow: var(--shadow-card, 0 24px 64px rgb(0 0 0 / 28%));
}

.auth-brand-mark {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border-radius: var(--r-lg, 16px);
  background: var(--c-primary-container, var(--p-primary-100));
  color: var(--c-primary, var(--p-primary-500));
  font-size: 24px;
  animation: auth-float 5s ease-in-out infinite;
}

.auth-muted {
  color: var(--c-text-muted, var(--p-surface-400));
}

.auth-progress-active {
  background: var(--c-primary, var(--p-primary-500));
}

.auth-progress-inactive {
  background: var(--c-border, var(--p-surface-700));
}

.auth-footer {
  border-color: var(--c-border, var(--p-surface-800));
}

.auth-status-alert {
  background: var(--danger-subtle, rgb(239 68 68 / 12%));
  border-color: color-mix(in srgb, var(--danger, #ef4444) 45%, transparent);
  color: var(--danger, #f87171);
}

.auth-enter-active,
.auth-leave-active {
  transition: opacity 220ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.auth-enter-from {
  opacity: 0;
  transform: translateY(10px) scale(0.985);
}

.auth-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.985);
}

@keyframes auth-breathe {
  0%,
  100% {
    opacity: 0.75;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.06);
  }
}

@keyframes auth-float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .auth-ambient,
  .auth-brand-mark {
    animation: none;
  }
  .auth-enter-active,
  .auth-leave-active {
    transition: none;
  }
}
</style>
