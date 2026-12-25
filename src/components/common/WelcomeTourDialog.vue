<template>
  <Teleport to="body">
    <Transition name="tour-fade">
      <div
        v-if="visible"
        dir="rtl"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        class="fixed inset-0 z-[320] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        @click.self="finishTour"
        @keydown.escape="finishTour"
      >
        <div
          class="tour-dialog border-border-default bg-surface-1 relative flex w-full max-w-md flex-col overflow-hidden rounded-3xl border shadow-2xl"
        >
          <!-- Top bar: progress & skip -->
          <div class="flex items-center justify-between px-5 pt-4">
            <div class="flex items-center gap-1.5" aria-hidden="true">
              <span
                v-for="(_, i) in steps"
                :key="i"
                class="h-1.5 rounded-full transition-all duration-300"
                :class="i === stepIndex ? 'bg-accent w-6' : 'bg-surface-3 w-1.5'"
              />
            </div>
            <button
              ref="skipBtnRef"
              type="button"
              class="text-tertiary hover:text-primary hover:bg-surface-2 min-h-[36px] cursor-pointer rounded-full px-3 text-xs font-medium transition"
              @click="finishTour"
            >
              رد شدن
            </button>
          </div>

          <!-- Content -->
          <div class="px-6 pt-5 pb-6 text-center">
            <Transition name="tour-step" mode="out-in">
              <div :key="stepIndex" class="flex flex-col items-center">
                <div
                  class="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/8"
                  :class="currentStep.iconBg"
                >
                  <component
                    :is="currentStep.icon"
                    class="h-7 w-7"
                    :class="currentStep.iconColor"
                    aria-hidden="true"
                  />
                </div>

                <span class="text-tertiary text-[11px] font-semibold">
                  قدم {{ (stepIndex + 1).toLocaleString('fa-IR') }} از
                  {{ steps.length.toLocaleString('fa-IR') }}
                </span>

                <h2 :id="titleId" class="text-primary mt-1.5 text-xl font-black tracking-tight">
                  {{ currentStep.title }}
                </h2>

                <p class="text-secondary mt-2.5 max-w-sm text-sm leading-relaxed">
                  {{ currentStep.description }}
                </p>

                <div
                  v-if="currentStep.hint"
                  class="border-border-subtle bg-surface-2/80 text-secondary mt-4 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium"
                >
                  <span class="bg-accent h-1.5 w-1.5 rounded-full" aria-hidden="true" />
                  <span>{{ currentStep.hint }}</span>
                </div>
              </div>
            </Transition>
          </div>

          <!-- Footer actions -->
          <div class="border-border-subtle flex items-center justify-between gap-2 border-t px-5 py-4">
            <button
              type="button"
              :disabled="stepIndex === 0"
              class="bg-surface-2 text-secondary hover:text-primary min-h-[42px] cursor-pointer rounded-full px-4 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40"
              @click="prevStep"
            >
              قبلی
            </button>

            <div class="flex items-center gap-2">
              <RouterLink
                v-if="stepIndex === steps.length - 1"
                to="/help"
                class="text-secondary hover:text-primary hover:bg-surface-2 inline-flex min-h-[42px] items-center rounded-full px-3.5 text-xs font-semibold transition"
                @click="finishTour"
              >
                راهنمای کامل
              </RouterLink>

              <button
                v-if="stepIndex < steps.length - 1"
                type="button"
                class="bg-accent text-accent-text hover:opacity-90 min-h-[42px] cursor-pointer rounded-full px-6 text-xs font-bold transition"
                @click="nextStep"
              >
                بعدی
              </button>
              <button
                v-else
                type="button"
                class="bg-accent text-accent-text hover:opacity-90 min-h-[42px] cursor-pointer rounded-full px-6 text-xs font-bold transition"
                @click="finishTour"
              >
                شروع کنیم
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { Compass, Headphones, Library, MonitorSpeaker, Search } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, useId, useTemplateRef, watch } from 'vue'

const TOUR_STORAGE_KEY = 'muse_has_seen_tour_v1'

const visible = ref(false)
const stepIndex = ref(0)
const skipBtnRef = useTemplateRef<HTMLButtonElement>('skipBtnRef')
const titleId = useId()

