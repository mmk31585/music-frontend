<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import OTPStep from '@/components/auth/OTPStep.vue'
import PhoneStep from '@/components/auth/PhoneStep.vue'
import UsernameStep from '@/components/auth/UsernameStep.vue'

import { useUserAuthStore } from '@/stores/user-auth'

type AuthStep = 'phone' | 'otp' | 'username'

const route = useRoute()
const router = useRouter()
const store = useUserAuthStore()

const step = ref<AuthStep>('phone')

const phone = ref('')
const inviteCode = ref('')
const otpCode = ref('')
const username = ref('')

const phoneError = ref<string | null>(null)
const usernameError = ref<string | null>(null)
const apiError = ref<string | null>(null)
const inviteCodeError = ref<string | null>(null)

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

const inviteCodeRequired = computed(
  () => store.inviteCodeRequired
)

const deviceId = computed(
  () => store.deviceId || ''
)

// Progress computed
const progress = computed(() => {
  const steps: AuthStep[] = ['phone', 'otp']

  if (step.value === 'username') {
    steps.push('username')
  }

  return {
    current: steps.indexOf(step.value) + 1,
    total: steps.length,
  }
})

// Reset flow function
function resetFlow() {
  store.clearOtpFlow()
  phone.value = ''
  inviteCode.value = ''
  otpCode.value = ''
  username.value = ''
  phoneError.value = null
  usernameError.value = null
  apiError.value = null
  inviteCodeError.value = null
  step.value = 'phone'
}

// Watch phone changes to reset errors
watch(
  () => store.otpRequest?.phone,
  (value: string) => {
    if (value) phone.value = value
  }
)

// Send Code function
function onSendCode() {
  // Reset errors
  phoneError.value = null
  apiError.value = null
  inviteCodeError.value = null

  try {
    store.requestOTP(
      phone.value,
      deviceId.value,
      'login',
      inviteCode.value || undefined
    ).then(() => {
      step.value = 'otp'
    }).catch((error: unknown) => {
      const normalized = store.normalizeOtpError(error)
      
      switch (normalized.code) {
        case 'INVALID_PHONE':
          phoneError.value = normalized.message
          break
        case 'INVITE_REQUIRED':
          inviteCodeRequired.value = true
          apiError.value = normalized.message
          break
        default:
          apiError.value = normalized.message || 'خطایی رخ داده است.'
      }
    })
  } catch (error: unknown) {
    const normalized = store.normalizeOtpError(error)
    
    switch (normalized.code) {
      case 'INVALID_PHONE':
        phoneError.value = normalized.message
        break
      case 'INVITE_REQUIRED':
        inviteCodeRequired.value = true
        apiError.value = normalized.message
        break
      default:
        apiError.value = normalized.message || 'خطایی رخ داده است.'
    }
  }
}

// Verify Code function
async function onVerifyCode() {
  // Reset errors
  phoneError.value = null
  usernameError.value = null
  apiError.value = null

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

    if (response.isNewUser) {
      step.value = 'username'
      return
    }

    // Existing user - resume from server-provided state
    const destination = response.resumePath
      ? `/${response.resumePath}`
      : '/'

    busy.value = false
    router.replace(destination)
  } catch (error: unknown) {
    const normalized = store.normalizeOtpError(error)

    if (
      normalized.code === 'ACCOUNT_SUSPENDED' ||
      normalized.code === 'ACCOUNT_DISABLED'
    ) {
      router.replace({
        name: 'auth',
        query: {
          status: normalized.code.toLowerCase(),
        },
      })
      busy.value = false
      return
    }

    apiError.value = normalized.message || 'کد تأیید معتبر نیست.'
    busy.value = false
  }
}

