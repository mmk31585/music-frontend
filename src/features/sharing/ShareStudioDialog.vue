<template>
  <Dialog
    v-model:visible="shareStudioOpen"
    modal
    :draggable="false"
    dir="rtl"
    header="استودیوی اشتراک‌گذاری میوز"
    :style="{ width: 'min(95vw, 56rem)' }"
    :pt="{
      root: 'border border-white/10 bg-[#0d0f15] rounded-3xl overflow-hidden',
      header: 'border-b border-white/8 bg-[#0d0f15] px-5 py-4 text-white',
      content: 'bg-[#0d0f15] p-4 sm:p-6',
    }"
  >
    <div v-if="target" class="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <!-- Live Visual Preview Card (Left / Top) -->
      <div class="flex flex-col items-center justify-center rounded-2xl border border-white/8 bg-black/35 p-4 lg:col-span-5">
        <div
          class="relative flex w-full flex-col justify-between overflow-hidden rounded-3xl border border-white/12 bg-[#08090c] p-5 shadow-2xl transition-all duration-300"
          :class="format === 'story' ? 'aspect-9/16 max-w-[260px]' : 'aspect-square max-w-[300px]'"
        >
          <!-- Blurred Cover Background -->
          <img
            v-if="target.coverUrl && !coverFailed"
            :src="target.coverUrl"
            alt=""
            aria-hidden="true"
            class="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover blur-2xl saturate-150 transition-opacity duration-300"
            :class="template === 'cinematic' ? 'opacity-55' : 'opacity-30'"
            @error="coverFailed = true"
          />
          <div
            class="pointer-events-none absolute inset-0 bg-linear-to-b from-black/50 via-black/45 to-black/90"
            aria-hidden="true"
          />

          <!-- Top Branding -->
          <div class="relative z-10 flex justify-center">
            <span
              v-if="showBranding"
              class="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold tracking-wider text-white backdrop-blur-md"
            >
              <Sparkles class="h-3 w-3 text-amber-400" aria-hidden="true" />
              MUSE · میوز
            </span>
          </div>

          <!-- Center Artwork + Metadata -->
          <div class="relative z-10 my-auto flex flex-col items-center gap-3 text-center">
            <div
              v-if="template !== 'typography'"
              class="overflow-hidden border border-white/12 bg-white/5 shadow-2xl transition-all duration-300"
              :class="[
                template === 'lyrics'
                  ? 'h-20 w-20 rounded-xl'
                  : format === 'story'
                    ? 'h-36 w-36 rounded-2xl'
                    : 'h-28 w-28 rounded-2xl',
                target.type === 'artist' ? 'rounded-full!' : '',
              ]"
            >
              <img
                v-if="target.coverUrl && !coverFailed"
                :src="target.coverUrl"
                :alt="target.title"
                class="h-full w-full object-cover"
                @error="coverFailed = true"
              />
              <div v-else class="flex h-full w-full items-center justify-center bg-amber-500/15">
                <Music class="h-8 w-8 text-amber-300/70" aria-hidden="true" />
              </div>
            </div>

            <!-- Lyrics Template -->
            <template v-if="template === 'lyrics'">
              <p
                dir="auto"
                class="line-clamp-4 w-full text-xs leading-relaxed font-semibold whitespace-pre-line text-white sm:text-sm"
              >
                {{ activeLyricText }}
              </p>
              <div>
                <p class="truncate text-xs font-bold text-white/90">
                  <bdi>{{ target.title }}</bdi>
                </p>
                <p v-if="target.artistName" class="truncate text-[11px] text-white/60">
                  <bdi>{{ target.artistName }}</bdi>
                </p>
              </div>
            </template>

            <!-- Other Templates -->
            <template v-else>
              <div class="w-full px-1">
                <h3
                  class="line-clamp-2 leading-snug font-black text-white"
                  :class="template === 'typography' ? 'text-xl sm:text-2xl' : 'text-base'"
                >
                  <bdi>{{ target.title }}</bdi>
                </h3>
                <p v-if="target.artistName" class="mt-0.5 truncate text-xs text-white/70">
                  <bdi>{{ target.artistName }}</bdi>
                </p>
                <p v-else-if="target.subtitle" class="mt-0.5 truncate text-xs text-white/60">
                  <bdi>{{ target.subtitle }}</bdi>
                </p>
              </div>

              <!-- Soundwave Visual -->
              <div
                v-if="template === 'soundwave'"
                class="flex h-7 items-center justify-center gap-1"
                aria-hidden="true"
              >
                <span
                  v-for="(bar, idx) in waveBars"
                  :key="idx"
                  class="w-1 rounded-full bg-amber-400"
                  :style="{ height: `${Math.round(6 + bar * 20)}px` }"
                />
              </div>

              <!-- Personal Note -->
              <p
                v-if="template === 'moment' && personalNote.trim()"
                class="line-clamp-2 rounded-xl border border-white/10 bg-white/8 px-3 py-1.5 text-[11px] text-white/90"
              >
                <bdi>{{ personalNote }}</bdi>
              </p>
            </template>
          </div>

          <!-- Footer: MUSE Code + Scannable QR -->
          <div class="relative z-10 flex items-end justify-between gap-2 pt-2">
            <div
              v-if="showMuseCode"
              class="flex h-8 items-center gap-0.5 rounded-lg border border-white/10 bg-white/8 px-2"
              aria-label="MUSE Code"
            >
              <span
                v-for="(bar, idx) in museCodeBars"
                :key="idx"
                class="w-0.5 rounded-full bg-amber-400"
                :style="{ height: `${Math.round(5 + bar * 16)}px` }"
              />
            </div>
            <div v-else />

            <div v-if="showQr" class="rounded-lg bg-white p-1 shadow-md" aria-label="QR Code">
              <svg
                :viewBox="`0 0 ${qrMatrix.length} ${qrMatrix.length}`"
                class="h-11 w-11"
                shape-rendering="crispEdges"
              >
                <template v-for="(row, r) in qrMatrix" :key="r">
                  <template v-for="(cell, c) in row" :key="`${r}-${c}`">
                    <rect v-if="cell" :x="c" :y="r" width="1" height="1" fill="#090a0f" />
                  </template>
                </template>
              </svg>
            </div>
          </div>
        </div>
      </div>

      <!-- Customization & Export Controls (Right) -->
      <div class="flex flex-col justify-between gap-5 lg:col-span-7">
        <div class="space-y-4">
          <!-- Format Selector -->
          <div>
            <p class="mb-2 text-xs font-bold text-white/75">ابعاد کارت</p>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                class="flex min-h-[42px] items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition"
                :class="
                  format === 'story'
                    ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                    : 'border-white/10 bg-white/4 text-white/70 hover:bg-white/8'
                "
                @click="format = 'story'"
              >
                <Smartphone class="h-4 w-4" aria-hidden="true" />
                <span>استوری (۹:۱۶)</span>
              </button>
              <button
                type="button"
                class="flex min-h-[42px] items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition"
                :class="
                  format === 'post'
                    ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                    : 'border-white/10 bg-white/4 text-white/70 hover:bg-white/8'
                "
                @click="format = 'post'"
              >
                <Square class="h-4 w-4" aria-hidden="true" />
                <span>پست مربعی (۱:۱)</span>
              </button>
            </div>
          </div>

          <!-- 6 Visual Templates -->
          <div>
            <p class="mb-2 text-xs font-bold text-white/75">قالب بصری</p>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="tpl in templates"
                :key="tpl.id"
                type="button"
                class="flex min-h-[40px] items-center justify-center rounded-xl border px-2.5 text-xs font-medium transition"
                :class="
                  template === tpl.id
                    ? 'border-amber-400/60 bg-amber-500/15 text-amber-300 font-bold'
                    : 'border-white/10 bg-white/4 text-white/70 hover:bg-white/8 hover:text-white'
                "
                @click="template = tpl.id"
              >
                {{ tpl.label }}
              </button>
            </div>
          </div>

          <!-- Optional Lyric Quote (for lyrics template) -->
          <div v-if="template === 'lyrics'" class="space-y-2">
            <label for="share-lyric-quote" class="block text-xs font-bold text-white/75">
              متن انتخابی روی کارت
            </label>
            <textarea
              id="share-lyric-quote"
              v-model="customLyric"
              dir="auto"
              rows="2"
              placeholder="بیتی از ترانه را بنویسید یا از خطوط پایین انتخاب کنید…"
              class="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white outline-none focus:border-amber-400/60"
            />
            <div
              v-if="target.lyricLines && target.lyricLines.length > 0"
              class="flex flex-wrap gap-1.5"
            >
              <button
                v-for="(line, idx) in target.lyricLines"
                :key="`${idx}-${line}`"
                type="button"
                dir="auto"
                class="max-w-full truncate rounded-lg border px-2.5 py-1 text-[11px] transition"
                :class="
                  customLyric.includes(line)
                    ? 'border-amber-400/60 bg-amber-500/15 text-amber-200 font-semibold'
                    : 'border-white/10 bg-white/4 text-white/70 hover:bg-white/8 hover:text-white'
                "
                @click="customLyric = line"
              >
                {{ line }}
              </button>
            </div>
          </div>

          <!-- Optional Personal Note (for moment template) -->
          <div v-if="template === 'moment'">
            <label for="share-moment-note" class="mb-1.5 block text-xs font-bold text-white/75">
              یادداشت شخصی شما
            </label>
            <input
              id="share-moment-note"
              v-model="personalNote"
              type="text"
              maxlength="90"
              placeholder="مثلاً: بهترین آهنگ برای رانندگی شبانه..."
              class="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400/60"
            />
          </div>

          <!-- Toggles -->
          <div class="flex flex-wrap gap-3 pt-1">
            <label class="inline-flex cursor-pointer items-center gap-2 text-xs text-white/80">
              <input v-model="showQr" type="checkbox" class="accent-amber-400" />
              <span>کد QR هوشمند</span>
            </label>
            <label class="inline-flex cursor-pointer items-center gap-2 text-xs text-white/80">
              <input v-model="showMuseCode" type="checkbox" class="accent-amber-400" />
              <span>کد صوتی میوز</span>
            </label>
            <label class="inline-flex cursor-pointer items-center gap-2 text-xs text-white/80">
              <input v-model="showBranding" type="checkbox" class="accent-amber-400" />
              <span>نشان میوز</span>
            </label>
          </div>
        </div>

        <!-- Export & Share Actions -->
        <div class="space-y-2.5 border-t border-white/8 pt-4">
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              :disabled="exporting"
              class="flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-amber-400 px-5 text-sm font-bold text-black transition hover:bg-amber-300 disabled:opacity-50"
              @click="downloadPng"
            >
              <Loader2 v-if="exporting" class="h-4 w-4 animate-spin" aria-hidden="true" />
              <Download v-else class="h-4 w-4" aria-hidden="true" />
              <span>{{ exporting ? 'در حال ساخت تصویر…' : 'دانلود کارت PNG' }}</span>
            </button>

            <button
              type="button"
              :disabled="exporting"
              class="flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-white/15 bg-white/8 px-5 text-sm font-semibold text-white transition hover:bg-white/14 disabled:opacity-50"
              @click="shareCardOrNative"
            >
              <Share2 class="h-4 w-4" aria-hidden="true" />
              <span>ارسال به استوری / اپ‌ها</span>
            </button>
          </div>

          <!-- Quick Destinations -->
          <div class="grid grid-cols-3 gap-2">
            <a
              :href="telegramShareHref"
              target="_blank"
              rel="noopener noreferrer"
              class="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/4 text-xs font-medium text-white/80 transition hover:bg-white/8 hover:text-white"
            >
              <Send class="h-3.5 w-3.5" aria-hidden="true" />
              <span>تلگرام</span>
            </a>
            <a
              :href="whatsappShareHref"
              target="_blank"
              rel="noopener noreferrer"
              class="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/4 text-xs font-medium text-white/80 transition hover:bg-white/8 hover:text-white"
            >
              <MessageCircle class="h-3.5 w-3.5" aria-hidden="true" />
              <span>واتساپ</span>
            </a>
            <button
              type="button"
              class="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/4 text-xs font-medium text-white/80 transition hover:bg-white/8 hover:text-white"
              @click="copySmartLink"
            >
              <Link2 class="h-3.5 w-3.5" aria-hidden="true" />
              <span>کپی لینک</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Dialog>
