<template>
  <Dialog
    v-model:visible="shareStudioOpen"
    modal
    :draggable="false"
    dir="rtl"
    :style="{ width: 'min(96vw, 58rem)' }"
    :pt="{
      content: 'bg-[#0b0e14] p-4 sm:p-5',
      header: 'border-b border-white/8 bg-[#0b0e14] px-4 py-3.5 text-white sm:px-6',
      root: 'overflow-hidden rounded-3xl border border-white/10 bg-[#0b0e14] shadow-2xl',
    }"
  >
    <template #header>
      <div class="flex items-center gap-2.5">
        <span
          class="flex h-8 w-8 items-center justify-center rounded-xl border border-teal-400/30 bg-teal-400/12 text-teal-300"
        >
          <Sparkles class="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 class="text-sm font-extrabold text-white sm:text-base">استودیوی اشتراک‌گذاری میوز</h2>
          <p class="text-[11px] text-white/50">کارت حرفه‌ای با کیفیت بالا بساز و به اشتراک بگذار</p>
        </div>
      </div>
    </template>

    <div v-if="target" class="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <!-- Live Responsive Preview Column -->
      <div
        class="flex flex-col items-center justify-center rounded-2xl border border-white/8 bg-[#06080c]/85 p-4 lg:col-span-5"
      >
        <ShareCardPreview
          :artist-name="target.artistName"
          :cover-failed="coverFailed"
          :cover-url="target.coverUrl"
          :entity-id="String(target.id)"
          :entity-type="target.type"
          :format="format"
          :lyric-lines="activeLyricLines"
          :personal-note="personalNote"
          :share-url="shareUrl"
          :show-branding="showBranding"
          :show-muse-code="showMuseCode"
          :show-qr="showQr"
          :show-url="showUrl"
          :subtitle="target.subtitle"
          :template="template"
          :theme="resolvedTheme"
          :title="target.title"
          @cover-error="coverFailed = true"
        />

        <div class="mt-3 flex items-center gap-2 text-[11px] text-white/45">
          <span class="rounded-full border border-white/10 bg-white/4 px-2.5 py-0.5">
            {{ formatDimensionsLabel }}
          </span>
          <span v-if="themeId === 'cover'" class="rounded-full border border-white/10 bg-white/4 px-2.5 py-0.5">
            پالت هوشمند کاور
          </span>
        </div>
      </div>

      <!-- Controls & Export Column -->
      <div class="flex flex-col justify-between gap-4 lg:col-span-7">
        <div class="space-y-4">
          <!-- Grouped Control Tabs -->
          <div
            role="tablist"
            aria-label="تنظیمات کارت اشتراک‌گذاری"
            class="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/8 bg-white/[0.03] p-1"
          >
            <button
              v-for="tab in controlTabs"
              :key="tab.id"
              :id="`share-tab-${tab.id}`"
              type="button"
              role="tab"
              :aria-selected="activeTab === tab.id"
              :aria-controls="`share-panel-${tab.id}`"
              class="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition-all"
              :class="
                activeTab === tab.id
                  ? 'bg-teal-400/18 text-teal-300 shadow-sm ring-1 ring-teal-400/35'
                  : 'text-white/60 hover:bg-white/6 hover:text-white'
              "
              @click="activeTab = tab.id"
            >
              <component :is="tab.icon" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span class="truncate">{{ tab.label }}</span>
            </button>
          </div>

          <!-- Animated Tab Panels -->
          <div class="min-h-[210px]">
            <Transition
              mode="out-in"
              enter-active-class="transition duration-150 ease-out"
              enter-from-class="opacity-0 translate-y-1"
              enter-to-class="opacity-100 translate-y-0"
              leave-active-class="transition duration-100 ease-in"
              leave-from-class="opacity-100 translate-y-0"
              leave-to-class="opacity-0 -translate-y-1"
            >
              <!-- TAB 1: قالب / اندازه -->
              <div
                v-if="activeTab === 'layout'"
                id="share-panel-layout"
                key="layout"
                role="tabpanel"
                aria-labelledby="share-tab-layout"
                class="space-y-4"
              >
                <div>
                  <p class="mb-2 text-xs font-bold text-white/75">اندازه و نسبت تصویر</p>
                  <div class="grid grid-cols-3 gap-2">
                    <button
                      v-for="item in SHARE_FORMAT_LIST"
                      :key="item.id"
                      type="button"
                      class="flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-xl border px-2 py-2 text-xs transition"
                      :class="
                        format === item.id
                          ? 'border-teal-400/60 bg-teal-400/14 font-bold text-teal-200'
                          : 'border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/8 hover:text-white'
                      "
                      @click="format = item.id"
                    >
                      <span class="flex items-center gap-1.5">
                        <Smartphone v-if="item.id === 'story'" class="h-3.5 w-3.5" aria-hidden="true" />
                        <Square v-else-if="item.id === 'post'" class="h-3.5 w-3.5" aria-hidden="true" />
                        <RectangleHorizontal v-else class="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{{ item.label }}</span>
                      </span>
                      <span class="text-[10px] opacity-70">{{ item.ratioLabel }}</span>
                    </button>
                  </div>
                </div>

                <div>
                  <p class="mb-2 text-xs font-bold text-white/75">سبک چیدمان</p>
                  <div class="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    <button
                      v-for="tpl in SHARE_TEMPLATE_LIST"
                      :key="tpl.id"
                      type="button"
                      class="flex min-h-[38px] items-center justify-center rounded-xl border px-2 text-[11px] transition"
                      :class="
                        template === tpl.id
                          ? 'border-teal-400/60 bg-teal-400/14 font-bold text-teal-200'
                          : 'border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/8 hover:text-white'
                      "
                      @click="template = tpl.id"
                    >
                      {{ tpl.label }}
                    </button>
                  </div>
                </div>

                <div>
                  <p class="mb-2 text-xs font-bold text-white/75">جزئیات فوتر کارت</p>
                  <div class="flex flex-wrap gap-2">
                    <label
                      class="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-white/80 transition hover:bg-white/8"
                    >
                      <input v-model="showQr" type="checkbox" class="accent-teal-400" />
                      <span>کد QR</span>
                    </label>
                    <label
                      class="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-white/80 transition hover:bg-white/8"
                    >
                      <input v-model="showUrl" type="checkbox" class="accent-teal-400" />
                      <span>آدرس لینک</span>
                    </label>
                    <label
                      class="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-white/80 transition hover:bg-white/8"
                    >
                      <input v-model="showMuseCode" type="checkbox" class="accent-teal-400" />
                      <span>کد صوتی میوز</span>
                    </label>
                    <label
                      class="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-white/80 transition hover:bg-white/8"
                    >
                      <input v-model="showBranding" type="checkbox" class="accent-teal-400" />
                      <span>نشان میوز</span>
                    </label>
                  </div>
                </div>
              </div>

              <!-- TAB 2: رنگ / تم -->
              <div
                v-else-if="activeTab === 'theme'"
                id="share-panel-theme"
                key="theme"
                role="tabpanel"
                aria-labelledby="share-tab-theme"
                class="space-y-3"
              >
                <p class="text-xs font-bold text-white/75">تم و پالت رنگ کارت</p>
                <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    v-for="option in themeOptions"
                    :key="option.id"
                    type="button"
                    class="flex min-h-[54px] items-center gap-3 rounded-2xl border px-3 py-2.5 text-right transition"
                    :class="
                      themeId === option.id
                        ? 'border-teal-400/65 bg-teal-400/12 text-white ring-1 ring-teal-400/30'
                        : 'border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/8 hover:text-white'
                    "
                    @click="themeId = option.id"
                  >
                    <span
                      class="h-8 w-8 shrink-0 rounded-xl border border-white/20 shadow-inner"
                      :style="{ background: option.swatch }"
                      aria-hidden="true"
                    />
                    <span class="min-w-0 flex-1">
                      <span class="block text-xs font-bold">{{ option.label }}</span>
                      <span class="block text-[10px] text-white/50">{{ option.description }}</span>
                    </span>
                    <Check
                      v-if="themeId === option.id"
                      class="h-4 w-4 shrink-0 text-teal-300"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              <!-- TAB 3: متن ترانه -->
              <div
                v-else
                id="share-panel-lyrics"
                key="lyrics"
                role="tabpanel"
                aria-labelledby="share-tab-lyrics"
                class="space-y-3"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-white/85">
                    <input v-model="includeLyrics" type="checkbox" class="h-4 w-4 accent-teal-400" />
                    <span>نمایش متن ترانه روی کارت</span>
                  </label>
                  <span
                    v-if="includeLyrics && activeLyricLines.length > 0"
                    class="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-white/65"
                  >
                    {{ lyricDirectionLabel }} · {{ activeLyricLines.length }} از {{ MAX_LYRIC_LINES }} خط
                  </span>
                </div>

                <div v-if="includeLyrics" class="space-y-2.5">
                  <div>
                    <label for="share-lyric-textarea" class="mb-1 block text-[11px] font-medium text-white/65">
                      متن انتخابی (هر خط یک بیت — حداکثر ۴ خط)
                    </label>
                    <textarea
                      id="share-lyric-textarea"
                      v-model="customLyric"
                      dir="auto"
                      rows="3"
                      placeholder="بیت مورد علاقه‌ات را بنویس یا از خط‌های زیر انتخاب کن…"
                      class="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs leading-relaxed text-white outline-none transition focus:border-teal-400/60"
                    />
                  </div>

                  <div v-if="availableLyricLines.length > 0" class="space-y-1.5">
                    <p class="text-[11px] font-medium text-white/55">
                      انتخاب سریع از متن آهنگ (تا ۴ خط):
                    </p>
                    <div class="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto pe-1">
                      <button
                        v-for="(line, idx) in availableLyricLines"
                        :key="`${idx}-${line}`"
                        type="button"
                        :dir="detectTextDirection(line)"
                        class="max-w-full truncate rounded-lg border px-2.5 py-1 text-[11px] transition"
                        :class="
                          isLineSelected(line)
                            ? 'border-teal-400/60 bg-teal-400/15 font-semibold text-teal-200'
                            : 'border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/8 hover:text-white'
                        "
                        @click="toggleLyricLine(line)"
                      >
                        {{ line }}
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label for="share-personal-note" class="mb-1 block text-[11px] font-medium text-white/65">
                    یادداشت کوتاه (اختیاری)
                  </label>
                  <input
                    id="share-personal-note"
                    v-model="personalNote"
                    dir="auto"
                    type="text"
                    maxlength="90"
                    placeholder="مثلاً: بهترین آهنگ برای رانندگی شبانه…"
                    class="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white outline-none transition focus:border-teal-400/60"
                  />
                </div>
              </div>
            </Transition>
          </div>
        </div>

        <!-- Export & Share Action Bar -->
        <div class="space-y-2.5 border-t border-white/8 pt-4">
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              :disabled="busyAction !== null"
              class="flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-teal-400 px-5 text-sm font-extrabold text-[#041412] transition hover:bg-teal-300 disabled:opacity-55"
              @click="shareCardNative"
            >
              <Loader2 v-if="busyAction === 'share'" class="h-4 w-4 animate-spin" aria-hidden="true" />
              <Share2 v-else class="h-4 w-4" aria-hidden="true" />
              <span>{{ busyAction === 'share' ? 'در حال آماده‌سازی…' : 'اشتراک‌گذاری کارت' }}</span>
            </button>

            <button
              type="button"
              :disabled="busyAction !== null"
              class="flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-white/15 bg-white/8 px-5 text-sm font-bold text-white transition hover:bg-white/14 disabled:opacity-55"
              @click="downloadPng"
            >
              <Loader2 v-if="busyAction === 'download'" class="h-4 w-4 animate-spin" aria-hidden="true" />
              <Download v-else class="h-4 w-4" aria-hidden="true" />
              <span>{{ busyAction === 'download' ? 'در حال ساخت PNG…' : 'دانلود تصویر (PNG)' }}</span>
            </button>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              :disabled="busyAction !== null"
              class="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-white/85 transition hover:bg-white/10 hover:text-white disabled:opacity-55"
              @click="copyCardImage"
            >
              <Loader2 v-if="busyAction === 'copy-image'" class="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <Copy v-else class="h-3.5 w-3.5" aria-hidden="true" />
              <span>کپی تصویر</span>
            </button>

            <button
              type="button"
              class="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-white/85 transition hover:bg-white/10 hover:text-white"
              @click="copyCaptionAndLink"
            >
              <Link2 class="h-3.5 w-3.5" aria-hidden="true" />
              <span>کپی لینک و متن</span>
            </button>
          </div>

          <!-- Quick Share Buttons -->
          <div class="flex items-center gap-2 pt-0.5">
            <span class="shrink-0 text-[11px] font-medium text-white/45">اشتراک سریع:</span>
            <div class="grid flex-1 grid-cols-3 gap-2">
              <a
                :href="quickUrls.telegram"
                target="_blank"
                rel="noopener noreferrer"
                class="flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-2 text-[11px] font-semibold text-white/80 transition hover:border-sky-400/40 hover:bg-sky-400/12 hover:text-sky-200"
              >
                <Send class="h-3.5 w-3.5" aria-hidden="true" />
                <span>تلگرام</span>
              </a>
              <a
                :href="quickUrls.whatsapp"
                target="_blank"
                rel="noopener noreferrer"
                class="flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-2 text-[11px] font-semibold text-white/80 transition hover:border-emerald-400/40 hover:bg-emerald-400/12 hover:text-emerald-200"
              >
                <MessageCircle class="h-3.5 w-3.5" aria-hidden="true" />
                <span>واتساپ</span>
              </a>
              <a
                :href="quickUrls.x"
                target="_blank"
                rel="noopener noreferrer"
                class="flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-2 text-[11px] font-semibold text-white/80 transition hover:border-white/30 hover:bg-white/12 hover:text-white"
              >
                <AtSign class="h-3.5 w-3.5" aria-hidden="true" />
                <span>X</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Dialog>
