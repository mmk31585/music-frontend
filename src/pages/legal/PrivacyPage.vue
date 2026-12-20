<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

function goBack() {
  const state = window.history.state as null | { back?: unknown }
  const hasInternalBack = typeof state?.back === 'string' && state.back.length > 0

  if (window.history.length > 1 && (hasInternalBack || hasSameOriginReferrer())) {
    router.back()
    return
  }
  router.push({ name: 'auth' })
}

function hasSameOriginReferrer(): boolean {
  if (!document.referrer) return false
  try {
    return new URL(document.referrer).origin === window.location.origin
  } catch {
    return false
  }
}

const sections = [
  {
    body: 'شماره موبایل شما صرفاً برای ورود با کد یک‌بارمصرف (OTP) و امنیت حساب استفاده می‌شود و هرگز در اختیار اشخاص ثالث قرار نمی‌گیرد.',
    title: 'شماره موبایل و احراز هویت',
  },
  {
    body: 'نام کاربری تنها هویت نمایشی شما در MUSE است. تاریخچه پخش و تنظیمات شخصی شما خصوصی باقی می‌ماند.',
    title: 'حریم خصوصی و داده‌ها',
  },
  {
    body: 'مسئولیت آثار بارگذاری‌شده بر عهده کاربر است. رعایت حقوق آثار و احترام به سایر کاربران در فضاهای عمومی الزامی است.',
    title: 'قوانین استفاده و محتوا',
  },
  {
    body: 'تمام نشست‌های فعال شما رمزنگاری‌شده هستند و هر زمان می‌توانید از بخش دستگاه‌های متصل دسترسی دستگاه‌ها را لغو کنید.',
    title: 'امنیت و کنترل حساب',
  },
]
</script>

<template>
  <main
    dir="rtl"
    class="privacy-page relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-12"
  >
    <div class="privacy-ambient" aria-hidden="true" />

    <div class="relative z-10 w-full max-w-lg">
      <header class="mb-8 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="privacy-brand-mark" aria-hidden="true">♫</div>
          <div>
            <h1 class="text-base font-bold tracking-tight">
              حریم خصوصی و قوانین
            </h1>
            <p class="text-xs privacy-muted">MUSE</p>
          </div>
        </div>

        <button
          type="button"
          class="privacy-back rounded-xl px-3.5 py-2 text-xs font-medium transition-opacity hover:opacity-80"
          @click="goBack"
        >
          بازگشت
        </button>
      </header>

      <section class="privacy-card rounded-3xl p-6 sm:p-8">
        <ul class="space-y-6">
          <li
            v-for="item in sections"
            :key="item.title"
            class="privacy-item space-y-1.5 border-b pb-5 last:border-b-0 last:pb-0"
          >
            <h2 class="text-sm font-semibold">
              {{ item.title }}
            </h2>
            <p class="text-xs leading-6 privacy-muted">
              {{ item.body }}
            </p>
          </li>
        </ul>
      </section>
    </div>
  </main>
</template>

<style scoped>
.privacy-page {
  background: var(--c-background, var(--p-surface-950));
  color: var(--c-on-surface, var(--p-surface-0));
}

.privacy-ambient {
  position: absolute;
  inset: -20%;
  pointer-events: none;
  background: radial-gradient(
    circle at 50% 25%,
    color-mix(in srgb, var(--c-primary, #8b5cf6) 12%, transparent),
    transparent 55%
  );
}

.privacy-card {
  background: color-mix(in srgb, var(--c-surface, var(--p-surface-900)) 92%, transparent);
  backdrop-filter: blur(16px);
  border: 1px solid var(--c-border, var(--p-surface-800));
  box-shadow: var(--shadow-card, 0 24px 64px rgb(0 0 0 / 28%));
}

.privacy-brand-mark {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 12px;
  background: var(--c-primary-container, var(--p-primary-100));
  color: var(--c-primary, var(--p-primary-500));
  font-size: 18px;
}

.privacy-back {
  background: var(--c-surface-container, var(--p-surface-800));
  border: 1px solid var(--c-border, var(--p-surface-700));
  color: var(--c-on-surface, var(--p-surface-0));
}

.privacy-item {
  border-color: var(--c-border, var(--p-surface-800));
}

.privacy-muted {
  color: var(--c-text-muted, var(--p-surface-400));
}
</style>