</template>

<script setup lang="ts">
import {
  Download,
  Link2,
  Loader2,
  MessageCircle,
  Music,
  Send,
  Share2,
  Smartphone,
  Sparkles,
  Square,
} from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import { computed, ref, watch } from 'vue'

import { useSocialShare } from '@/composables/social/useSocialShare'
import { useAppToast } from '@/composables/useAppToast'

import { encodeQRMatrix, generateMuseCodeBars } from './qrEncoder'
import { renderShareCardBlob, type ShareFormat, type ShareTemplateId } from './shareCardRenderer'

const { copyLink, getShareText, getShareUrl, shareNative, shareStudioOpen, shareStudioTarget } =
  useSocialShare()
const toast = useAppToast()

const target = computed(() => shareStudioTarget.value)
const format = ref<ShareFormat>('story')
const template = ref<ShareTemplateId>('classic')
const showQr = ref(true)
const showMuseCode = ref(true)
const showBranding = ref(true)
const customLyric = ref('')
const personalNote = ref('')
const exporting = ref(false)
const coverFailed = ref(false)

const templates: Array<{ id: ShareTemplateId; label: string }> = [
  { id: 'classic', label: 'کلاسیک' },
  { id: 'lyrics', label: 'متن آهنگ' },
  { id: 'soundwave', label: 'موج صوتی' },
  { id: 'cinematic', label: 'سینمایی' },
  { id: 'moment', label: 'لحظه شنیدن' },
  { id: 'typography', label: 'تایپوگرافی' },
]

