<template>
  <Dialog
    v-model:visible="visible"
    modal
    :closable="!saving && !enriching"
    :draggable="false"
    :style="{ width: 'min(560px, calc(100vw - 2rem))' }"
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
        <div class="bg-info-subtle flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
          <Book aria-hidden="true" class="text-info h-4.5 w-4.5" />
        </div>
        <div class="min-w-0">
          <h3 class="text-primary text-base font-semibold">
            {{ isEditing ? 'ویرایش آلبوم' : 'آلبوم جدید' }}
          </h3>
          <p class="text-tertiary text-xs">
            {{ isEditing ? 'به‌روزرسانی مشخصات آلبوم' : 'افزودن یک آلبوم جدید به کاتالوگ' }}
          </p>
        </div>
      </div>
    </template>

    <form class="mt-2 space-y-5" dir="rtl" @submit.prevent="handleSubmit">
      <!-- Title -->
      <div>
        <label for="album-title-input" class="text-secondary mb-1.5 block text-xs font-medium">
          عنوان <span class="text-danger">*</span>
        </label>
        <InputText
          id="album-title-input"
          v-model="form.title"
          dir="auto"
          placeholder="عنوان آلبوم"
          class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! w-full! rounded-xl!"
          :invalid="Boolean(errors.title)"
          autofocus
          @input="delete errors.title"
        />
        <small v-if="errors.title" class="text-danger mt-1 block text-xs">
          {{ errors.title }}
        </small>
      </div>

      <!-- Artists (primary + featured) -->
      <div>
        <label class="text-secondary mb-1.5 flex items-center gap-2 text-xs font-medium">
          هنرمندان
          <span v-if="!isEditing" class="text-danger">*</span>
          <Loader2
            v-if="artistSearchLoading"
            aria-hidden="true"
            class="text-accent h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
          />
        </label>
        <AutoComplete
          v-model="artistModels"
          :suggestions="filteredArtists"
          option-label="name"
          multiple
          dropdown
          complete-on-focus
          placeholder="جستجو و انتخاب هنرمندان"
          :invalid="Boolean(errors.artists)"
          class="w-full"
          input-class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! min-h-11! w-full! rounded-xl!"
          panel-class="bg-surface-popover! border-border-strong!"
          @complete="searchArtists"
          @item-select="delete errors.artists"
        >
          <template #option="{ option }">
            <div class="text-primary flex items-center gap-2 text-sm">
              <User aria-hidden="true" class="text-tertiary h-3.5 w-3.5" />
              <span>{{ option.name }}</span>
            </div>
          </template>
        </AutoComplete>
        <small v-if="errors.artists" class="text-danger mt-1 block text-xs">
          {{ errors.artists }}
        </small>
        <p v-else-if="!artistModels.length && !isEditing" class="text-tertiary mt-1 text-xs">
          نخستین هنرمند به‌عنوان هنرمند اصلی ثبت می‌شود.
        </p>
      </div>

      <!-- Album type -->
      <div>
        <label class="text-secondary mb-1.5 block text-xs font-medium"> نوع آلبوم </label>
        <Select
          v-model="form.album_type"
          :options="albumTypeOptions"
          option-label="label"
          option-value="value"
          placeholder="انتخاب نوع آلبوم"
          class="border-border-subtle! bg-surface-hover! text-primary! min-h-11! w-full! rounded-xl!"
          panel-class="bg-surface-popover! border-border-strong!"
        />
      </div>

      <!-- Release date -->
      <div>
        <label for="album-release-date" class="text-secondary mb-1.5 block text-xs font-medium">
          تاریخ انتشار
        </label>
        <InputText
          id="album-release-date"
          v-model="form.release_date"
          type="date"
          dir="ltr"
          placeholder="YYYY-MM-DD"
          class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! w-full! rounded-xl! text-start!"
        />
      </div>

      <!-- Cover URL -->
      <div>
        <label for="album-cover-url" class="text-secondary mb-1.5 block text-xs font-medium">
          نشانی تصویر کاور
        </label>
        <div class="flex gap-2">
          <InputText
            id="album-cover-url"
            v-model="form.cover_url"
            dir="ltr"
            placeholder="https://example.com/cover.jpg"
            class="border-border-subtle! bg-surface-hover! text-primary! placeholder:text-tertiary! focus:border-accent! min-h-11! flex-1! rounded-xl! text-start!"
          />
          <Button
            type="button"
            icon="pi pi-upload"
            severity="secondary"
            outlined
            :loading="uploading"
            aria-label="آپلود تصویر کاور آلبوم"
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

      <!-- Cover Preview -->
      <div
        v-if="form.cover_url && !coverFailed"
        class="border-border-subtle bg-surface-2 h-40 overflow-hidden rounded-xl border"
      >
        <img
          :src="form.cover_url"
          :alt="form.title || 'کاور آلبوم'"
          class="h-full w-full object-cover"
          @error="coverFailed = true"
        />
      </div>
      <div
        v-else-if="form.cover_url && coverFailed"
        class="border-border-default bg-surface-hover flex h-32 items-center justify-center rounded-xl border border-dashed"
      >
        <div class="text-center">
          <Image aria-hidden="true" class="text-tertiary mx-auto h-6 w-6" />
          <p class="text-tertiary mt-1 text-xs">بارگذاری تصویر کاور ناموفق بود</p>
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
          aria-label="تکمیل خودکار اطلاعات آلبوم"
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
          :label="isEditing ? 'ذخیره تغییرات' : 'ایجاد آلبوم'"
          :icon="isEditing ? 'pi pi-check' : 'pi pi-plus'"
          :loading="saving"
          :aria-label="isEditing ? 'ذخیره تغییرات آلبوم' : 'ایجاد آلبوم'"
          class="bg-accent! text-accent-text! hover:bg-accent-hover! min-h-11! rounded-xl! px-4!"
          @click="handleSubmit"
        />
      </div>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { Book, Image, Loader2, User } from 'lucide-vue-next'
