<template>
  <Dialog
    v-model:visible="visible"
    modal
    :closable="!saving && !enriching"
    :draggable="false"
    :style="{ width: 'min(520px, calc(100vw - 2rem))' }"
    :pt="{
      root: {
        dir: 'rtl',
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
        <div
          class="bg-accent-subtle flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        >
          <User aria-hidden="true" class="text-accent h-4.5 w-4.5" />
        </div>
        <div class="min-w-0">
          <h3 class="text-primary text-base font-semibold">
            {{ isEditing ? 'ویرایش هنرمند' : 'هنرمند جدید' }}
          </h3>
          <p class="text-tertiary text-xs">
            {{ isEditing ? 'به‌روزرسانی اطلاعات هنرمند' : 'افزودن یک هنرمند جدید به کاتالوگ' }}
          </p>
        </div>
      </div>
    </template>

    <form class="mt-2 space-y-5" dir="rtl" @submit.prevent="handleSubmit">
      <!-- Name -->
      <div>
        <label for="artist-name-input" class="text-secondary mb-1.5 block text-xs font-medium">
          نام هنرمند <span class="text-danger">*</span>
        </label>
        <InputText
          id="artist-name-input"
          v-model="form.name"
          dir="auto"
          placeholder="نام هنرمند"
          class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! w-full! rounded-xl!"
          :invalid="Boolean(errors.name)"
          autofocus
          @input="delete errors.name"
        />
        <small v-if="errors.name" class="text-danger mt-1 block text-xs">
          {{ errors.name }}
        </small>
      </div>

      <!-- Bio -->
      <div>
        <label for="artist-bio-input" class="text-secondary mb-1.5 block text-xs font-medium">
          زندگی‌نامه
        </label>
        <Textarea
          id="artist-bio-input"
          v-model="form.bio"
          dir="auto"
          placeholder="توضیح کوتاه درباره هنرمند…"
          rows="3"
          auto-resize
          class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-24! w-full! rounded-xl!"
        />
      </div>

      <!-- Image URL -->
      <div>
        <label for="artist-image-url" class="text-secondary mb-1.5 block text-xs font-medium">
          نشانی تصویر
        </label>
        <div class="flex gap-2">
          <InputText
            id="artist-image-url"
            v-model="form.image_url"
            dir="ltr"
            placeholder="https://example.com/artist.jpg"
            class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! flex-1! rounded-xl! text-start!"
          />
          <Button
            type="button"
            icon="pi pi-upload"
            severity="secondary"
            outlined
            :loading="uploading"
            aria-label="آپلود تصویر هنرمند"
            v-tooltip.top="'آپلود تصویر'"
            class="border-border-subtle! bg-surface-hover! text-secondary! hover:bg-surface-active! hover:text-primary! min-h-11! min-w-11! shrink-0! rounded-xl!"
            @click="triggerFileInput"
          />
        </div>
        <input
          ref="fileInput"
          type="file"
          accept="image/*"
          class="hidden"
          @change="handleFileUpload"
        />
      </div>

      <!-- Image Preview -->
      <div
        v-if="form.image_url && form.image_url.length > 5 && !imageFailed"
        class="border-border-subtle bg-surface-2 h-36 overflow-hidden rounded-xl border"
      >
        <img
          :src="form.image_url"
          :alt="form.name || 'تصویر هنرمند'"
          class="h-full w-full object-cover"
          @error="imageFailed = true"
        />
      </div>
      <div
        v-else
        class="border-border-default bg-surface-hover flex h-32 items-center justify-center rounded-xl border border-dashed"
      >
        <div class="text-center">
          <Image aria-hidden="true" class="text-tertiary mx-auto h-6 w-6" />
          <p class="text-tertiary mt-1 text-xs">
            {{ imageFailed ? 'بارگذاری تصویر ناموفق بود' : 'بدون تصویر' }}
          </p>
        </div>
      </div>
    </form>

    <template #footer>
      <div class="flex flex-wrap items-center justify-end gap-2" dir="rtl">
        <Button
          v-if="isEditing"
          type="button"
          icon="pi pi-refresh"
          label="تکمیل خودکار"
          severity="info"
          text
          :loading="enriching"
          aria-label="تکمیل خودکار اطلاعات هنرمند"
          class="text-secondary! hover:bg-surface-hover! hover:text-accent! me-auto! min-h-11! rounded-xl! px-3!"
          @click="handleEnrich"
        />
        <Button
          type="button"
          label="انصراف"
          text
          :disabled="saving || enriching"
          class="text-secondary! hover:bg-surface-hover! hover:text-primary! min-h-11! rounded-xl! px-4!"
          @click="visible = false"
        />
        <Button
          type="button"
          :label="isEditing ? 'ذخیره تغییرات' : 'ایجاد هنرمند'"
          :icon="isEditing ? 'pi pi-check' : 'pi pi-plus'"
          :loading="saving"
          :aria-label="isEditing ? 'ذخیره تغییرات هنرمند' : 'ایجاد هنرمند'"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
          @click="handleSubmit"
        />
      </div>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { Image, User } from 'lucide-vue-next'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import { useToast } from 'primevue/usetoast'
import { computed, reactive, ref, watch } from 'vue'

import type { ArtistFormPayload } from '@/composables/admin/useAdminArtists'
import type { Artist } from '@/services/api/catalog/artists'

import { client } from '@/composables/useRequest'
import { useArtistsApi } from '@/services/api/catalog/artists'
import { ArtistApiRoutes } from '@/services/api/catalog/artists/enums'
import { useMediaApi } from '@/services/api/media/routes'

const visible = defineModel<boolean>({ default: false })

const props = defineProps<{
  artist?: Artist | null
  prefillName?: string
  saving?: boolean
}>()

const emit = defineEmits<{
  submit: [payload: ArtistFormPayload]
}>()

const isEditing = computed(() => Boolean(props.artist))
const toast = useToast()
const mediaApi = useMediaApi()
const artistsApi = useArtistsApi()
const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const enriching = ref(false)
const imageFailed = ref(false)

const form = reactive<ArtistFormPayload>({
  bio: null,
  image_url: null,
  name: '',
})

const errors = reactive<Record<string, string>>({})

watch(
  () => form.image_url,
  () => {
    imageFailed.value = false
  },
)

watch(
  [() => props.artist, () => props.prefillName],
  ([artist, prefillName]) => {
    if (artist) {
      form.name = artist.name
      form.bio = artist.bio ?? null
      form.image_url = artist.image_url ?? null
    } else {
      form.name = prefillName ?? ''
      form.bio = null
      form.image_url = null
    }
    imageFailed.value = false
    clearErrors()
  },
  { immediate: true },
)

watch(visible, (val) => {
  if (val) {
    clearErrors()
  }
})

function clearErrors() {
  Object.keys(errors).forEach((key) => delete errors[key])
}

// ── Enrich from external source ──
async function handleEnrich() {
  if (!props.artist?.id) return
  enriching.value = true
  const prevImage = (form.image_url ?? props.artist.image_url ?? '').trim()
  const prevBio = (form.bio ?? props.artist.bio ?? '').trim()
  try {
    const response = await client.post<{
      data?: Artist | null
      image_url?: null | string
      message?: string
      success?: boolean
      updated?: boolean
    }>(ArtistApiRoutes.ADMIN_ENRICH.replace(':artistId', String(props.artist.id)))
    const body = response.data ?? {}
    const enrichedData = body.data ?? null
    const message = body.message?.trim() ?? ''
    const nextImage = (enrichedData?.image_url ?? body.image_url ?? '').trim()
    const nextBio = (enrichedData?.bio ?? '').trim()

    const hasNewData =
      body.updated === false
        ? false
        : message && /no new|not found|nothing/i.test(message)
          ? false
          : body.updated === true
            ? true
            : Boolean((nextImage && nextImage !== prevImage) || (nextBio && nextBio !== prevBio))

    if (hasNewData) {
      const refreshed = await artistsApi.getArtist(props.artist.id).catch(() => enrichedData)
      if (refreshed) {
        form.name = refreshed.name
        form.bio = refreshed.bio ?? null
        const resolvedImage = refreshed.image_url || body.image_url || null
        if (resolvedImage && resolvedImage.length > 5) {
          form.image_url = resolvedImage
          imageFailed.value = false
        }
      } else if (nextImage && nextImage.length > 5) {
        form.image_url = nextImage
        imageFailed.value = false
      }
      toast.add({
        detail: 'اطلاعات جدید هنرمند از منابع خارجی دریافت و اعمال شد.',
        life: 3000,
        severity: 'success',
        summary: 'اطلاعات هنرمند تکمیل شد',
      })
    } else {
      toast.add({
        detail: message || 'تصویر یا زندگی‌نامه جدیدی برای این هنرمند یافت نشد.',
        life: 3500,
        severity: 'info',
        summary: 'اطلاعات جدیدی یافت نشد',
      })
    }
  } catch {
    toast.add({
      detail: 'تکمیل اطلاعات هنرمند ممکن نشد. اتصال به سرویس خارجی را بررسی کنید.',
      life: 4000,
      severity: 'error',
      summary: 'تکمیل اطلاعات ناموفق بود',
    })
  } finally {
    enriching.value = false
  }
}

async function handleFileUpload(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  uploading.value = true
  try {
    const res = await mediaApi.uploadAdminMedia('artistImage', file)
    if (res?.url) {
      form.image_url = res.url
      imageFailed.value = false
      toast.add({
        detail: 'تصویر هنرمند با موفقیت آپلود شد.',
        life: 3000,
        severity: 'success',
        summary: 'آپلود موفق',
      })
    }
  } catch {
    toast.add({
      detail: 'آپلود تصویر هنرمند ممکن نشد.',
      life: 4000,
      severity: 'error',
      summary: 'آپلود ناموفق بود',
    })
  } finally {
    uploading.value = false
    input.value = ''
  }
}

function handleSubmit() {
  if (!validate()) return
  emit('submit', {
    bio: form.bio?.trim() || null,
    image_url: form.image_url?.trim() || null,
    name: form.name.trim(),
  })
}

function triggerFileInput() {
  fileInput.value?.click()
}

function validate(): boolean {
  clearErrors()
  if (!form.name?.trim()) {
    errors.name = 'نام هنرمند الزامی است.'
    return false
  }
  return true
}
</script>