watch(target, (val) => {
  coverFailed.value = false
  if (val?.lyricLines?.length) {
    customLyric.value = val.lyricLines.slice(0, 2).join('\n')
  } else {
    customLyric.value = ''
  }
  personalNote.value = ''
  if (val?.type === 'moment') template.value = 'moment'
  else template.value = 'classic'
})

const shareUrl = computed(() => (target.value ? getShareUrl(target.value) : ''))
const shareText = computed(() => (target.value ? getShareText(target.value) : ''))
const qrMatrix = computed(() => encodeQRMatrix(shareUrl.value || 'https://muse.app'))
const museCodeBars = computed(() => generateMuseCodeBars(String(target.value?.id || 'muse'), 18))
const waveBars = computed(() => generateMuseCodeBars(`${target.value?.id || 'muse'}-wave`, 20))

const activeLyricText = computed(() => {
  const txt = customLyric.value.trim()
  if (txt) return txt
  if (target.value?.lyricLines?.length) return target.value.lyricLines.slice(0, 2).join(' / ')
  return `${target.value?.title || ''} — ${target.value?.artistName || 'MUSE'}`
})

const telegramShareHref = computed(
  () =>
    `https://t.me/share/url?url=${encodeURIComponent(shareUrl.value)}&text=${encodeURIComponent(shareText.value)}`,
)
const whatsappShareHref = computed(
  () => `https://wa.me/?text=${encodeURIComponent(`${shareText.value}\n${shareUrl.value}`)}`,
)

