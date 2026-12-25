<template>
  <div dir="rtl" class="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
    <!-- Hero -->
    <section
      class="border-border-subtle bg-surface-1/90 relative overflow-hidden rounded-3xl border p-6 sm:p-8"
    >
      <div
        class="pointer-events-none absolute -top-20 -end-20 h-56 w-56 rounded-full opacity-15 blur-3xl"
        style="background: radial-gradient(circle, #2dd4bf 0%, transparent 70%)"
        aria-hidden="true"
      />
      <div class="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div class="max-w-xl">
          <span
            class="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 px-3 py-1 text-[11px] font-bold text-[#2DD4BF]"
          >
            <LifeBuoy class="h-3.5 w-3.5" aria-hidden="true" />
            مرکز راهنمای MUSE
          </span>
          <h1 class="text-primary mt-3 text-2xl font-black tracking-tight sm:text-3xl">
            چطور می‌توانیم کمکتان کنیم؟
          </h1>
          <p class="text-secondary mt-2 text-sm leading-relaxed">
            پاسخ سوالات رایج، میانبرهای کیبورد، راهنمای همگام‌سازی دستگاه‌ها و تور معرفی سریع
            امکانات در این صفحه قرار دارد.
          </p>
        </div>

        <button
          type="button"
          class="bg-accent text-accent-text hover:opacity-90 inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-xs font-bold transition"
          @click="openTour"
        >
          <Sparkles class="h-4 w-4" aria-hidden="true" />
          شروع تور راهنما
        </button>
      </div>

      <!-- Search -->
      <div class="relative z-10 mt-6">
        <Search
          class="text-tertiary pointer-events-none absolute inset-s-4 top-1/2 h-4 w-4 -translate-y-1/2"
          aria-hidden="true"
        />
        <input
          v-model="query"
          type="search"
          placeholder="جستجو در راهنما، سوالات رایج یا میانبرها..."
          aria-label="جستجو در راهنما"
          class="border-border-default bg-surface-2 text-primary placeholder:text-tertiary focus:border-[#2DD4BF] h-12 w-full rounded-2xl border ps-11 pe-4 text-sm outline-none transition"
        />
      </div>
    </section>

    <!-- Quick Links -->
    <section class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="دسترسی سریع">
      <button
        type="button"
        class="border-border-subtle bg-surface-1 hover:bg-surface-2 flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-start transition"
        @click="openTour"
      >
        <span
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2DD4BF]/12 text-[#2DD4BF]"
        >
          <Compass class="h-5 w-5" aria-hidden="true" />
        </span>
        <div class="min-w-0">
          <h2 class="text-primary text-sm font-bold">تور سریع آشنایی</h2>
          <p class="text-tertiary mt-0.5 text-xs leading-relaxed">
            مرور ۵ قدم اصلی کار با MUSE
          </p>
        </div>
      </button>

      <RouterLink
        to="/reports"
        class="border-border-subtle bg-surface-1 hover:bg-surface-2 flex items-start gap-3 rounded-2xl border p-4 transition"
      >
        <span
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F59E0B]/12 text-[#F59E0B]"
        >
          <FileText class="h-5 w-5" aria-hidden="true" />
        </span>
        <div class="min-w-0">
          <h2 class="text-primary text-sm font-bold">گزارش‌های من</h2>
          <p class="text-tertiary mt-0.5 text-xs leading-relaxed">
            پیگیری باگ‌ها و پیشنهادهای ثبت‌شده
          </p>
        </div>
      </RouterLink>

      <RouterLink
        to="/settings"
        class="border-border-subtle bg-surface-1 hover:bg-surface-2 flex items-start gap-3 rounded-2xl border p-4 transition"
      >
        <span
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/8 text-primary"
        >
          <Settings class="h-5 w-5" aria-hidden="true" />
        </span>
        <div class="min-w-0">
          <h2 class="text-primary text-sm font-bold">تنظیمات حساب</h2>
          <p class="text-tertiary mt-0.5 text-xs leading-relaxed">
            ظاهر، حریم خصوصی و مدیریت نشست‌ها
          </p>
        </div>
      </RouterLink>
    </section>

    <!-- FAQ Section -->
    <section class="mt-8" aria-labelledby="faq-heading">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="faq-heading" class="text-primary text-lg font-extrabold">سوالات متداول</h2>
        <div class="flex flex-wrap gap-1.5" role="tablist" aria-label="دسته‌بندی سوالات">
          <button
            v-for="cat in categories"
            :key="cat.id"
            type="button"
            role="tab"
            :aria-selected="activeCategory === cat.id"
            class="min-h-[34px] cursor-pointer rounded-full px-3 text-xs font-semibold transition"
            :class="
              activeCategory === cat.id
                ? 'bg-[#2DD4BF] text-[#050507]'
                : 'bg-surface-2 text-secondary hover:text-primary'
            "
            @click="activeCategory = cat.id"
          >
            {{ cat.label }}
          </button>
        </div>
      </div>

      <div v-if="filteredFaqs.length > 0" class="space-y-2.5">
        <article
          v-for="item in filteredFaqs"
          :key="item.id"
          class="border-border-subtle bg-surface-1 overflow-hidden rounded-2xl border transition"
        >
          <button
            type="button"
            :aria-expanded="expandedId === item.id"
            class="hover:bg-surface-2/60 flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-start transition"
            @click="toggleFaq(item.id)"
          >
            <span class="text-primary text-sm font-bold">{{ item.question }}</span>
            <ChevronDown
              class="text-tertiary h-4 w-4 shrink-0 transition-transform duration-200"
              :class="{ 'rotate-180 text-[#2DD4BF]': expandedId === item.id }"
              aria-hidden="true"
            />
          </button>
          <div v-if="expandedId === item.id" class="border-border-subtle border-t px-5 py-4">
            <p class="text-secondary text-sm leading-relaxed">{{ item.answer }}</p>
          </div>
        </article>
      </div>

      <div
        v-else
        class="border-border-subtle bg-surface-1 rounded-2xl border px-5 py-10 text-center"
      >
        <p class="text-secondary text-sm font-semibold">نتیجه‌ای برای جستجوی شما پیدا نشد.</p>
        <button
          type="button"
          class="text-[#2DD4BF] mt-2 cursor-pointer text-xs font-bold hover:underline"
          @click="resetFilters"
        >
          پاک کردن فیلترها
        </button>
      </div>
    </section>

    <!-- Cross-device Sync Guide -->
    <section
      class="border-border-subtle bg-surface-1 mt-8 rounded-3xl border p-6"
      aria-labelledby="sync-heading"
    >
      <div class="flex items-start gap-3">
        <span
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2DD4BF]/12 text-[#2DD4BF]"
        >
          <MonitorSpeaker class="h-5 w-5" aria-hidden="true" />
        </span>
        <div class="min-w-0 flex-1">
          <h2 id="sync-heading" class="text-primary text-base font-extrabold">
            راهنمای همگام‌سازی وب و اندروید
          </h2>
          <p class="text-secondary mt-1.5 text-sm leading-relaxed">
            برای کنترل پخش بین نسخه وب و اپلیکیشن اندروید، روی هر دو دستگاه با یک حساب کاربری وارد
            شوید و آیکون دستگاه‌ها را از نوار پخش باز کنید. در حالت وب‌سوکت و رله ابری، انتقال پخش
            و فرمان‌های توقف/ادامه به صورت خودکار ارسال می‌شوند.
          </p>
        </div>
      </div>
    </section>

    <!-- Keyboard Shortcuts -->
    <section class="mt-8" aria-labelledby="shortcuts-heading">
      <div class="mb-4 flex items-center justify-between gap-3">
        <h2 id="shortcuts-heading" class="text-primary text-lg font-extrabold">
          میانبرهای کیبورد (دسکتاپ)
        </h2>
        <span class="text-tertiary text-xs">
          فشار دادن کلید
          <kbd class="border-border-default bg-surface-2 mx-1 rounded border px-1.5 py-0.5 font-mono">?</kbd>
          در هر صفحه
        </span>
      </div>

      <div class="border-border-subtle bg-surface-1 overflow-hidden rounded-2xl border">
        <div
          v-for="(shortcut, idx) in filteredShortcuts"
          :key="shortcut.label"
          class="flex items-center justify-between gap-3 px-5 py-3"
          :class="idx > 0 ? 'border-border-subtle border-t' : ''"
        >
          <span class="text-primary text-xs font-medium sm:text-sm">{{ shortcut.label }}</span>
          <kbd class="flex shrink-0 items-center gap-1" dir="ltr">
            <span
              v-for="(key, kIdx) in shortcut.keys"
              :key="kIdx"
              class="border-border-default bg-surface-2 text-secondary inline-flex min-w-6 items-center justify-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold"
            >
              {{ key }}
            </span>
          </kbd>
        </div>
        <p
          v-if="filteredShortcuts.length === 0"
          class="text-tertiary px-5 py-6 text-center text-xs"
        >
          میانبری مطابق جستجوی شما پیدا نشد.
        </p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import {
  ChevronDown,
  Compass,
  FileText,
  LifeBuoy,
  MonitorSpeaker,
  Search,
  Settings,
  Sparkles,
} from 'lucide-vue-next'
import { computed, ref } from 'vue'

type CategoryId = 'account' | 'all' | 'library' | 'playback' | 'troubleshoot'

interface FaqItem {
  answer: string
  category: Exclude<CategoryId, 'all'>
  id: string
  question: string
}

const query = ref('')
const activeCategory = ref<CategoryId>('all')
const expandedId = ref<null | string>('guest-mode')

const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent)
const modKey = isMac ? '⌘' : 'Ctrl'

