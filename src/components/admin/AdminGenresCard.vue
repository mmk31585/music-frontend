<template>
  <div dir="rtl">
    <!-- Toolbar -->
    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-3">
        <span class="text-tertiary text-sm tabular-nums">
          {{ toPersianDigits(genres.length) }} ژانر
        </span>
      </div>

      <Button
        label="افزودن ژانر"
        icon="pi pi-plus"
        size="small"
        aria-label="افزودن ژانر"
        class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! shrink-0! rounded-xl! px-4!"
        @click="openCreate"
      />
    </div>

    <!-- Content -->
    <div class="glass-panel border-border-subtle overflow-hidden rounded-2xl border">
      <!-- Loading State -->
      <div v-if="loading" class="p-5">
        <div class="flex flex-wrap gap-2.5">
          <div
            v-for="(width, idx) in skeletonWidths"
            :key="idx"
            class="bg-surface-active h-11 animate-pulse rounded-full motion-reduce:animate-none"
            :style="{ width: `${width}px` }"
          />
        </div>
      </div>

      <!-- Empty State -->
      <AdminEmptyState
        v-else-if="genres.length === 0"
        icon="pi pi-tags"
        title="هنوز ژانری ثبت نشده است"
        description="برای دسته‌بندی آهنگ‌ها، نخستین ژانر موسیقی را ایجاد کنید."
      >
        <template #action>
          <Button
            label="افزودن ژانر"
            icon="pi pi-plus"
            size="small"
            aria-label="افزودن ژانر"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
            @click="openCreate"
          />
        </template>
      </AdminEmptyState>

      <!-- Genre Grid -->
      <div v-else class="p-4 sm:p-5">
        <div class="flex flex-wrap gap-2.5">
          <div
            v-for="genre in genres"
            :key="genre.id"
            class="group border-border-subtle bg-surface-hover hover:border-accent/30 hover:bg-accent-subtle/60 flex min-h-11 items-center gap-1 rounded-full border ps-4 pe-1 transition-colors motion-reduce:transition-none"
          >
            <span class="text-secondary group-hover:text-primary text-sm">{{ genre.name }}</span>

            <div class="flex items-center gap-0.5">
              <Button
                icon="pi pi-pencil"
                text
                rounded
                size="small"
                aria-label="ویرایش ژانر"
                v-tooltip.top="'ویرایش'"
                class="text-tertiary! hover:bg-surface-active! hover:text-accent! min-h-11! min-w-11!"
                @click="openEdit(genre)"
              />
              <Button
                icon="pi pi-times"
                text
                rounded
                size="small"
                aria-label="حذف ژانر"
                v-tooltip.top="'حذف'"
                class="text-tertiary! hover:bg-danger-subtle! hover:text-danger! min-h-11! min-w-11!"
                @click="openDeleteConfirm(genre)"
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Inline Create/Edit -->
    <Dialog
      v-model:visible="showForm"
      modal
      :closable="!saving"
      :draggable="false"
      :style="{ width: 'min(420px, calc(100vw - 2rem))' }"
      :pt="{
        root: {
          class:
            'glass-elevated! rounded-2xl! border! border-border-strong! bg-surface-dialog/95! shadow-2xl! backdrop-blur-2xl!',
        },
        header: { class: 'bg-transparent! border-0! px-5! pt-5! pb-3!' },
        content: { class: 'bg-transparent! px-5! pt-0! pb-3!' },
        footer: { class: 'bg-transparent! border-0! px-5! pt-2! pb-5!' },
        mask: { class: 'bg-bg-overlay/75! backdrop-blur-md!' },
      }"
    >
      <template #header>
        <div class="flex items-center gap-3" dir="rtl">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/12">
            <Tag aria-hidden="true" class="h-4.5 w-4.5 text-purple-400" />
          </div>
          <h3 class="text-primary text-base font-semibold">
            {{ selectedGenre ? 'ویرایش ژانر' : 'ژانر جدید' }}
          </h3>
        </div>
      </template>

      <div class="mt-2" dir="rtl">
        <label for="genre-name-input" class="text-secondary mb-1.5 block text-xs font-medium">
          نام ژانر <span class="text-danger">*</span>
        </label>
        <InputText
          id="genre-name-input"
          v-model="genreName"
          maxlength="100"
          aria-label="نام ژانر"
          placeholder="مثلاً پاپ، سنتی، راک، الکترونیک"
          :invalid="Boolean(genreError)"
          class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! w-full! rounded-xl!"
          @input="genreError = ''"
          @keydown.enter="handleSubmitGenre"
        />
        <small v-if="genreError" class="text-danger mt-1.5 block text-xs">
          {{ genreError }}
        </small>
      </div>

      <template #footer>
        <div class="flex items-center justify-end gap-2.5" dir="rtl">
          <Button
            label="انصراف"
            text
            :disabled="saving"
            class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4!"
            @click="showForm = false"
          />
          <Button
            :label="selectedGenre ? 'ذخیره تغییرات' : 'ایجاد ژانر'"
            :icon="selectedGenre ? 'pi pi-check' : 'pi pi-plus'"
            :loading="saving"
            :disabled="genreName.trim().length < 2"
            class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4! disabled:opacity-50!"
            @click="handleSubmitGenre"
          />
        </div>
      </template>
    </Dialog>

    <!-- Delete Confirm -->
    <AdminDeleteConfirm
      v-model="showDelete"
      title="حذف ژانر"
      :item-name="deleteTarget?.name"
      :deleting="deleting"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { Tag } from 'lucide-vue-next'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import { useToast } from 'primevue/usetoast'
