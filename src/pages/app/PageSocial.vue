<template>
  <div dir="rtl" class="mx-auto max-w-5xl space-y-6 px-4 pt-6 pb-28 sm:px-6 md:pt-10 lg:px-8">
    <!-- ── Hero: MUSE Party (Listen Together) ── -->
    <section
      class="surface-card relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] p-6 sm:p-8 md:p-10"
    >
      <div class="party-orb party-orb--primary pointer-events-none" aria-hidden="true" />
      <div class="party-orb party-orb--secondary pointer-events-none" aria-hidden="true" />

      <div class="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div class="max-w-xl">
          <div
            class="bg-spotify/15 text-spotify border-spotify/25 mb-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold"
          >
            <Radio class="h-3.5 w-3.5" aria-hidden="true" />
            MUSE Party · شنیدن گروهی
          </div>
          <h1 class="text-primary text-2xl font-black tracking-tight sm:text-3xl md:text-4xl">
            با دوستات هم‌زمان موسیقی گوش بده
          </h1>
          <p class="text-secondary mt-2 text-sm leading-relaxed">
            یک جلسه پخش گروهی بساز، لینک دعوت بفرست، با هم آهنگ به صف اضافه کنید و کنترل پخش را در
            اختیار داشته باشید.
          </p>

          <div class="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              class="bg-spotify hover:bg-spotify-hover inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-black shadow-md transition hover:scale-[1.02] active:scale-[0.98]"
              @click="openCreateDialog"
            >
              <Plus class="h-4 w-4" aria-hidden="true" />
              <span>ساخت Party جدید</span>
            </button>

            <button
              v-if="currentTrack"
              type="button"
              class="bg-surface-2 border-border-default text-primary hover:bg-surface-3 inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-semibold transition"
              @click="startPartyFromTrack"
            >
              <img
                v-if="currentTrack.coverUrl"
                :src="currentTrack.coverUrl"
                alt=""
                class="h-6 w-6 rounded-md object-cover"
              />
              <Music v-else class="text-spotify h-4 w-4" aria-hidden="true" />
              <span class="max-w-[160px] truncate">شروع با «{{ currentTrack.title }}»</span>
            </button>
          </div>
        </div>

        <!-- Compact Feature Highlights -->
        <div class="grid grid-cols-3 gap-2.5 md:w-64 md:grid-cols-1 md:gap-2">
          <div class="bg-surface-2/80 border-border-subtle flex items-center gap-2.5 rounded-2xl border p-3">
            <Users class="text-spotify h-4 w-4 shrink-0" aria-hidden="true" />
            <span class="text-primary text-xs font-semibold">صف مشترک</span>
          </div>
          <div class="bg-surface-2/80 border-border-subtle flex items-center gap-2.5 rounded-2xl border p-3">
            <SlidersHorizontal class="text-aurora-blue h-4 w-4 shrink-0" aria-hidden="true" />
            <span class="text-primary text-xs font-semibold">کنترل میزبان / آزاد</span>
          </div>
          <div class="bg-surface-2/80 border-border-subtle flex items-center gap-2.5 rounded-2xl border p-3">
            <Share2 class="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <span class="text-primary text-xs font-semibold">دعوت با لینک</span>
          </div>
        </div>
      </div>
    </section>

    <!-- ── Active Parties Header ── -->
    <div class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-2">
        <h2 class="text-primary text-lg font-bold">جلسه‌های فعال</h2>
        <span
          v-if="!loading && parties.length > 0"
          class="bg-spotify/15 text-spotify rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums"
        >
          {{ parties.length.toLocaleString('fa-IR') }}
        </span>
      </div>

      <button
        type="button"
        :disabled="loading"
        class="text-secondary hover:text-primary hover:bg-surface-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50"
        @click="loadParties"
      >
        <RefreshCw class="h-3.5 w-3.5" :class="{ 'animate-spin': loading }" aria-hidden="true" />
        <span>به‌روزرسانی</span>
      </button>
    </div>

    <!-- ── Loading Skeleton ── -->
    <div v-if="loading" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="i in 3"
        :key="i"
        class="surface-card space-y-3 rounded-2xl border border-[var(--border-subtle)] p-5"
      >
        <div class="bg-surface-3 h-4 w-20 animate-pulse rounded-full" />
        <div class="bg-surface-3 h-5 w-3/4 animate-pulse rounded-lg" />
        <div class="bg-surface-3 h-3 w-1/2 animate-pulse rounded" />
        <div class="bg-surface-3 h-10 w-full animate-pulse rounded-full" />
      </div>
    </div>

    <!-- ── Active Parties Grid ── -->
    <div
      v-else-if="parties.length > 0"
      class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <article
        v-for="party in parties"
        :key="party.id"
        class="surface-card group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent-primary)]/40"
      >
        <div>
          <div class="flex items-center justify-between gap-2">
            <span
              class="inline-flex items-center gap-1.5 rounded-full bg-red-500/12 px-2.5 py-0.5 text-[10px] font-bold text-red-400"
            >
              <span class="h-1.5 w-1.5 rounded-full bg-red-500 motion-safe:animate-pulse" />
              زنده
            </span>
            <span class="text-tertiary flex items-center gap-1 text-xs font-medium tabular-nums">
              <Users class="h-3.5 w-3.5" aria-hidden="true" />
              {{ (party.participant_count || 0).toLocaleString('fa-IR') }} نفر
            </span>
          </div>

          <div class="mt-4 flex items-center gap-3">
            <div
              class="bg-surface-3 border-border-subtle flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border"
            >
              <img
                v-if="partyCoverUrl(party) && !failedCovers[party.id]"
                :src="partyCoverUrl(party)"
                :alt="party.title"
                class="h-full w-full object-cover"
                @error="failedCovers[party.id] = true"
              />
              <Music v-else class="text-tertiary h-5 w-5" aria-hidden="true" />
            </div>

            <div class="min-w-0 flex-1">
              <h3 class="text-primary truncate text-base font-bold">{{ party.title }}</h3>
              <p class="text-secondary truncate text-xs">
                میزبان: {{ userNames[party.host_id] || 'کاربر میوز' }}
              </p>
            </div>
          </div>

          <p
            v-if="party.description"
            class="text-tertiary mt-3 line-clamp-2 text-xs leading-relaxed"
          >
            {{ party.description }}
          </p>
        </div>

        <button
          type="button"
          class="bg-spotify/15 text-spotify hover:bg-spotify mt-5 inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-full py-2 text-xs font-bold transition-colors hover:text-black active:scale-[0.98]"
          @click="handleJoinParty(party.id)"
        >
          <Play class="h-3.5 w-3.5" aria-hidden="true" />
          <span>پیوستن و شنیدن</span>
        </button>
      </article>
    </div>

    <!-- ── Empty State ── -->
    <div
      v-else
      class="surface-card flex flex-col items-center gap-3 rounded-3xl border border-dashed border-[var(--border-default)] px-6 py-16 text-center"
    >
      <div
        class="bg-surface-2 border-border-subtle text-tertiary flex h-16 w-16 items-center justify-center rounded-2xl border"
      >
        <Headphones class="h-7 w-7" aria-hidden="true" />
      </div>
      <h3 class="text-primary text-lg font-bold">هنوز Party فعالی وجود ندارد</h3>
      <p class="text-secondary max-w-sm text-sm">
        اولین جلسه شنیدن گروهی را بساز و دوستانت را برای انتخاب و گوش‌دادن هم‌زمان به موسیقی دعوت کن.
      </p>
      <button
        type="button"
        class="bg-spotify hover:bg-spotify-hover mt-2 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-black transition"
        @click="openCreateDialog"
      >
        <Plus class="h-4 w-4" aria-hidden="true" />
        <span>ساخت اولین Party</span>
      </button>
    </div>

    <!-- ── Simple Create Party Dialog ── -->
    <Dialog
      v-model:visible="showCreate"
      modal
      :draggable="false"
      dir="rtl"
      :style="{ maxWidth: '26rem', width: 'calc(100vw - 2rem)' }"
      :pt="{
        root: 'surface-card overflow-hidden rounded-3xl border border-[var(--border-default)] shadow-2xl',
        header: 'border-b border-[var(--border-subtle)] px-5 py-4 bg-transparent',
        content: 'p-0 bg-transparent',
        mask: 'bg-black/55 backdrop-blur-sm',
      }"
    >
      <template #header>
        <div dir="rtl" class="flex items-center gap-2.5">
          <span class="bg-spotify/15 text-spotify flex h-8 w-8 items-center justify-center rounded-xl">
            <Radio class="h-4 w-4" aria-hidden="true" />
          </span>
          <span class="text-primary text-sm font-bold">ساخت Party جدید</span>
        </div>
      </template>

      <form dir="rtl" class="space-y-4 p-5" @submit.prevent="submitCreateParty">
        <div>
          <label for="party-title" class="text-secondary mb-2 block text-xs font-semibold">
            نام Party
          </label>
          <input
            id="party-title"
            v-model="newTitle"
            type="text"
            maxlength="80"
            autofocus
            placeholder="مثلاً: دورهمی شبانه"
            class="bg-surface-2 border-border-default text-primary placeholder:text-tertiary focus:border-spotify min-h-[44px] w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition"
          />
        </div>

        <div class="grid grid-cols-2 gap-2">
          <button
            type="button"
            class="cursor-pointer rounded-2xl border p-3 text-start transition"
            :class="
              newIsPublic
                ? 'border-spotify/50 bg-spotify/10 text-primary'
                : 'border-border-subtle bg-surface-2 text-secondary hover:text-primary'
            "
            @click="newIsPublic = true"
          >
            <p class="text-xs font-bold">Party آزاد</p>
            <p class="text-tertiary mt-0.5 text-[10px]">همه می‌توانند آهنگ اضافه کنند</p>
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-2xl border p-3 text-start transition"
            :class="
              !newIsPublic
                ? 'border-spotify/50 bg-spotify/10 text-primary'
                : 'border-border-subtle bg-surface-2 text-secondary hover:text-primary'
            "
            @click="newIsPublic = false"
          >
            <p class="text-xs font-bold">Party خصوصی</p>
            <p class="text-tertiary mt-0.5 text-[10px]">فقط با لینک دعوت</p>
          </button>
        </div>

        <div class="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            class="bg-surface-2 border-border-subtle text-secondary hover:text-primary min-h-[42px] cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition"
            @click="showCreate = false"
          >
            انصراف
          </button>
          <button
            type="submit"
            :disabled="!newTitle.trim() || creating"
            class="bg-spotify hover:bg-spotify-hover inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold text-black transition disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Loader2 v-if="creating" class="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>{{ creating ? 'در حال ساخت...' : 'شروع Party' }}</span>
          </button>
        </div>
      </form>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import {
  Headphones,
  Loader2,
  Music,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Share2,
  SlidersHorizontal,
  Users,
} from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import type { ListeningParty } from '@/services/api/social'