// Complete Username function
async function onCompleteUsername() {
  // Reset errors
  phoneError.value = null
  usernameError.value = null
  apiError.value = null

  const value = username.value.trim()

  if (value.length < 3 || value.length > 30) {
    usernameError.value = 'نام کاربری باید بین ۳ تا ۳۰ کاراکتر باشد.'
    return
  }

  busy.value = true

  try {
    await store.completeProfile(value)
    router.replace('/onboarding')
    busy.value = false
  } catch (error: unknown) {
    const normalized = store.normalizeOtpError(error)
    usernameError.value = normalized.message || 'ذخیره نام کاربری ناموفق بود.'
    busy.value = false
  }
}

// Resend Code function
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

// Change Number function
function onChangeNumber() {
  store.changeNumber()
  otpCode.value = ''
  phoneError.value = null
  inviteCodeError.value = null
  step.value = 'phone'
}
</script>

<template>
  <main
    dir="rtl"
    class="flex min-h-dvh items-center justify-center
           bg-zinc-950 px-4 py-10 text-white"
  >
    <div class="w-full max-w-md">

      <!-- Brand -->
      <header class="mb-8 text-center">
        <div
          class="mx-auto mb-4 flex h-14 w-14 items-center
                 justify-center rounded-2xl
                 bg-violet-600/15 text-violet-400"
        >
          <span class="text-2xl">♫</span>
        </div>

        <p class="text-lg font-bold tracking-widest">
          YOUR MUSIC SPACE
        </p>

        <p class="mt-2 text-sm text-zinc-500">
          موسیقی رو به سبک خودت تجربه کن
        </p>
      </header>

      <!-- Auth Card -->
      <section
        class="overflow-hidden rounded-3xl border
               border-zinc-800 bg-zinc-900/80
               p-6 shadow-2xl shadow-black/20 sm:p-8"
      >

        <!-- Progress -->
        <div class="mb-8 flex items-center gap-2">
          <div
            v-for="index in progress.total"
            :key="index"
            class="h-1.5 flex-1 rounded-full transition-colors"
            :class="
              index <= progress.current
                ? 'bg-violet-500'
                : 'bg-zinc-700'
            "
          />
        </div>

        <!-- Step Content -->
        <Transition
          name="auth"
          mode="out-in"
        >

          <PhoneStep
            v-if="step === 'phone'"
            key="phone"
            :error="phoneError"
            :sending="sending"
            :modelValue="phone"
            :apiError="apiError"
            @submit="onSendCode"
          />

          <OTPStep
            v-else-if="step === 'otp'"
            key="otp"
            :error="otpError || apiError"
            :modelValue="otpCode"
            :phone="phone"
            :sending="sending"
            :resend-countdown="resendCountdown"
            :resend-disabled="
              resendCountdown > 0 || resendSending
            "
            @submit="onVerifyCode"
            @resend="onResendCode"
            @change-number="onChangeNumber"
          />

          <UsernameStep
            v-else-if="step === 'username'"
            key="username"
            :error="usernameError"
            :modelValue="username"
            :sending="sending"
            @submit="onCompleteUsername"
          />

        </Transition>

        <!-- General API error -->
        <p
          v-if="apiError && step !== 'phone' && step !== 'otp'"
          role="alert"
          class="mt-4 text-center text-sm text-red-400"
        >
          {{ apiError }}
        </p>

        <!-- Footer -->
        <div
          class="mt-8 border-t border-zinc-800 pt-5
                 text-center"
        >
          <button
            type="button"
            class="text-xs text-zinc-500 transition
                   hover:text-white"
            @click="resetFlow"
          >
            شروع مجدد
          </button>
        </div>

      </section>

      <p class="mt-6 text-center text-xs text-zinc-600">
        تجربه音楽个人托 از اینجا شروع می‌شه.
      </p>

    </div>
  </main>
</template>

<style scoped>
.auth-enter-active,
.auth-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.auth-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.auth-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

@media (prefers-reduced-motion: reduce) {
  .auth-enter-active,
  .auth-leave-active {
    transition: none;
  }
}
</style>