</template>

<script setup lang="ts">
import {
  AtSign,
  Check,
  Copy,
  Download,
  LayoutGrid,
  Link2,
  Loader2,
  MessageCircle,
  Palette,
  Quote,
  RectangleHorizontal,
  Send,
  Share2,
  Smartphone,
  Sparkles,
  Square,
} from 'lucide-vue-next'
import Dialog from 'primevue/dialog'
import { computed, ref, watch } from 'vue'

import { useSocialShare } from '@/composables/social/useSocialShare'
import { useAlbumColors } from '@/composables/useAlbumColors'
import { useAppToast } from '@/composables/useAppToast'

import ShareCardPreview from './ShareCardPreview.vue'
import { renderShareCardBlob } from './shareCardRenderer'
import {
  buildQuickShareUrls,
  buildShareCaption,
  deriveDynamicThemeFromColor,
  detectTextDirection,
  MAX_LYRIC_LINES,
  normalizeLyricLines,
  sanitizeShareFilename,
  SHARE_FORMAT_LIST,
  SHARE_FORMATS,
  SHARE_TEMPLATE_LIST,
  SHARE_THEMES,
  type ShareFormat,
  type ShareTemplateId,
  type ShareThemeId,
} from './shareConfig'

type BusyAction = 'copy-image' | 'download' | 'share' | null
type ControlTab = 'layout' | 'lyrics' | 'theme'

