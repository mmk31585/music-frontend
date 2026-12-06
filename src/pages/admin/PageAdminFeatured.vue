<template>
  <div class="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="Featured"
      title="Featured Tracks"
      description="Manage featured track campaigns on the home page."
    >
      <template #actions>
        <Button
          label="{{ $t('featured.create_new') }}"
          icon="pi pi-plus"
          size="small"
          class="rounded-xl! bg-emerald-500! text-black! hover:bg-emerald-400!"
          @click="openCreateDialog"
        />
      </template>
    </AdminSectionHeader>

    <FeaturedList />
  </div>
</template>

<script setup lang="ts">
import { Button } from 'primevue/button'

import AdminSectionHeader from '@/components/admin/AdminSectionHeader.vue'
import FeaturedList from '@/components/admin/FeaturedList.vue'

function openCreateDialog() {
  // FeaturedList handles opening the form dialog internally
}
</script>
