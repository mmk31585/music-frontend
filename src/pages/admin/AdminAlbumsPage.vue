<template>
  <div dir="rtl" class="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="کاتالوگ"
      title="آلبوم‌ها"
      description="آلبوم‌های کاتالوگ را ایجاد، ویرایش و مدیریت کنید."
    />

    <AdminAlbumsCard />
  </div>
</template>

<script setup lang="ts">
import AdminAlbumsCard from '@/components/admin/AdminAlbumsCard.vue'
import AdminSectionHeader from '@/components/admin/AdminSectionHeader.vue'
</script>