const { getShareUrl, shareStudioOpen, shareStudioTarget } = useSocialShare()
const toast = useAppToast()

const target = computed(() => shareStudioTarget.value)
const activeTab = ref<ControlTab>('layout')
const format = ref<ShareFormat>('story')
const template = ref<ShareTemplateId>('classic')
const themeId = ref<ShareThemeId>('cover')
const includeLyrics = ref(false)
const showQr = ref(true)
const showUrl = ref(true)
const showMuseCode = ref(true)
const showBranding = ref(true)
const customLyric = ref('')
const personalNote = ref('')
const busyAction = ref<BusyAction>(null)
const coverFailed = ref(false)

const coverUrlRef = computed(() => (coverFailed.value ? null : target.value?.coverUrl ?? null))
const trackIdRef = computed(() =>
  target.value && (target.value.type === 'track' || target.value.type === 'moment')
    ? String(target.value.id)
    : null,
)
const { palette: coverPalette } = useAlbumColors(coverUrlRef, trackIdRef)

const controlTabs = [
  { icon: LayoutGrid, id: 'layout' as const, label: 'قالب / اندازه' },
  { icon: Palette, id: 'theme' as const, label: 'رنگ / تم' },
  { icon: Quote, id: 'lyrics' as const, label: 'متن ترانه' },
]

