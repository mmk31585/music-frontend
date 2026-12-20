<script setup lang="ts">
import { computed } from 'vue'

interface UsernameStepEmits {
  (e: 'update:modelValue', value: string): void
  (e: 'submit'): void
}

interface UsernameStepProps {
  error?: null | string
  modelValue: string
  sending?: boolean
}

const props = withDefaults(defineProps<UsernameStepProps>(), {
  error: null,
  sending: false,
})

const emit = defineEmits<UsernameStepEmits>()

const username = computed({
  get: () => props.modelValue,
  set: (value: string) => {
    emit('update:modelValue', value)
  },
})

const isValid = computed(() => {
  const value = username.value.trim()
  return value.length >= 3 && value.length <= 30
})

function submit() {
  if (!isValid.value || props.sending) return
  emit('submit')
}
</script>

<template>
  <form class="flex flex-col items-center gap-6" dir="rtl" @submit.prevent="submit">
    <div class="space-y-2">
      <h1 class="text-2xl font-bold text-white">
        دوست داری بشناسمت؟
      </h1>

      <p class="text-sm leading-6 text-zinc-400">
        یک نام کاربری انتخاب کن تا پروفایلت رو بسازیم.
      </p>
    </div>

    <div class="space-y-2">
      <label
        for="username"
        class="text-sm font-medium text-zinc-300"
      >
        نام کاربری
      </label>

      <input
        id="username"
        v-model="username"
        type="text"
        autocomplete="username"
        maxlength="30"
        placeholder="مثلاً mohammad"
        :disabled="sending"
        :aria-invalid="!!error"
        aria-describedby="username-error"
        class="h-12 w-full rounded-xl border
               border-zinc-800 bg-zinc-950 px-4
               text-left text-white outline-none
               transition focus:border-violet-500
               focus:ring-2 focus:ring-violet-500/20"
      />

      <p
        v-if="error"
        id="username-error"
        role="alert"
        class="text-xs text-red-400"
      >
        {{ error }}
      </p>

      <p class="text-xs text-zinc-500">
        نام کاربری باید بین ۳ تا ۳۰ کاراکتر باشد.
      </p>
    </div>

    <button
      type="submit"
      :disabled="!isValid || sending"
      class="h-12 w-full rounded-xl bg-violet-600
             font-semibold text-white transition
             hover:bg-violet-500
             disabled:cursor-not-allowed disabled:opacity-40"
    >
      {{ sending ? 'در حال ذخیره...' : 'ساخت پروفایل و ادامه' }}
    </button>
  </form>
</template>