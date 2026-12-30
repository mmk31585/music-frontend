<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import GoogleAuthButton from '@/components/auth/GoogleAuthButton.vue'
// Phone OTP login temporarily commented out so users sign in with Google only.
// import OTPStep from '@/components/auth/OTPStep.vue'
// import PhoneStep from '@/components/auth/PhoneStep.vue'
import ProfileSetupStep from '@/components/auth/ProfileSetupStep.vue'
import { useRequest } from '@/composables'
import { DEFAULT_AVATAR_URL } from '@/constants/avatars'
import { useOnboardingApi } from '@/services/api/onboarding'
import { useUserAuthStore } from '@/stores/user-auth'

type AuthStep = 'otp' | 'phone' | 'profile'

const route = useRoute()
const router = useRouter()
const store = useUserAuthStore()
const onboardingApi = useOnboardingApi()

const step = ref<AuthStep>('phone')

const phone = ref('')
// const inviteCode = ref('')
// const otpCode = ref('')
const username = ref('')
const selectedAvatar = ref(DEFAULT_AVATAR_URL)

const phoneError = ref<null | string>(null)
const profileError = ref<null | string>(null)
const apiError = ref<null | string>(null)

const busy = ref(false)

const sending = computed(() => store.otpLoading || busy.value)

/* OTP-only computed state temporarily commented out while Phone OTP is disabled.
const resendSending = computed(() => store.otpResendLoading)

const otpError = computed(() => store.otpError?.message ?? null)
const remainingAttempts = computed(() => store.otpError?.remainingAttempts ?? null)

const inviteCodeRequired = computed(() => store.inviteCodeRequired)
*/
// const resendCountdown = computed(() => store.otpResendCountdown)

// const deviceId = computed(() => store.deviceId || '')

const accountStatusMessage = computed(() => {
  const raw = Array.isArray(route.query.status) ? route.query.status[0] : route.query.status

  if (raw === 'account_suspended' || raw === 'account_disabled') {
    return 'حساب کاربری شما موقتاً معلق یا غیرفعال شده است.'
  }

  return null
})

function clearErrors() {
  phoneError.value = null
  profileError.value = null
  apiError.value = null
}

function getSafeRedirect(value: unknown): null | string {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return null

  const trimmed = raw.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null

  return trimmed
}

/* onChangeNumber temporarily commented out while Phone OTP is disabled.
function onChangeNumber() {
  store.changeNumber()

  otpCode.value = ''
  apiError.value = null
  phoneError.value = null

  step.value = 'phone'
}
*/

async function onCompleteProfile() {
  clearErrors()

  const user = username.value.trim()

  if (!/^[a-zA-Z0-9_]{3,30}$/.test(user)) {
    profileError.value = 'نام کاربری باید ۳ تا ۳۰ کاراکتر انگلیسی، عدد یا _ باشد.'
    return
  }

  busy.value = true

  try {
    await store.completeProfile(user)
    if (selectedAvatar.value) {
      await useRequest('/users/me/profile', {
        data: { avatarUrl: selectedAvatar.value },
        method: 'PUT',
      }).catch(() => null)
      await store.me().catch(() => null)
    }

    await router.replace('/onboarding')
  } catch (error: unknown) {
    const normalized = store.normalizeOtpError(error)

    profileError.value = normalized.message || 'ثبت نام کاربری ناموفق بود.'
  } finally {
    busy.value = false
  }
}

async function onGoogleCredential(idToken: string) {
  clearErrors()
  busy.value = true

  try {
    const result = await store.loginWithGoogle(idToken)
    if (result.isNewUser) {
      await router.replace('/onboarding')
      return
    }

    let shouldResumeOnboarding = false
    try {
      const onboardingStatus = await onboardingApi.getStatus()
      if (onboardingStatus?.status === 'in_progress') {
        shouldResumeOnboarding = true
      }
    } catch {
      // Fail open so login never blocks on onboarding status.
    }

    if (shouldResumeOnboarding) {
      await router.replace('/onboarding')
      return
    }

    const destination = getSafeRedirect(route.query.redirect) ?? '/'
    await router.replace(destination)
  } catch (error: unknown) {
    const normalized = store.normalizeOtpError(error)
    apiError.value = normalized.message || 'ورود با گوگل ناموفق بود.'
  } finally {
    busy.value = false
  }
}