watch(target, (val) => {
  coverFailed.value = false
  activeTab.value = val?.type === 'moment' ? 'lyrics' : 'layout'
  const cleaned = normalizeLyricLines(val?.lyricLines, 2)
  customLyric.value = cleaned.join('\n')
  personalNote.value = ''
  if (val?.type === 'moment') {
    template.value = 'moment'
    includeLyrics.value = cleaned.length > 0
  } else {
    template.value = 'classic'
    includeLyrics.value = false
  }
})

const availableLyricLines = computed(() => normalizeLyricLines(target.value?.lyricLines, 16))

const activeLyricLines = computed(() => {
  if (!includeLyrics.value) return []
  return normalizeLyricLines(customLyric.value.split('\n'), MAX_LYRIC_LINES)
})

const lyricDirectionLabel = computed(() => {
  const dir = detectTextDirection(activeLyricLines.value.join(' '))
  return dir === 'rtl' ? 'فارسی (RTL)' : 'English (LTR)'
})

const dynamicCoverTheme = computed(() =>
  deriveDynamicThemeFromColor(
    coverPalette.value?.vibrant,
    target.value ? `${target.value.id}-${target.value.title}` : 'muse',
  ),
)

const resolvedTheme = computed(() => {
  if (themeId.value === 'cover') return dynamicCoverTheme.value
  return SHARE_THEMES[themeId.value]
})