import AutoComplete from 'primevue/autocomplete'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import { useToast } from 'primevue/usetoast'
import { computed, onUnmounted, reactive, ref, watch } from 'vue'

import type { AlbumFormPayload } from '@/composables/admin/useAdminAlbums'
import type { Album } from '@/services/api/catalog/albums'

import { client } from '@/composables/useRequest'
import { useAlbumsApi } from '@/services/api/catalog/albums'
import { AlbumApiRoutes } from '@/services/api/catalog/albums/enums'
import { useArtistsApi } from '@/services/api/catalog/artists'
import { useMediaApi } from '@/services/api/media/routes'

const visible = defineModel<boolean>({ default: false })

const props = defineProps<{
  album?: Album | null
  prefillTitle?: string
  saving?: boolean
}>()

const emit = defineEmits<{
  submit: [payload: AlbumFormPayload]
}>()

const isEditing = computed(() => Boolean(props.album))
const toast = useToast()
const mediaApi = useMediaApi()
const artistsApi = useArtistsApi()
const albumsApi = useAlbumsApi()
const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const enriching = ref(false)
const coverFailed = ref(false)

// ── Artist search ──
const filteredArtists = ref<Array<{ id: number | string; name: string }>>([])
const artistModels = ref<Array<{ id: number | string; name: string }>>([])
const artistSearchLoading = ref(false)
let artistSearchTimer: null | ReturnType<typeof setTimeout> = null
let lastSearchTerm = ''

// ── Form state ──
const form = reactive({
  album_type: null as null | string,
  cover_url: null as null | string,
  release_date: null as null | string,
  title: '',
})

const errors = reactive<Record<string, string>>({})

const albumTypeOptions = [
  { label: 'آلبوم', value: 'album' },
  { label: 'تک‌آهنگ', value: 'single' },
  { label: 'ای‌پی (EP)', value: 'ep' },
  { label: 'مجموعه', value: 'compilation' },
  { label: 'موسیقی متن', value: 'soundtrack' },
  { label: 'اجرای زنده', value: 'live' },
  { label: 'ریمیکس', value: 'remix' },
  { label: 'دی‌جی میکس', value: 'dj_mix' },
  { label: 'میکس‌تیپ', value: 'mixtape' },
]

watch(
  () => form.cover_url,
  () => {
    coverFailed.value = false
  },
)

// ── Refetch album when dialog opens to always show latest persisted state ──
watch(visible, async (val) => {
  if (val && props.album?.id) {
    try {
      const refreshed = await albumsApi.getAlbum(props.album.id)
      if (refreshed) {
        applyAlbum(refreshed)
      }
    } catch {
      // Silently fall back to prop data
    }
  }
  if (val) {
    clearErrors()
  }
})

// ── Watch album prop & prefillTitle for edit / create hydration ──
watch(
  [() => props.album, () => props.prefillTitle],
  ([album, prefillTitle]) => {
    clearErrors()
    if (album) {
      applyAlbum(album)
    } else {
      form.title = prefillTitle ?? ''
      form.cover_url = null
      form.release_date = null
      form.album_type = null
      artistModels.value = []
      coverFailed.value = false
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  if (artistSearchTimer) clearTimeout(artistSearchTimer)
})

function applyAlbum(album: Album) {
  form.title = album.title
  form.cover_url = album.cover_url
  form.release_date = album.release_date ? album.release_date.slice(0, 10) : null
  form.album_type = album.album_type ?? null
  coverFailed.value = false

  // Prefer structured artists array from API response over fuzzy name search
  if (album.artists && album.artists.length > 0) {
    artistModels.value = [...album.artists]
      .filter((a) => a.artist_id != null && a.name)
      .sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0))
      .map((a) => ({
        id: a.artist_id as number | string,
        name: a.name,
      }))
  } else if (album.artist_name) {
    void searchArtistByName(album.artist_name)
  } else {
    artistModels.value = []
  }
}

