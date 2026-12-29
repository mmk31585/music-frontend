<template>
  <nav
    aria-label="مراحل ورود موسیقی"
    class="glass-panel border-border-subtle rounded-2xl border px-3 py-2.5 sm:px-4 sm:py-3"
    dir="rtl"
  >
    <ol class="flex items-center justify-between gap-1 overflow-x-auto sm:gap-2">
      <li
        v-for="(stage, idx) in stages"
        :key="stage.key"
        class="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2.5"
      >
        <div
          :aria-current="activeStage === idx && !allDone ? 'step' : undefined"
          class="flex min-w-0 items-center gap-2"
        >
          <span
            class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold tabular-nums transition-colors duration-200 motion-reduce:transition-none sm:h-8 sm:w-8"
            :class="badgeClass(idx)"
          >
            <Check
              v-if="allDone || idx < activeStage"
              aria-hidden="true"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
            <AlertTriangle
              v-else-if="failed && idx === activeStage"
              aria-hidden="true"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
            <component
              :is="stage.icon"
              v-else
              aria-hidden="true"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
          </span>
          <div class="min-w-0">
            <p
              class="truncate text-[11px] font-semibold sm:text-xs"
              :class="labelClass(idx)"
            >
              {{ stage.label }}
            </p>
            <p class="text-tertiary hidden truncate text-[10px] md:block">
              {{ stage.hint }}
            </p>
          </div>
        </div>
        <div
          v-if="idx < stages.length - 1"
          aria-hidden="true"
          class="mx-1 h-px min-w-3 flex-1 transition-colors duration-200 motion-reduce:transition-none"
          :class="allDone || idx < activeStage ? 'bg-success/50' : 'bg-border-subtle'"
        />
      </li>
    </ol>
  </nav>
</template>

<script setup lang="ts">
import { AlertTriangle, Check, CheckCircle2, CloudUpload, Eye, Sparkles } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    activeStage: number
    allDone?: boolean
    failed?: boolean
  }>(),
  {
    allDone: false,
    failed: false,
  },
)

const stages = [
  { hint: 'دریافت فایل صوتی', icon: CloudUpload, key: 'upload', label: 'آپلود' },
  { hint: 'متادیتا و غنی‌سازی', icon: Sparkles, key: 'extract', label: 'استخراج' },
  { hint: 'تأیید اطلاعات و کاور', icon: Eye, key: 'review', label: 'بررسی' },
  { hint: 'افزودن به کاتالوگ', icon: CheckCircle2, key: 'publish', label: 'انتشار' },
] as const

function badgeClass(idx: number): string {
  if (props.allDone || idx < props.activeStage) {
    return 'bg-success-subtle border-success/40 text-success'
  }
  if (idx === props.activeStage) {
    if (props.failed) return 'bg-danger-subtle border-danger/45 text-danger'
    return 'bg-accent-subtle border-accent/50 text-accent shadow-xs'
  }
  return 'bg-surface-2 border-border-subtle text-tertiary'
}

function labelClass(idx: number): string {
  if (props.allDone || idx < props.activeStage) return 'text-success'
  if (idx === props.activeStage) return props.failed ? 'text-danger' : 'text-primary'
  return 'text-tertiary'
}
</script>