const themeOptions = computed(() => [
  {
    description: 'استخراج هوشمند از کاور',
    id: 'cover' as const,
    label: 'رنگ کاور',
    swatch: dynamicCoverTheme.value.swatch,
  },
  {
    description: 'تم امضای تهران پس از تاریکی',
    id: 'obsidian-turquoise' as const,
    label: SHARE_THEMES['obsidian-turquoise'].label,
    swatch: SHARE_THEMES['obsidian-turquoise'].swatch,
  },
  {
    description: 'کنتراست گرم و کلاسیک',
    id: 'warm-amber' as const,
    label: SHARE_THEMES['warm-amber'].label,
    swatch: SHARE_THEMES['warm-amber'].swatch,
  },
  {
    description: 'حال‌وهوای شبانه و رویایی',
    id: 'midnight-violet' as const,
    label: SHARE_THEMES['midnight-violet'].label,
    swatch: SHARE_THEMES['midnight-violet'].swatch,
  },
  {
    description: 'روشن، شفاف و مینیمال',
    id: 'minimal-light' as const,
    label: SHARE_THEMES['minimal-light'].label,
    swatch: SHARE_THEMES['minimal-light'].swatch,
  },
])

const shareUrl = computed(() => (target.value ? getShareUrl(target.value) : ''))

const shareCaption = computed(() => {
  if (!target.value) return ''
  return buildShareCaption({
    artistName: target.value.artistName,
    includeLyrics: includeLyrics.value,
    lyricLines: activeLyricLines.value,
    personalNote: personalNote.value,
    shareUrl: shareUrl.value,
    title: target.value.title,
    type: target.value.type,
  })
})

const quickUrls = computed(() => buildQuickShareUrls(shareUrl.value, shareCaption.value))

const formatDimensionsLabel = computed(() => {
  const spec = SHARE_FORMATS[format.value]
  return `${spec.width}×${spec.height} · ۲x PNG`
})

async function buildCardBlob(): Promise<Blob> {
  if (!target.value) throw new Error('No share target')
  return renderShareCardBlob({
    accentColor: coverPalette.value?.vibrant,
    artistName: target.value.artistName,
    coverUrl: coverFailed.value ? null : target.value.coverUrl,
    entityId: String(target.value.id),
    entityType: target.value.type,
    format: format.value,
    includeLyrics: includeLyrics.value,
    lyricLines: activeLyricLines.value,
    personalNote: personalNote.value,
    pixelRatio: 2,
    shareUrl: shareUrl.value,
    showBranding: showBranding.value,
    showMuseCode: showMuseCode.value,
    showQr: showQr.value,
    showUrl: showUrl.value,
    subtitle: target.value.subtitle,
    template: template.value,
    theme: themeId.value,
    title: target.value.title,
  })
}

