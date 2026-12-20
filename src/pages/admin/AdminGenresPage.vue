<template>
  <div dir="rtl" class="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="کاتالوگ"
      title="ژانرها"
      description="ژانرهای موسیقی را ایجاد، ویرایش و مدیریت کنید."
    />

    <AdminGenresCard />
  </div>
</template>

<script setup lang="ts">
import AdminGenresCard from '@/components/admin/AdminGenresCard.vue'
import AdminSectionHeader from '@/components/admin/AdminSectionHeader.vue'
</script>