const categories: { id: CategoryId; label: string }[] = [
  { id: 'all', label: 'همه' },
  { id: 'playback', label: 'پخش و صدا' },
  { id: 'library', label: 'کتابخانه' },
  { id: 'account', label: 'حساب و دستگاه‌ها' },
  { id: 'troubleshoot', label: 'عیب‌یابی' },
]

const faqs: FaqItem[] = [
  {
    answer:
      'بله. می‌توانید بدون ورود به حساب در حالت مهمان مرور کنید و آهنگ‌ها را پخش نمایید. برای ذخیره پسندها، ساخت پلی‌لیست و همگام‌سازی بین دستگاه‌ها لازم است وارد شوید.',
    category: 'account',
    id: 'guest-mode',
    question: 'آیا می‌توانم بدون ثبت‌نام از MUSE استفاده کنم؟',
  },
  {
    answer:
      'رنگ دکمه‌ها و نوار پیشرفت به صورت خودکار از کاور آهنگ در حال پخش استخراج می‌شود. در صورتی که کاور بارگذاری نشود یا تک‌رنگ باشد، رنگ اصلی انتخابی تم (فیروزه‌ای) نمایش داده می‌شود.',
    category: 'playback',
    id: 'dynamic-color',
    question: 'چرا رنگ کنترل‌های پخش‌کننده با هر آهنگ تغییر می‌کند؟',
  },
  {
    answer:
      'در نسخه وب با فشردن کلیدهای Ctrl+L (یا ⌘+L در مک) و در نسخه موبایل با باز کردن پخش‌کننده تمام‌صفحه، متن هم‌زمان (LRC) خط‌به‌خط نمایش داده می‌شود.',
    category: 'playback',
    id: 'synced-lyrics',
    question: 'چطور متن هم‌زمان آهنگ‌ها را ببینم؟',
  },
  {
    answer:
      'در بخش کتابخانه روی دکمه ساخت پلی‌لیست بزنید. برای همکاری با دوستان، داخل صفحه پلی‌لیست گزینه اشتراک‌گذاری و دعوت همکار را فعال کنید.',
    category: 'library',
    id: 'collab-playlist',
    question: 'چگونه پلی‌لیست اشتراکی بسازم؟',
  },
  {
    answer:
      'از منوی دستگاه‌ها در نوار پخش می‌توانید دستگاه فعال را ببینید و پخش را منتقل کنید. اگر روی اندروید هستید، مطمئن شوید با همان حساب وارد شده‌اید و اپ در پس‌زمینه فعال است.',
    category: 'account',
    id: 'device-sync',
    question: 'چرا دستگاه اندروید من در لیست دستگاه‌ها پاسخ نمی‌دهد؟',
  },
  {
    answer:
      'در اپلیکیشن اندروید، فایل‌های صوتی در حافظه پایدار اپلیکیشن ذخیره می‌شوند تا با به‌روزرسانی نسخه حذف نشوند. برای آزادسازی فضا می‌توانید از تنظیمات برنامه کش را پاک کنید.',
    category: 'troubleshoot',
    id: 'cache-clear',
    question: 'آیا با آپدیت اپ اندروید آهنگ‌های کش‌شده پاک می‌شوند؟',
  },
  {
    answer:
      'اگر با مشکل پخش، کاور ناقص یا خطای اطلاعات روبه‌رو شدید، از بخش «تنظیمات ← پشتیبانی و گزارش‌ها» بازخورد ثبت کنید تا وضعیت آن در صفحه گزارش‌های من قابل پیگیری باشد.',
    category: 'troubleshoot',
    id: 'report-issue',
    question: 'چطور مشکل یا باگ را گزارش دهم؟',
  },
]

