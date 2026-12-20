<template>
  <div dir="rtl" class="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 lg:px-8">
    <AdminSectionHeader
      eyebrow="کاتالوگ"
      title="هنرمندان"
      description="هنرمندان کاتالوگ را ایجاد، ویرایش و مدیریت کنید."
    />

    <AdminArtistsCard />
  </div>
</template>

<script setup lang="ts">
import AdminArtistsCard from '@/components/admin/AdminArtistsCard.vue'
import AdminSectionHeader from '@/components/admin/AdminSectionHeader.vue'
</script>