/* OTP handlers temporarily commented out while Phone OTP is disabled.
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

    apiError.value = normalized.message || 'ارسال مجدد ناموفق بود.'
  }
}

async function onSendCode() {
  clearErrors()

  try {
    await store.requestOTP(phone.value, deviceId.value, 'login', inviteCode.value || undefined)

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
        apiError.value = normalized.message || 'ارسال کد تأیید ناموفق بود.'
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
    const response = await store.verifyOTP(requestId, otpCode.value)

    if (response.isNewUser || response.requiresCompletion) {
      // Backend can provide a suggested username.
      username.value = response.suggestedUsername || ''

      step.value = 'profile'
      return
    }

    // Returning user: check onboarding status (fail-open if unavailable).
    let shouldResumeOnboarding = false
    try {
      const onboardingStatus = await onboardingApi.getStatus()
      if (onboardingStatus?.status === 'in_progress') {
        shouldResumeOnboarding = true
      }
    } catch {
      // Fail open — do not block login if onboarding status check fails.
    }

    if (shouldResumeOnboarding) {
      await router.replace('/onboarding')
      return
    }

    const queryRedirect = getSafeRedirect(route.query.redirect)
    const resumeDestination = response.resumePath
      ? getSafeRedirect(`/${response.resumePath.replace(/^\/+/, '')}`)
      : null
    const destination = queryRedirect ?? resumeDestination ?? '/'

    await router.replace(destination)
  } catch (error: unknown) {
    const normalized = store.normalizeOtpError(error)

    if (normalized.code === 'ACCOUNT_SUSPENDED' || normalized.code === 'ACCOUNT_DISABLED') {
      await router.replace({
        name: 'auth',
        query: {
          status: normalized.code.toLowerCase(),
        },
      })
      return
    }

    apiError.value = normalized.message || 'کد تأیید معتبر نیست.'
  } finally {
    busy.value = false
  }
}
*/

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
  (value) => {
    if (value) phone.value = value
  },
)
</script>

<template>
  <main
    dir="rtl"
    class="auth-page relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-10 sm:py-12"
  >
    <!-- Minimal artistic ambient backdrop -->
    <div class="auth-ambient" aria-hidden="true" />
    <div class="auth-ambient-secondary" aria-hidden="true" />

    <div class="relative z-10 w-full max-w-md">
      <!-- Brand header -->
      <header class="mb-7 text-center sm:mb-8">
        <div class="relative mx-auto mb-3.5 grid h-14 w-14 place-items-center">
          <span class="auth-brand-ring" aria-hidden="true" />
          <div class="auth-brand-mark" aria-hidden="true">
            <img
              src="/assets/brand/logo/muse-symbol.svg"
              alt="MUSE"
              class="h-8 w-8 object-contain"
            />
          </div>
        </div>

        <h1 class="auth-wordmark text-lg font-extrabold tracking-[0.26em]">MUSE</h1>
      </header>

      <!-- Auth Card -->
      <section class="auth-card relative overflow-hidden rounded-3xl p-6 sm:p-8">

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
          <div v-if="step === 'phone'" key="phone">
            <GoogleAuthButton
              @credential="onGoogleCredential"
              @error="(msg) => (apiError = msg)"
            />
            <p
              v-if="apiError"
              role="alert"
              class="text-danger mt-4 text-center text-sm"
            >
              {{ apiError }}
            </p>
            <!-- Phone OTP login temporarily commented out so users sign in with Google only.
            <PhoneStep
              v-model:model-value="phone"
              v-model:invite-code="inviteCode"
              :error="phoneError"
              :invite-code-error="null"
              :invite-code-required="inviteCodeRequired"
              :sending="sending"
              :api-error="apiError"
              @submit="onSendCode"
            />
            -->
          </div>

          <!-- OTP step temporarily commented out.
          <OTPStep
            v-else-if="step === 'otp'"
            key="otp"
            v-model:model-value="otpCode"
            :error="otpError || apiError"
            :phone="phone"
            :remaining-attempts="remainingAttempts"
            :sending="sending"
            :resend-countdown="resendCountdown"
            :resend-disabled="resendCountdown > 0 || resendSending"
            @submit="onVerifyCode"
            @resend="onResendCode"
            @change-number="onChangeNumber"
          />
          -->

          <ProfileSetupStep
            v-else
            key="profile"
            v-model:model-value="username"
            v-model:avatar-url="selectedAvatar"
            :error="profileError"
            :loading="sending"
            @submit="onCompleteProfile"
          />
        </Transition>

        <!-- General API error on profile step -->
        <p v-if="apiError && step === 'profile'" role="alert" class="auth-error mt-4 text-center text-sm">
          {{ apiError }}
        </p>

        <!-- Footer -->
        <footer class="auth-footer mt-7 space-y-2 border-t pt-4 text-center">
          <p class="auth-muted text-[11px] leading-5">
            ورود یا ثبت‌نام به معنای پذیرش
            <router-link
              :to="{ name: 'privacy' }"
              class="auth-footer-link underline decoration-dotted underline-offset-4 transition-colors"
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
  background: var(--bg-base);
  color: var(--text-primary);
}

