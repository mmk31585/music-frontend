<template>
  <div dir="rtl" class="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="محتوای ویژه"
      title="آهنگ‌های ویژه"
      description="کمپین‌های آهنگ ویژه در صفحه اصلی را ایجاد، زمان‌بندی و مدیریت کنید."
    >
      <template #actions>
        <Button
          label="افزودن مورد ویژه"
          icon="pi pi-plus"
          size="small"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
          @click="openCreateDialog"
        />
      </template>
    </AdminSectionHeader>

    <FeaturedList ref="featuredListRef" />
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button'
import { ref } from 'vue'

import AdminSectionHeader from '@/components/admin/AdminSectionHeader.vue'
import FeaturedList from '@/components/admin/FeaturedList.vue'

const featuredListRef = ref<InstanceType<typeof FeaturedList> | null>(null)

function openCreateDialog() {
  featuredListRef.value?.openCreateDialog()
}
</script>