async function buildCardBlob(): Promise<Blob> {
  if (!target.value) throw new Error('No share target')
  return renderShareCardBlob({
    artistName: target.value.artistName,
    coverUrl: coverFailed.value ? null : target.value.coverUrl,
    entityId: String(target.value.id),
    format: format.value,
    lyricLines: activeLyricText.value.split('\n').filter(Boolean),
    personalNote: personalNote.value,
    shareUrl: shareUrl.value,
    showBranding: showBranding.value,
    showMuseCode: showMuseCode.value,
    showQr: showQr.value,
    subtitle: target.value.subtitle,
    template: template.value,
    title: target.value.title,
  })
}

function copySmartLink() {
  if (!target.value) return
  void copyLink(target.value)
}

async function downloadPng() {
  if (!target.value || exporting.value) return
  exporting.value = true
  try {
    const blob = await buildCardBlob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `muse-${target.value.type}-${target.value.id}-${format.value}.png`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    toast.success('کارت اشتراک‌گذاری با کیفیت بالا ذخیره شد')
  } catch {
    toast.error('ساخت تصویر با خطا مواجه شد')
  } finally {
    exporting.value = false
  }
}

async function shareCardOrNative() {
  if (!target.value || exporting.value) return
  exporting.value = true
  try {
    const blob = await buildCardBlob()
    const file = new File([blob], `muse-${target.value.type}.png`, { type: 'image/png' })
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        files: [file],
        text: shareText.value,
        title: target.value.title,
        url: shareUrl.value,
      })
    } else {
      shareNative(target.value)
    }
  } catch {
    if (target.value) shareNative(target.value)
  } finally {
    exporting.value = false
  }
}
</script>
