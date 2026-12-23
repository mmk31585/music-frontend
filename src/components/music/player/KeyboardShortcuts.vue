<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="visible"
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-label="راهنما و میانبرهای کیبورد"
        class="fixed inset-0 z-[300] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        @click.self="visible = false"
        @keydown.escape="visible = false"
      >
        <div
          class="border-border-default bg-surface-1 flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border shadow-2xl"
        >
          <!-- Header -->
          <div class="border-border-subtle flex items-center justify-between border-b px-5 py-4">
            <div class="flex items-center gap-2.5">
              <span class="bg-spotify/15 text-spotify flex h-9 w-9 items-center justify-center rounded-xl">
                <Keyboard class="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <div>
                <h2 class="text-primary text-base font-bold">راهنما و میانبرهای MUSE</h2>
                <p class="text-tertiary text-[11px]">کنترل سریع‌تر موسیقی و آشنایی با قابلیت‌ها</p>
              </div>
            </div>
            <button
              ref="closeBtnRef"
              type="button"
              aria-label="بستن راهنما"
              class="text-secondary hover:bg-surface-2 hover:text-primary flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition"
              @click="visible = false"
            >
              <X class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <!-- Mode tabs -->
          <div class="border-border-subtle px-5 pt-3">
            <div class="bg-surface-2 flex gap-1 rounded-xl p-1">
              <button
                type="button"
                class="flex-1 cursor-pointer rounded-lg py-2 text-xs font-bold transition"
                :class="
                  mode === 'shortcuts'
                    ? 'bg-spotify text-black shadow-sm'
                    : 'text-secondary hover:text-primary'
                "
                @click="mode = 'shortcuts'"
              >
                میانبرهای کیبورد
              </button>
              <button
                type="button"
                class="flex-1 cursor-pointer rounded-lg py-2 text-xs font-bold transition"
                :class="
                  mode === 'tour'
                    ? 'bg-spotify text-black shadow-sm'
                    : 'text-secondary hover:text-primary'
                "
                @click="mode = 'tour'"
              >
                تور سریع راهنما
              </button>
            </div>
          </div>

          <!-- SHORTCUTS TAB -->
          <template v-if="mode === 'shortcuts'">
            <div class="px-5 pt-3 pb-2">
              <div class="relative">
                <Search
                  class="text-tertiary pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  v-model="searchQuery"
                  type="search"
                  placeholder="جستجو در میانبرها..."
                  aria-label="جستجو در میانبرها"
                  class="bg-surface-2 border-border-default text-primary placeholder:text-tertiary focus:border-spotify w-full rounded-xl border py-2 ps-9 pe-3 text-xs outline-none transition"
                />
              </div>
            </div>

            <div class="flex-1 space-y-4 overflow-y-auto px-5 pb-5">
              <section v-for="group in filteredGroups" :key="group.title" class="space-y-1">
                <h3 class="text-tertiary px-2 text-[11px] font-bold">{{ group.title }}</h3>
                <div
                  v-for="shortcut in group.items"
                  :key="shortcut.label"
                  class="hover:bg-surface-2 flex items-center justify-between gap-3 rounded-xl px-3 py-2 transition"
                >
                  <span class="text-primary text-xs font-medium">{{ shortcut.label }}</span>
                  <kbd class="flex shrink-0 items-center gap-1" dir="ltr">
                    <span
                      v-for="(key, i) in shortcut.keys"
                      :key="i"
                      class="border-border-default bg-surface-2 text-secondary inline-flex min-w-6 items-center justify-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold"
                    >
                      {{ key }}
                    </span>
                  </kbd>
                </div>
              </section>

              <p
                v-if="filteredGroups.length === 0"
                class="text-tertiary py-8 text-center text-xs"
              >
                میانبری پیدا نشد.
              </p>
            </div>
          </template>

          <!-- QUICK TOUR TAB -->
          <template v-else>
            <div class="flex flex-1 flex-col justify-between p-5">
              <div class="space-y-4 text-center">
                <div class="flex items-center justify-center gap-1.5" aria-hidden="true">
                  <span
                    v-for="(_, i) in tourSteps"
                    :key="i"
                    class="h-1.5 rounded-full transition-all duration-300"
                    :class="i === tourIndex ? 'bg-spotify w-6' : 'bg-surface-3 w-1.5'"
                  />
                </div>

                <div
                  class="bg-spotify/12 text-spotify mx-auto flex h-16 w-16 items-center justify-center rounded-2xl"
                >
                  <component :is="currentTourStep.icon" class="h-7 w-7" aria-hidden="true" />
                </div>

                <div>
                  <span class="text-tertiary text-[11px] font-semibold">
                    قدم {{ (tourIndex + 1).toLocaleString('fa-IR') }} از
                    {{ tourSteps.length.toLocaleString('fa-IR') }}
                  </span>
                  <h3 class="text-primary mt-1 text-lg font-black">{{ currentTourStep.title }}</h3>
                  <p class="text-secondary mx-auto mt-2 max-w-sm text-sm leading-relaxed">
                    {{ currentTourStep.description }}
                  </p>
                </div>

                <div
                  v-if="currentTourStep.keys"
                  class="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-2)] px-4 py-2"
                  dir="ltr"
                >
                  <span
                    v-for="(k, idx) in currentTourStep.keys"
                    :key="idx"
                    class="text-primary font-mono text-xs font-bold"
                  >
                    {{ k }}
                  </span>
                </div>
              </div>

              <div class="mt-6 flex items-center justify-between gap-2">
                <button
                  type="button"
                  :disabled="tourIndex === 0"
                  class="bg-surface-2 text-secondary hover:text-primary min-h-[40px] cursor-pointer rounded-full px-4 text-xs font-semibold transition disabled:opacity-40"
                  @click="tourIndex--"
                >
                  قبلی
                </button>
                <button
                  v-if="tourIndex < tourSteps.length - 1"
                  type="button"
                  class="bg-spotify hover:bg-spotify-hover min-h-[40px] cursor-pointer rounded-full px-6 text-xs font-bold text-black transition"
                  @click="tourIndex++"
                >
                  بعدی
                </button>
                <button
                  v-else
                  type="button"
                  class="bg-spotify hover:bg-spotify-hover min-h-[40px] cursor-pointer rounded-full px-6 text-xs font-bold text-black transition"
                  @click="visible = false"
                >
                  شروع استفاده
                </button>
              </div>
            </div>
          </template>

          <!-- Footer hint -->
          <div class="border-border-subtle text-tertiary border-t px-5 py-2.5 text-center text-[11px]">
            هر زمان کلید
            <kbd class="bg-surface-2 text-secondary mx-1 rounded px-1.5 py-0.5 font-mono">?</kbd>
            را بزنید تا این راهنما باز شود.
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { Keyboard, MonitorSpeaker, Play, Radio, Search, X } from 'lucide-vue-next'
import { computed, ref, useTemplateRef, watch } from 'vue'