const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent)
const modKey = isMac ? '⌘' : 'Ctrl'

const steps = computed(() => [
  {
    description:
      'صفحه خانه با پیشنهادهای هوشمند، ترندهای روز و قفسه‌های شخصی‌سازی‌شده همیشه با سلیقه شنیداری شما هماهنگ می‌شود.',
    hint: 'می‌توانید بدون ورود هم به صورت مهمان گوش دهید',
    icon: Compass,
    iconBg: 'bg-[#2DD4BF]/12',
    iconColor: 'text-[#2DD4BF]',
    title: 'به MUSE خوش آمدید',
  },
  {
    description:
      'آهنگ، هنرمند، آلبوم یا حال‌وهوای مورد علاقه‌تان را به فارسی یا انگلیسی جستجو کنید و به سرعت به صفحه اختصاصی آن‌ها بروید.',
    hint: `میانبر جستجوی سریع: ${modKey} + K`,
    icon: Search,
    iconBg: 'bg-[#F59E0B]/12',
    iconColor: 'text-[#F59E0B]',
    title: 'جستجو و کاوش هوشمند',
  },
  {
    description:
      'رنگ کنترل‌های پخش‌کننده با کاور آهنگ هماهنگ می‌شود. متن هم‌زمان (LRC) را ببینید و با زدن کلید F وارد نمای تمام‌صفحه شوید.',
    hint: 'کلید Space پخش و توقف، کلید ? راهنمای میانبرها',
    icon: Headphones,
    iconBg: 'bg-[#2DD4BF]/12',
    iconColor: 'text-[#2DD4BF]',
    title: 'تجربه پخش اختصاصی',
  },
  {
    description:
      'آهنگ‌های محبوب را ذخیره کنید، پلی‌لیست بسازید و با دوستانتان به صورت اشتراکی مدیریت کنید.',
    hint: 'دسترسی سریع از نوار کتابخانه',
    icon: Library,
    iconBg: 'bg-[#F59E0B]/12',
    iconColor: 'text-[#F59E0B]',
    title: 'کتابخانه و پلی‌لیست‌ها',
  },
  {
    description:
      'پخش را بین وب و اپلیکیشن اندروید منتقل کنید یا یک جلسه Listening Party بسازید و هم‌زمان با دوستان بشنوید.',
    hint: 'آیکون دستگاه‌ها در نوار پخش پایین',
    icon: MonitorSpeaker,
    iconBg: 'bg-[#2DD4BF]/12',
    iconColor: 'text-[#2DD4BF]',
    title: 'همگام‌سازی و شنیدن گروهی',
  },
])

const currentStep = computed(() => steps.value[stepIndex.value] ?? steps.value[0]!)

function openTour() {
  stepIndex.value = 0
  visible.value = true
}

function nextStep() {
  if (stepIndex.value < steps.value.length - 1) {
    stepIndex.value++
  }
}

function prevStep() {
  if (stepIndex.value > 0) {
    stepIndex.value--
  }
}

function finishTour() {
  visible.value = false
  try {
    localStorage.setItem(TOUR_STORAGE_KEY, 'true')
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function onOpenTourEvent() {
  openTour()
}

let autoOpenTimer: null | ReturnType<typeof setTimeout> = null

onMounted(() => {
  window.addEventListener('muse:open-tour', onOpenTourEvent)
  try {
    if (localStorage.getItem(TOUR_STORAGE_KEY) !== 'true') {
      autoOpenTimer = setTimeout(() => {
        openTour()
      }, 900)
    }
  } catch {
    // Ignore storage errors
  }
})

onUnmounted(() => {
  window.removeEventListener('muse:open-tour', onOpenTourEvent)
  if (autoOpenTimer) clearTimeout(autoOpenTimer)
})

watch(visible, (val) => {
  if (val) {
    requestAnimationFrame(() => skipBtnRef.value?.focus())
  }
})
</script>

<style scoped>
.tour-dialog {
  background: var(--surface-1, #0e0f14);
}

.tour-fade-enter-active,
.tour-fade-leave-active {
  transition: opacity 0.22s ease;
}
.tour-fade-enter-from,
.tour-fade-leave-to {
  opacity: 0;
}

.tour-step-enter-active,
.tour-step-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}
.tour-step-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.tour-step-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
