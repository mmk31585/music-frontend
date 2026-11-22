<script setup lang="ts">
import { RegisterForm } from '@/components/auth'
import AuthHeroPanel from '@/components/auth/AuthHeroPanel.vue'
</script>

<template>
  <div class="bg-surface-base flex min-h-screen">
    <div class="hidden flex-1 lg:block">
      <AuthHeroPanel />
    </div>
    <div class="flex flex-1 items-center justify-center px-5 py-8">
      <div class="w-full max-w-105">
        <RegisterForm />
      </div>
    </div>
  </div>
</template>
