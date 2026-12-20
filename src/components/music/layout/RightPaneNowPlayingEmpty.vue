<template>
  <div class="glass-panel flex flex-col items-center justify-center gap-3.5 rounded-2xl border border-border-subtle px-6 py-12 text-center">
    <div class="bg-surface-3/80 border-border-subtle flex h-14 w-14 items-center justify-center rounded-2xl border">
      <Music :size="24" class="text-tertiary" aria-hidden="true" />
    </div>
    <div>
      <p class="text-primary text-sm font-bold">آهنگی در حال پخش نیست</p>
      <p class="text-tertiary mt-1 text-xs leading-relaxed">یک آهنگ را برای شروع پخش انتخاب کنید</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Music } from 'lucide-vue-next'
</script>