import { onMounted, ref } from 'vue'

import type { Genre } from '@/services/api/catalog/genres'

import { useAdminGenres } from '@/composables/admin/useAdminGenres'
import { toPersianDigits } from '@/utils/persian'

import AdminDeleteConfirm from './AdminDeleteConfirm.vue'
import AdminEmptyState from './AdminEmptyState.vue'

const toast = useToast()
const { createGenre, deleteGenre, deleting, fetchGenres, genres, loading, saving, updateGenre } =
  useAdminGenres()

const skeletonWidths = [96, 128, 84, 112, 140, 92, 108, 120]

const showForm = ref(false)
const showDelete = ref(false)
const selectedGenre = ref<Genre | null>(null)
const deleteTarget = ref<Genre | null>(null)
const genreName = ref('')
const genreError = ref('')

onMounted(fetchGenres)

async function handleDelete() {
  if (!deleteTarget.value) return
  try {
    await deleteGenre(deleteTarget.value.id)
    toast.add({ life: 2500, severity: 'success', summary: 'ژانر حذف شد' })
    showDelete.value = false
    deleteTarget.value = null
  } catch {
    toast.add({ life: 3000, severity: 'error', summary: 'حذف ژانر ناموفق بود' })
  }
}

async function handleSubmitGenre() {
  const trimmed = genreName.value.trim()
  if (trimmed.length < 2) {
    genreError.value = 'نام ژانر باید حداقل ۲ نویسه باشد.'
    return
  }
  genreError.value = ''

  try {
    if (selectedGenre.value) {
      await updateGenre(selectedGenre.value.id, { name: trimmed })
      toast.add({ life: 2500, severity: 'success', summary: 'ژانر به‌روزرسانی شد' })
    } else {
      await createGenre({ name: trimmed })
      toast.add({ life: 2500, severity: 'success', summary: 'ژانر ایجاد شد' })
    }
    showForm.value = false
  } catch {
    toast.add({ life: 3000, severity: 'error', summary: 'عملیات ناموفق بود' })
  }
}

function openCreate() {
  selectedGenre.value = null
  genreName.value = ''
  genreError.value = ''
  showForm.value = true
}

function openDeleteConfirm(genre: Genre) {
  deleteTarget.value = genre
  showDelete.value = true
}

function openEdit(genre: Genre) {
  selectedGenre.value = genre
  genreName.value = genre.name
  genreError.value = ''
  showForm.value = true
}
</script>