const shortcuts = computed(() => [
  { keys: ['Space'], label: 'پخش / توقف' },
  { keys: ['N'], label: 'آهنگ بعدی' },
  { keys: ['P'], label: 'آهنگ قبلی' },
  { keys: ['→', '←'], label: 'جلو / عقب بردن ۵ ثانیه' },
  { keys: ['↑', '↓'], label: 'افزایش / کاهش صدا' },
  { keys: ['M'], label: 'قطع و وصل صدا' },
  { keys: ['S'], label: 'پخش تصادفی (Shuffle)' },
  { keys: ['R'], label: 'حالت تکرار (Repeat)' },
  { keys: [modKey, 'K'], label: 'جستجوی سریع' },
  { keys: [modKey, 'L'], label: 'نمایش متن آهنگ' },
  { keys: ['F'], label: 'پخش‌کننده تمام‌صفحه' },
  { keys: ['Q'], label: 'باز کردن صف پخش' },
  { keys: ['L'], label: 'پسندیدن آهنگ فعلی' },
  { keys: ['?'], label: 'باز کردن پنجره میانبرها' },
])

const filteredFaqs = computed(() => {
  const q = query.value.trim().toLowerCase()
  return faqs.filter((item) => {
    const matchCategory = activeCategory.value === 'all' || item.category === activeCategory.value
    const matchQuery =
      !q || item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)
    return matchCategory && matchQuery
  })
})

const filteredShortcuts = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return shortcuts.value
  return shortcuts.value.filter(
    (s) =>
      s.label.toLowerCase().includes(q) || s.keys.some((k) => k.toLowerCase().includes(q)),
  )
})

function openTour() {
  window.dispatchEvent(new CustomEvent('muse:open-tour'))
}

function resetFilters() {
  query.value = ''
  activeCategory.value = 'all'
}

function toggleFaq(id: string) {
  expandedId.value = expandedId.value === id ? null : id
}
</script>
