<template>
  <Dialog
    v-model:visible="dialogVisible"
    modal
    :closable="!submitting"
    :draggable="false"
    :style="{ maxWidth: '28rem', width: 'calc(100vw - 2rem)' }"
    :pt="dialogPt"
    @hide="onDialogHide"
  >
    <template #header>
      <div dir="rtl" class="flex items-center gap-3">
        <div
          class="bg-accent-subtle text-accent border-accent/25 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
        >
          <Smartphone aria-hidden="true" class="h-5 w-5" />
        </div>
        <div class="min-w-0">
          <h3 class="text-primary text-base font-bold">تغییر شماره موبایل</h3>
          <p class="text-tertiary text-xs">
            مرحله {{ toPersianDigits(step) }} از {{ toPersianDigits(3) }}
          </p>
        </div>
      </div>
    </template>

    <div dir="rtl" class="space-y-5 py-1">
      <!-- Step indicator -->
      <div class="flex items-center gap-2" aria-hidden="true">
        <span
          v-for="s in 3"
          :key="s"
          class="h-1.5 flex-1 rounded-full transition-colors"
          :class="s <= step ? 'bg-accent' : 'bg-surface-hover'"
        />
      </div>

      <!-- Step 1: Enter new phone -->
      <form v-if="step === 1" class="space-y-4" @submit.prevent="handleStart">
        <div
          v-if="currentPhone"
          class="border-border-subtle bg-surface-2/70 rounded-2xl border px-4 py-3"
        >
          <p class="text-tertiary text-xs">شماره فعلی</p>
          <p class="text-primary mt-0.5 text-sm font-semibold tabular-nums" dir="ltr" style="text-align: start">
            {{ currentPhone }}
          </p>
        </div>

        <div>
          <label for="phone-change-new-phone" class="text-secondary mb-1.5 block text-xs font-semibold">
            شماره موبایل جدید
          </label>
          <input
            id="phone-change-new-phone"
            v-model="newPhone"
            type="tel"
            inputmode="numeric"
            dir="ltr"
            autocomplete="tel"
            placeholder="09123456789"
            class="border-border-default bg-surface-2 text-primary placeholder:text-muted focus:border-accent min-h-11 w-full rounded-xl border px-4 py-2.5 text-start text-sm tabular-nums outline-none transition focus:ring-2 focus:ring-accent/20"
          />
          <p class="text-tertiary mt-1.5 text-xs leading-relaxed">
            برای امنیت حساب، ابتدا یک کد تأیید به شماره فعلی و سپس به شماره جدید ارسال می‌شود.
          </p>
        </div>

        <p
          v-if="errorMsg"
          role="alert"
          class="bg-danger-subtle text-danger border-danger/25 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
        >
          {{ errorMsg }}
        </p>

        <div class="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            :disabled="submitting"
            class="border-border-subtle bg-surface-hover text-secondary hover:text-primary min-h-11 rounded-full border px-5 text-xs font-semibold transition disabled:opacity-50"
            @click="handleCancel"
          >
            انصراف
          </button>
          <button
            type="submit"
            :disabled="submitting || !newPhone.trim()"
            class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold transition disabled:opacity-50"
          >
            <LoaderCircle v-if="submitting" aria-hidden="true" class="h-4 w-4 animate-spin" />
            <span>{{ submitting ? 'در حال ارسال...' : 'ارسال کد تأیید' }}</span>
          </button>
        </div>
      </form>

      <!-- Step 2: Verify current phone OTP -->
      <form v-else-if="step === 2" class="space-y-4" @submit.prevent="handleVerifyCurrent">
        <div class="border-border-subtle bg-surface-2/70 flex items-center gap-2.5 rounded-2xl border px-4 py-3">
          <ShieldCheck aria-hidden="true" class="text-accent h-5 w-5 shrink-0" />
          <p class="text-secondary text-xs leading-relaxed">
            کد ۶ رقمی ارسال‌شده به شماره فعلی
            <span class="text-primary font-semibold tabular-nums" dir="ltr">
              {{ currentPhoneMasked || currentPhone || 'ثبت‌شده' }}
            </span>
            را وارد کنید.
          </p>
        </div>

        <div>
          <label for="phone-change-current-otp" class="text-secondary mb-1.5 block text-xs font-semibold">
            کد تأیید شماره فعلی
          </label>
          <input
            id="phone-change-current-otp"
            v-model="currentOtp"
            type="text"
            inputmode="numeric"
            autocomplete="one-time-code"
            maxlength="6"
            dir="ltr"
            placeholder="••••••"
            class="border-border-default bg-surface-2 text-primary placeholder:text-muted focus:border-accent min-h-12 w-full rounded-xl border px-4 py-2.5 text-center text-lg font-bold tracking-[0.5em] tabular-nums outline-none transition focus:ring-2 focus:ring-accent/20"
            @input="currentOtp = cleanOtp(currentOtp)"
          />
          <div class="mt-2 flex items-center justify-between text-xs">
            <span class="text-tertiary tabular-nums">
              {{
                countdown > 0
                  ? `اعتبار کد: ${formatTimePersian(countdown)}`
                  : 'زمان اعتبار کد به پایان رسیده است.'
              }}
            </span>
            <button
              type="button"
              :disabled="submitting"
              class="text-accent hover:text-accent-hover font-semibold transition hover:underline disabled:opacity-50"
              @click="step = 1; errorMsg = ''"
            >
              تغییر شماره جدید
            </button>
          </div>
        </div>

        <p
          v-if="errorMsg"
          role="alert"
          class="bg-danger-subtle text-danger border-danger/25 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
        >
          {{ errorMsg }}
        </p>

        <div class="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            :disabled="submitting"
            class="border-border-subtle bg-surface-hover text-secondary hover:text-primary min-h-11 rounded-full border px-5 text-xs font-semibold transition disabled:opacity-50"
            @click="handleCancel"
          >
            لغو فرایند
          </button>
          <button
            type="submit"
            :disabled="submitting || currentOtp.length < 4"
            class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold transition disabled:opacity-50"
          >
            <LoaderCircle v-if="submitting" aria-hidden="true" class="h-4 w-4 animate-spin" />
            <span>{{ submitting ? 'در حال بررسی...' : 'تأیید و ادامه' }}</span>
          </button>
        </div>
      </form>

      <!-- Step 3: Verify new phone OTP -->
      <form v-else class="space-y-4" @submit.prevent="handleVerifyNew">
        <div class="border-border-subtle bg-surface-2/70 flex items-center gap-2.5 rounded-2xl border px-4 py-3">
          <CheckCircle2 aria-hidden="true" class="text-success h-5 w-5 shrink-0" />
          <p class="text-secondary text-xs leading-relaxed">
            شماره فعلی تأیید شد. اکنون کد ۶ رقمی ارسال‌شده به شماره جدید
            <span class="text-primary font-semibold tabular-nums" dir="ltr">
              {{ newPhoneMasked || normalizePhone(newPhone) }}
            </span>
            را وارد کنید.
          </p>
        </div>

        <div>
          <label for="phone-change-new-otp" class="text-secondary mb-1.5 block text-xs font-semibold">
            کد تأیید شماره جدید
          </label>
          <input
            id="phone-change-new-otp"
            v-model="newOtp"
            type="text"
            inputmode="numeric"
            autocomplete="one-time-code"
            maxlength="6"
            dir="ltr"
            placeholder="••••••"
            class="border-border-default bg-surface-2 text-primary placeholder:text-muted focus:border-accent min-h-12 w-full rounded-xl border px-4 py-2.5 text-center text-lg font-bold tracking-[0.5em] tabular-nums outline-none transition focus:ring-2 focus:ring-accent/20"
            @input="newOtp = cleanOtp(newOtp)"
          />
          <p class="text-tertiary mt-2 text-xs tabular-nums">
            {{
              countdown > 0
                ? `اعتبار کد: ${formatTimePersian(countdown)}`
                : 'زمان اعتبار کد به پایان رسیده است.'
            }}
          </p>
        </div>

        <p
          v-if="errorMsg"
          role="alert"
          class="bg-danger-subtle text-danger border-danger/25 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
        >
          {{ errorMsg }}
        </p>

        <div class="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            :disabled="submitting"
            class="border-border-subtle bg-surface-hover text-secondary hover:text-primary min-h-11 rounded-full border px-5 text-xs font-semibold transition disabled:opacity-50"
            @click="handleCancel"
          >
            لغو فرایند
          </button>
          <button
            type="submit"
            :disabled="submitting || newOtp.length < 4"
            class="bg-accent text-accent-text hover:bg-accent-hover inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold transition disabled:opacity-50"
          >
            <LoaderCircle v-if="submitting" aria-hidden="true" class="h-4 w-4 animate-spin" />
            <span>{{ submitting ? 'در حال ثبت...' : 'تأیید و تغییر شماره' }}</span>
          </button>
        </div>
      </form>
    </div>
  </Dialog>