import { useAppToast } from '@/composables/useAppToast'
import { useSocialApi } from '@/services/api/social'
import { useUserApi } from '@/services/api/users'
import { useUserAuthStore } from '@/stores'
import { usePlayerStore } from '@/stores/player'

const router = useRouter()
const toast = useAppToast()
const api = useSocialApi()
const authStore = useUserAuthStore()
const playerStore = usePlayerStore()

const loading = ref(true)
const creating = ref(false)
const showCreate = ref(false)
const newTitle = ref('')
const newIsPublic = ref(true)
const startingTrackId = ref<string | undefined>(undefined)
const failedCovers = ref<Record<string, boolean>>({})

const parties = ref<ListeningParty[]>([])
const userNames = ref<Record<string, string>>({})

function partyCoverUrl(party: ListeningParty): string {
  return party.current_track_cover || party.currentTrackCover || party.cover_url || ''
}

const currentTrack = computed(() => playerStore.currentTrack)

async function fetchUserName(userId: string) {
  if (!userId || userNames.value[userId]) return
  try {
    const profile = (await useUserApi().getPublicUserProfile(userId)) as Record<string, unknown>
    userNames.value[userId] = String(profile.full_name || profile.username || 'کاربر میوز')
  } catch {
    userNames.value[userId] = 'کاربر میوز'
  }
}

