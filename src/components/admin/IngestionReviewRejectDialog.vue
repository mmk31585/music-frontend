<template>
  <Dialog
    v-model:visible="localVisible"
    :closable="!rejecting"
    :close-on-escape="!rejecting"
    :dismissable-mask="!rejecting"
    :draggable="false"
    :modal="true"
    :pt="{
      content: { class: 'bg-transparent! px-5! pb-4! pt-0!' },
      footer: { class: 'bg-transparent! border-0! px-5! pb-5! pt-0!' },
      header: { class: 'bg-transparent! border-0! px-5! pb-3! pt-5!' },
      mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
      root: {
        class:
          'glass-elevated! rounded-2xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
      },
    }"
    :style="{ width: 'min(440px, calc(100vw - 2rem))' }"
  >
    <template #header>
      <div class="flex items-center gap-3" dir="rtl">
        <div
          class="bg-danger-subtle border-danger/20 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
        >
          <XCircle aria-hidden="true" class="text-danger h-4.5 w-4.5" />
        </div>
        <h3 class="text-primary text-base font-semibold">رد پیش‌نویس</h3>
      </div>
    </template>

    <div class="space-y-3" dir="rtl">
      <p class="text-secondary text-sm leading-relaxed">
        در صورت نیاز، دلیل رد این پیش‌نویس را بنویسید (اختیاری).
      </p>
      <div>
        <label class="text-tertiary mb-1.5 block text-xs font-medium" for="reject-draft-reason">
          دلیل رد پیش‌نویس
        </label>
        <Textarea
          id="reject-draft-reason"
          v-model="reason"
          :auto-resize="true"
          class="w-full"
          dir="auto"
          placeholder="مثال: کیفیت صدای پایین یا فایل تکراری…"
          rows="3"
        />
      </div>
    </div>

    <template #footer>
      <div class="flex flex-wrap items-center justify-end gap-2.5" dir="rtl">
        <Button
          :disabled="rejecting"
          class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4! motion-reduce:transition-none"
          label="انصراف"
          severity="secondary"
          text
          @click="localVisible = false"
        />
        <Button
          :loading="rejecting"
          class="bg-danger-subtle! text-danger! border-danger/25! hover:bg-danger/20! min-h-11! rounded-xl! border! px-4! motion-reduce:transition-none"
          icon="pi pi-times"
          label="تأیید رد"
          severity="danger"
          @click="emit('confirm', reason)"
        />
      </div>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { XCircle } from 'lucide-vue-next'
import { ref, watch } from 'vue'

const props = defineProps<{
  rejecting: boolean
  visible: boolean
}>()

const emit = defineEmits<{
  confirm: [reason: string]
  'update:visible': [value: boolean]
}>()

const localVisible = ref(false)
const reason = ref('')

watch(
  () => props.visible,
  (v) => {
    localVisible.value = v
    if (v) reason.value = ''
  },
)

watch(localVisible, (v) => {
  emit('update:visible', v)
})
</script>