</template>

<script setup lang="ts">
import { CheckCircle2, LoaderCircle, ShieldCheck, Smartphone } from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import { useAppToast } from '@/composables/useAppToast'
import { useAuthApi } from '@/services/api/auth'
import { useUserAuthStore } from '@/stores'
import {
  formatTimePersian,
  isValidIranianMobile,
  normalizePhone,
  toEnglishDigits,
  toPersianDigits,
} from '@/utils/persian'

const props = defineProps<{
  currentPhone?: null | string
  visible: boolean
}>()

const emit = defineEmits<{
  changed: [phone: string]
  'update:visible': [value: boolean]
}>()

const authApi = useAuthApi()
const authStore = useUserAuthStore()
const toast = useAppToast()

const dialogPt = {
  content: { class: 'bg-transparent! px-5! pb-5! pt-2!' },
  header: { class: 'bg-transparent! border-b! border-border-subtle! px-5! py-4!' },
  mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
  root: {
    class:
      'glass-elevated! rounded-3xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
  },
}

const dialogVisible = computed({
  get: () => props.visible,
  set: (v) => emit('update:visible', v),
})

const step = ref<1 | 2 | 3>(1)
const newPhone = ref('')
const currentOtp = ref('')
const newOtp = ref('')
const requestId = ref('')
const currentPhoneMasked = ref('')
const newPhoneMasked = ref('')
const submitting = ref(false)
const errorMsg = ref('')
const hasPendingRequest = ref(false)
const countdown = ref(0)