const visible = defineModel<boolean>('visible', { default: false })
const closeBtnRef = useTemplateRef<HTMLButtonElement>('closeBtnRef')

const mode = ref<'shortcuts' | 'tour'>('shortcuts')
const searchQuery = ref('')
const tourIndex = ref(0)

const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent)
const modKey = isMac ? '⌘' : 'Ctrl'

const shortcutGroups = computed(() => [
  {
    items: [
      { keys: ['Space'], label: 'پخش / توقف' },
      { keys: ['N'], label: 'آهنگ بعدی' },
      { keys: ['P'], label: 'آهنگ قبلی' },
      { keys: ['→'], label: 'جلو بردن ۵ ثانیه' },
      { keys: ['←'], label: 'عقب بردن ۵ ثانیه' },
      { keys: ['↑'], label: 'افزایش صدا' },
      { keys: ['↓'], label: 'کاهش صدا' },
      { keys: ['M'], label: 'قطع / وصل صدا' },
      { keys: ['S'], label: 'پخش تصادفی (Shuffle)' },
      { keys: ['R'], label: 'تکرار (Repeat)' },
    ],
    title: 'کنترل پخش',
  },
  {
    items: [
      { keys: [modKey, 'K'], label: 'جستجوی سریع' },
      { keys: [modKey, 'L'], label: 'نمایش / بستن متن آهنگ' },
      { keys: ['F'], label: 'پخش‌کننده تمام‌صفحه' },
      { keys: ['Q'], label: 'باز کردن صف پخش' },
      { keys: ['L'], label: 'پسندیدن آهنگ فعلی' },
    ],
    title: 'پخش‌کننده و ناوبری',
  },
  {
    items: [
      { keys: ['?'], label: 'باز / بسته کردن این راهنما' },
      { keys: ['Esc'], label: 'بستن پنجره یا منو' },
    ],
    title: 'راهنما',
  },
])

const filteredGroups = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return shortcutGroups.value
  return shortcutGroups.value
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (i) =>
          i.label.toLowerCase().includes(q) ||
          i.keys.some((k) => k.toLowerCase().includes(q)),
      ),
    }))
    .filter((g) => g.items.length > 0)
})

const tourSteps = computed(() => [
  {
    description: 'با زدن کلید Space در هر جای اپ می‌توانید پخش موسیقی را متوقف یا ادامه دهید.',
    icon: Play,
    keys: ['Space'],
    title: 'کنترل سریع پخش',
  },
  {
    description: 'با ترکیب کلیدهای جستجو، هر آهنگ، هنرمند یا آلبومی را بدون ماوس پیدا کنید.',
    icon: Search,
    keys: [modKey, 'K'],
    title: 'جستجوی فوری کاتالوگ',
  },
  {
    description: 'از آیکون دستگاه در نوار پخش می‌توانید بین دستگاه‌های آنلاین جابه‌جا شوید.',
    icon: MonitorSpeaker,
    keys: null,
    title: 'پخش روی چند دستگاه',
  },
  {
    description: 'در بخش MUSE Party یک جلسه بسازید و با دوستانتان هم‌زمان موسیقی گوش دهید.',
    icon: Radio,
    keys: null,
    title: 'شنیدن گروهی (Party)',
  },
])

const currentTourStep = computed(() => tourSteps.value[tourIndex.value] ?? tourSteps.value[0]!)

watch(visible, (val) => {
  if (val) {
    tourIndex.value = 0
    requestAnimationFrame(() => closeBtnRef.value?.focus())
  } else {
    searchQuery.value = ''
  }
})
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