async function handleJoinParty(id: string) {
  if (!authStore.isAuthenticated) {
    void router.push({ name: 'auth', query: { redirect: `/social/parties/${id}` } })
    return
  }
  try {
    await api.joinParty(id)
    toast.success('به Party پیوستید')
    await router.push(`/social/parties/${id}`)
  } catch (err: any) {
    toast.apiError(err, 'ورود به Party انجام نشد')
  }
}

async function loadParties() {
  loading.value = true
  try {
    const res = await api.listParties({ limit: 50 }).catch(() => [])
    const list = Array.isArray(res) ? res.filter(Boolean) : []
    parties.value = list
    const hostIds = Array.from(new Set(list.map((p) => p.host_id).filter(Boolean)))
    await Promise.all(hostIds.map(fetchUserName))
  } finally {
    loading.value = false
  }
}

function openCreateDialog() {
  if (!authStore.isAuthenticated) {
    void router.push({ name: 'auth', query: { redirect: '/social' } })
    return
  }
  newTitle.value = ''
  newIsPublic.value = true
  startingTrackId.value = undefined
  showCreate.value = true
}

function startPartyFromTrack() {
  if (!authStore.isAuthenticated) {
    void router.push({ name: 'auth', query: { redirect: '/social' } })
    return
  }
  newTitle.value = currentTrack.value?.title ? `هم‌شنوی · ${currentTrack.value.title}` : ''
  newIsPublic.value = true
  startingTrackId.value = currentTrack.value?.id ? String(currentTrack.value.id) : undefined
  showCreate.value = true
}

async function submitCreateParty() {
  const title = newTitle.value.trim()
  if (!title || creating.value) return
  creating.value = true
  try {
    const created = await api.createParty({
      is_public: newIsPublic.value,
      title,
      track_id: startingTrackId.value,
    })
    showCreate.value = false
    startingTrackId.value = undefined
    toast.success('مهمانی شنیدن ساخته شد!')
    if (created?.id) {
      await router.push(`/social/parties/${created.id}`)
    } else {
      await loadParties()
    }
  } catch (err: any) {
    toast.apiError(err, 'ساخت مهمانی انجام نشد')
  } finally {
    creating.value = false
  }
}

onMounted(loadParties)
</script>

<style scoped>
.party-orb {
  position: absolute;
  border-radius: 9999px;
  filter: blur(56px);
  opacity: 0.2;
}

.party-orb--primary {
  top: -60px;
  right: -40px;
  width: 240px;
  height: 240px;
  background: var(--accent-primary, #2dd4bf);
}

.party-orb--secondary {
  bottom: -60px;
  left: -40px;
  width: 220px;
  height: 220px;
  background: var(--aurora-purple, #a855f7);
}
</style>