function clearErrors() {
  Object.keys(errors).forEach((key) => delete errors[key])
}

// ── Enrich from external source ──
async function handleEnrich() {
  if (!props.album?.id) return
  enriching.value = true
  const prevCover = (form.cover_url ?? props.album.cover_url ?? '').trim()
  try {
    const response = await client.post<{
      cover_url?: null | string
      data?: Album | null
      message?: string
      success?: boolean
      updated?: boolean
    }>(AlbumApiRoutes.ADMIN_ENRICH.replace(':albumId', String(props.album.id)))
    const body = response.data ?? {}
    const enrichedData = body.data ?? null
    const message = body.message?.trim() ?? ''
    const nextCover = (enrichedData?.cover_url ?? body.cover_url ?? '').trim()

    const hasNewData =
      body.updated === false
        ? false
        : message && /no new|not found|nothing/i.test(message)
          ? false
          : body.updated === true
            ? true
            : Boolean(nextCover && nextCover !== prevCover)

    if (hasNewData) {
      const refreshed = await albumsApi.getAlbum(props.album.id).catch(() => enrichedData)
      if (refreshed) {
        applyAlbum(refreshed)
      } else if (nextCover) {
        form.cover_url = nextCover
        coverFailed.value = false
      }
      toast.add({
        detail: 'کاور جدید آلبوم از منابع خارجی دریافت و اعمال شد.',
        life: 3000,
        severity: 'success',
        summary: 'اطلاعات آلبوم تکمیل شد',
      })
    } else {
      toast.add({
        detail: message || 'تصویر کاور جدیدی برای این آلبوم یافت نشد.',
        life: 3500,
        severity: 'info',
        summary: 'کاور جدیدی یافت نشد',
      })
    }
  } catch {
    toast.add({
      detail: 'دریافت اطلاعات آلبوم ممکن نشد. اتصال به سرویس خارجی را بررسی کنید.',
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
    const res = await mediaApi.uploadAdminMedia('albumCover', file)
    if (res?.url) {
      form.cover_url = res.url
      coverFailed.value = false
      toast.add({
        detail: 'تصویر کاور با موفقیت آپلود شد.',
        life: 3000,
        severity: 'success',
        summary: 'آپلود موفق',
      })
    }
  } catch {
    toast.add({
      detail: 'آپلود تصویر کاور ممکن نشد.',
      life: 4000,
      severity: 'error',
      summary: 'آپلود ناموفق بود',
    })
  } finally {
    uploading.value = false
    input.value = ''
  }
}

// ── Submit ──
function handleSubmit() {
  clearErrors()
  let hasError = false
  if (!form.title?.trim()) {
    errors.title = 'عنوان آلبوم الزامی است.'
    hasError = true
  }
  if (!isEditing.value && artistModels.value.length === 0) {
    errors.artists = 'انتخاب حداقل یک هنرمند الزامی است.'
    hasError = true
  }
  if (hasError) return

  const payload: AlbumFormPayload = {
    album_type: form.album_type || null,
    cover_url: form.cover_url?.trim() || null,
    release_date: form.release_date?.trim() || null,
    title: form.title.trim(),
  }

  // Only include artists when non-empty so PATCH updates never send [] (backend rejects empty list)
  if (artistModels.value.length > 0) {
    payload.artists = artistModels.value.map((artist, index) => ({
      artist_id: artist.id,
      position: index + 1,
      role: index === 0 ? 'primary' : 'featured',
    }))
  }

  emit('submit', payload)
}

// ── Fallback search artist by name ──
async function searchArtistByName(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    artistModels.value = []
    return
  }
  try {
    const results = await artistsApi.searchArtists(trimmed)
    const list = Array.isArray(results) ? results : []
    const match = list.find((a) => a.name.trim().toLowerCase() === trimmed.toLowerCase())
    const picked = match ?? list[0]
    if (picked) {
      artistModels.value = [{ id: picked.id, name: picked.name }]
    }
  } catch {
    // Silently skip
  }
}

// ── Artist search (API-backed) ──
function searchArtists(event: { query: string }) {
  const q = (event.query || '').trim()

  if (!q) {
    filteredArtists.value = []
    return
  }

  if (artistSearchTimer) clearTimeout(artistSearchTimer)
  lastSearchTerm = q
  artistSearchTimer = setTimeout(async () => {
    artistSearchLoading.value = true
    try {
      const results = await artistsApi.searchArtists(q)
      if (lastSearchTerm !== q) return
      if (Array.isArray(results)) {
        filteredArtists.value = results.map((a) => ({ id: a.id, name: a.name }))
      }
    } catch {
      if (lastSearchTerm === q) filteredArtists.value = []
    } finally {
      if (lastSearchTerm === q) artistSearchLoading.value = false
    }
  }, 300)
}

function triggerFileInput() {
  fileInput.value?.click()
}
</script>