async function copyCaptionAndLink() {
  if (!target.value) return
  const payload = shareUrl.value ? `${shareCaption.value}\n\n${shareUrl.value}` : shareCaption.value
  const ok = await writeTextToClipboard(payload)
  if (ok) {
    toast.success('متن و لینک اشتراک‌گذاری کپی شد')
  } else {
    toast.error('کپی کردن متن و لینک انجام نشد')
  }
}

async function copyCardImage() {
  if (!target.value || busyAction.value) return
  busyAction.value = 'copy-image'
  try {
    const canWriteImage =
      typeof navigator !== 'undefined' &&
      typeof navigator.clipboard?.write === 'function' &&
      typeof ClipboardItem !== 'undefined'
    if (!canWriteImage) {
      toast.warn('مرورگر شما از کپی تصویر پشتیبانی نمی‌کند؛ لطفاً گزینه دانلود PNG را بزنید')
      return
    }
    const blob = await buildCardBlob()
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    toast.success('تصویر کارت در کلیپ‌بورد کپی شد')
  } catch {
    toast.warn('کپی مستقیم تصویر ممکن نشد؛ می‌توانید تصویر PNG را دانلود کنید')
  } finally {
    busyAction.value = null
  }
}

async function downloadPng() {
  if (!target.value || busyAction.value) return
  busyAction.value = 'download'
  try {
    const blob = await buildCardBlob()
    const filename = sanitizeShareFilename(target.value.title, target.value.type, format.value)
    triggerBlobDownload(blob, filename)
    toast.success('کارت PNG با کیفیت بالا ذخیره شد')
  } catch {
    toast.error('ساخت تصویر با خطا مواجه شد')
  } finally {
    busyAction.value = null
  }
}

function isLineSelected(line: string): boolean {
  return normalizeLyricLines(customLyric.value.split('\n'), MAX_LYRIC_LINES).includes(line)
}

async function shareCardNative() {
  if (!target.value || busyAction.value) return
  busyAction.value = 'share'
  try {
    const blob = await buildCardBlob()
    const filename = sanitizeShareFilename(target.value.title, target.value.type, format.value)
    const file = new File([blob], filename, { type: 'image/png' })
    const supportsFileShare =
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })

    if (supportsFileShare) {
      await navigator.share({
        files: [file],
        text: shareCaption.value,
        title: target.value.title,
        url: shareUrl.value,
      })
      toast.success('کارت آماده اشتراک‌گذاری شد')
      return
    }

    // Graceful fallback: download PNG + copy caption & URL
    triggerBlobDownload(blob, filename)
    const copied = await writeTextToClipboard(
      shareUrl.value ? `${shareCaption.value}\n\n${shareUrl.value}` : shareCaption.value,
    )
    toast.info(
      copied
        ? 'تصویر دانلود شد و متن و لینک برای اشتراک‌گذاری کپی شدند'
        : 'تصویر PNG کارت دانلود شد',
    )
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    toast.error('اشتراک‌گذاری کارت انجام نشد؛ لطفاً دانلود PNG را امتحان کنید')
  } finally {
    busyAction.value = null
  }
}

function toggleLyricLine(line: string) {
  const current = normalizeLyricLines(customLyric.value.split('\n'), MAX_LYRIC_LINES)
  if (current.includes(line)) {
    customLyric.value = current.filter((l) => l !== line).join('\n')
    return
  }
  if (current.length >= MAX_LYRIC_LINES) {
    toast.warn(`حداکثر ${MAX_LYRIC_LINES} خط از متن ترانه روی کارت نمایش داده می‌شود`)
    return
  }
  customLyric.value = [...current, line].join('\n')
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function writeTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // fall through to execCommand fallback
    }
  }
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    textarea.remove()
    return ok
  } catch {
    return false
  }
}
</script>