let timer: null | ReturnType<typeof setInterval> = null

function cleanOtp(value: string): string {
  return toEnglishDigits(value).replace(/\D/g, '').slice(0, 6)
}

function extractErrorMessage(err: unknown, fallback: string): string {
  const e = err as { message?: string; response?: { data?: { error?: string; message?: string } } }
  return e?.response?.data?.message || e?.response?.data?.error || e?.message || fallback
}

async function handleCancel() {
  if (hasPendingRequest.value) {
    try {
      await authApi.cancelPhoneChange()
    } catch {
      // Ignore cancel cleanup failures on close
    }
    hasPendingRequest.value = false
  }
  dialogVisible.value = false
}

async function handleStart() {
  errorMsg.value = ''
  const normalized = normalizePhone(newPhone.value)
  if (!isValidIranianMobile(normalized)) {
    errorMsg.value = 'لطفاً یک شماره موبایل معتبر ایرانی (مثل 09123456789) وارد کنید.'
    return
  }
  if (props.currentPhone && normalizePhone(props.currentPhone) === normalized) {
    errorMsg.value = 'شماره جدید نمی‌تواند با شماره فعلی یکسان باشد.'
    return
  }

  submitting.value = true
  try {
    const res = await authApi.startPhoneChange({ newPhone: normalized })
    requestId.value = res.requestId
    currentPhoneMasked.value = res.currentPhoneMasked ?? ''
    newPhoneMasked.value = res.newPhoneMasked ?? normalized
    hasPendingRequest.value = true
    currentOtp.value = ''
    step.value = 2
    startTimer(res.expiresIn || 120)
    toast.info('کد تأیید به شماره فعلی شما ارسال شد.', 'ارسال کد')
  } catch (err) {
    errorMsg.value = extractErrorMessage(err, 'شروع فرایند تغییر شماره انجام نشد. دوباره تلاش کنید.')
  } finally {
    submitting.value = false
  }
}

async function handleVerifyCurrent() {
  errorMsg.value = ''
  const code = cleanOtp(currentOtp.value)
  if (code.length < 4) {
    errorMsg.value = 'کد تأیید را به‌طور کامل وارد کنید.'
    return
  }

  submitting.value = true
  try {
    const res = await authApi.verifyCurrentPhone({
      code,
      requestId: requestId.value || undefined,
    })
    if (res.requestId) requestId.value = res.requestId
    if (res.newPhoneMasked) newPhoneMasked.value = res.newPhoneMasked
    newOtp.value = ''
    step.value = 3
    startTimer(res.expiresIn || 120)
    toast.info('کد تأیید به شماره جدید شما ارسال شد.', 'مرحله نهایی')
  } catch (err) {
    errorMsg.value = extractErrorMessage(err, 'کد واردشده نامعتبر یا منقضی است.')
  } finally {
    submitting.value = false
  }
}

async function handleVerifyNew() {
  errorMsg.value = ''
  const code = cleanOtp(newOtp.value)
  if (code.length < 4) {
    errorMsg.value = 'کد تأیید شماره جدید را وارد کنید.'
    return
  }

  submitting.value = true
  try {
    const res = await authApi.verifyNewPhone({
      code,
      requestId: requestId.value || undefined,
    })
    const finalPhone = res.phone || normalizePhone(newPhone.value)
    hasPendingRequest.value = false
    stopTimer()
    await authStore.me().catch(() => null)
    toast.success('شماره موبایل شما با موفقیت تغییر کرد.', 'موفق')
    emit('changed', finalPhone)
    dialogVisible.value = false
  } catch (err) {
    errorMsg.value = extractErrorMessage(err, 'تأیید شماره جدید انجام نشد. دوباره تلاش کنید.')
  } finally {
    submitting.value = false
  }
}

function onDialogHide() {
  if (hasPendingRequest.value) {
    void authApi.cancelPhoneChange().catch(() => undefined)
  }
  resetState()
}

function resetState() {
  stopTimer()
  step.value = 1
  newPhone.value = ''
  currentOtp.value = ''
  newOtp.value = ''
  requestId.value = ''
  currentPhoneMasked.value = ''
  newPhoneMasked.value = ''
  errorMsg.value = ''
  hasPendingRequest.value = false
  countdown.value = 0
}

function startTimer(seconds: number) {
  stopTimer()
  countdown.value = Math.max(0, Math.floor(seconds))
  if (countdown.value <= 0) return
  timer = setInterval(() => {
    countdown.value = Math.max(0, countdown.value - 1)
    if (countdown.value === 0) stopTimer()
  }, 1000)
}

function stopTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

watch(
  () => props.visible,
  (isOpen) => {
    if (isOpen) {
      resetState()
    } else {
      stopTimer()
    }
  },
)

onBeforeUnmount(() => {
  stopTimer()
})
</script>
