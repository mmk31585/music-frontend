<template>
  <Dialog
    v-model:visible="isOpen"
    modal
    :closable="!isDeleting"
    :close-on-escape="!isDeleting"
    :dismissable-mask="!isDeleting"
    :draggable="false"
    :style="{ width: 'min(420px, calc(100vw - 2rem))' }"
    :pt="{
      content: { class: 'bg-transparent! pt-0! px-5! pb-4!' },
      footer: { class: 'bg-transparent! border-0! px-5! pb-5! pt-0!' },
      header: { class: 'bg-transparent! border-0! px-5! pt-5! pb-3!' },
      mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
      root: {
        class:
          'glass-elevated! rounded-2xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
      },
    }"
  >
    <template #header>
      <div class="flex items-center gap-3" dir="rtl">
        <div
          class="bg-danger-subtle border-danger/20 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
        >
          <Trash2 aria-hidden="true" class="text-danger h-4.5 w-4.5" />
        </div>
        <div class="min-w-0">
          <h3 class="text-primary truncate text-base font-semibold">{{ title }}</h3>
        </div>
      </div>
    </template>

    <p class="text-secondary mt-1 text-sm leading-relaxed" dir="rtl">
      <slot>
        <template v-if="description">{{ description }}</template>
        <template v-else-if="itemName">
          آیا از حذف
          <span class="text-primary font-medium">«{{ itemName }}»</span>
          مطمئن هستید؟ این عمل قابل بازگشت نیست.
        </template>
        <template v-else>
          آیا از حذف این مورد مطمئن هستید؟ این عمل قابل بازگشت نیست.
        </template>
      </slot>
    </p>

    <template #footer>
      <div class="flex items-center justify-end gap-2.5" dir="rtl">
        <Button
          :label="cancelLabel"
          text
          :disabled="isDeleting"
          class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4!"
          @click="handleCancel"
        />
        <Button
          :label="confirmLabel"
          icon="pi pi-trash"
          :loading="isDeleting"
          severity="danger"
          class="bg-danger-subtle! text-danger! border-danger/25! hover:bg-danger/20! min-h-11! rounded-xl! border! px-4!"
          :aria-label="confirmLabel"
          @click="$emit('confirm')"
        />
      </div>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { Trash2 } from 'lucide-vue-next'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    cancelLabel?: string
    confirmLabel?: string
    deleting?: boolean
    description?: string
    itemName?: string
    loading?: boolean
    title?: string
  }>(),
  {
    cancelLabel: 'انصراف',
    confirmLabel: 'حذف',
    deleting: false,
    description: '',
    itemName: '',
    loading: false,
    title: 'تأیید حذف',
  },
)

const emit = defineEmits<{
  cancel: []
  confirm: []
}>()

const model = defineModel<boolean>({ default: false })
const visibleProp = defineModel<boolean | undefined>('visible', { default: undefined })

const isDeleting = computed(() => Boolean(props.deleting || props.loading))

const isOpen = computed({
  get: () => visibleProp.value ?? model.value,
  set: (value: boolean) => {
    if (visibleProp.value !== undefined) {
      visibleProp.value = value
    } else {
      model.value = value
    }
  },
})

function handleCancel() {
  isOpen.value = false
  emit('cancel')
}
</script>