.auth-ambient {
  position: absolute;
  inset: -20%;
  pointer-events: none;
  background: radial-gradient(
    circle at 50% 28%,
    color-mix(in srgb, var(--accent) 14%, transparent),
    transparent 54%
  );
  animation: auth-breathe 9s ease-in-out infinite;
}

.auth-ambient-secondary {
  position: absolute;
  inset: -15%;
  pointer-events: none;
  background: radial-gradient(
    ellipse 48% 36% at 22% 76%,
    color-mix(in srgb, var(--accent-hover) 9%, transparent),
    transparent 62%
  );
  animation: auth-drift 13s ease-in-out infinite alternate;
}

.auth-brand-ring {
  position: absolute;
  inset: -6px;
  border-radius: 20px;
  border: 1px solid color-mix(in srgb, var(--accent) 22%, transparent);
  opacity: 0.7;
  animation: auth-ring 4.5s ease-in-out infinite;
}

.auth-brand-mark {
  display: flex;
  width: 52px;
  height: 52px;
  align-items: center;
  justify-content: center;
  gap: 3.5px;
  border-radius: 16px;
  background: var(--accent-subtle);
  border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
  color: var(--accent);
  box-shadow: 0 10px 30px -12px var(--accent-glow);
  animation: auth-float 5.5s ease-in-out infinite;
}

.auth-eq-bar {
  display: block;
  width: 3px;
  height: 20px;
  border-radius: 9999px;
  background: currentColor;
  transform-origin: center;
  animation: auth-eq 1.4s ease-in-out infinite;
}

.auth-eq-1 {
  animation-delay: -0.55s;
}

.auth-eq-2 {
  animation-delay: -0.2s;
}

.auth-eq-3 {
  animation-delay: 0s;
}

.auth-eq-4 {
  animation-delay: -0.4s;
}

.auth-wordmark {
  color: var(--text-primary);
}

.auth-tagline {
  color: var(--text-tertiary);
}

.auth-card {
  background: color-mix(in srgb, var(--surface-elevated) 90%, transparent);
  backdrop-filter: blur(20px);
  border: 1px solid var(--border-default);
  box-shadow: var(--shadow-elevated);
}

.auth-card-sheen {
  position: absolute;
  inset-block-start: 0;
  inset-inline: 12%;
  height: 1px;
  pointer-events: none;
  background: linear-gradient(
    90deg,
    transparent,
    color-mix(in srgb, var(--accent) 45%, transparent),
    transparent
  );
}

.auth-step-label {
  color: var(--text-secondary);
}

.auth-muted {
  color: var(--text-tertiary);
}

.auth-error {
  color: var(--danger);
}

.auth-progress-track.is-active {
  background: var(--accent);
  box-shadow: 0 0 10px color-mix(in srgb, var(--accent) 36%, transparent);
}

.auth-progress-track.is-inactive {
  background: var(--surface-3);
}

.auth-footer {
  border-color: var(--border-subtle);
}

.auth-footer-link {
  color: var(--text-secondary);
}

.auth-footer-link:hover {
  color: var(--accent);
}

.auth-footer-link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 4px;
}

.auth-status-alert {
  background: var(--danger-subtle);
  border-color: color-mix(in srgb, var(--danger) 38%, transparent);
  color: var(--danger);
}

.auth-enter-active,
.auth-leave-active {
  transition:
    opacity 220ms cubic-bezier(0.22, 1, 0.36, 1),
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
    opacity: 0.72;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.05);
  }
}

@keyframes auth-drift {
  0% {
    transform: translate3d(0, 0, 0);
  }
  100% {
    transform: translate3d(18px, -12px, 0);
  }
}

@keyframes auth-ring {
  0%,
  100% {
    opacity: 0.45;
    transform: scale(1);
  }
  50% {
    opacity: 0.9;
    transform: scale(1.06);
  }
}

@keyframes auth-float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-3px);
  }
}

@keyframes auth-eq {
  0%,
  100% {
    transform: scaleY(0.32);
  }
  50% {
    transform: scaleY(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .auth-ambient,
  .auth-ambient-secondary,
  .auth-brand-ring,
  .auth-brand-mark,
  .auth-eq-bar {
    animation: none;
  }
  .auth-enter-active,
  .auth-leave-active,
  .auth-progress-track {
    transition: none;
  }
}
</style>
