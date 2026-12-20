<template>
  <Teleport to="body">
    <Transition name="search-overlay">
      <div
        v-if="_visible"
        dir="rtl"
        class="fixed inset-0 z-100 flex items-start justify-center px-3 pt-14 sm:px-4 sm:pt-20 md:pt-24"
      >
        <!-- Frosted backdrop -->
        <button
          type="button"
          tabindex="-1"
          aria-label="بستن جستجو"
          class="search-backdrop fixed inset-0 cursor-default border-0 bg-black/65 backdrop-blur-md"
          @click="close"
        />

        <!-- Command palette panel -->
        <div
          ref="panelRef"
          role="dialog"
          aria-modal="true"
          aria-label="جستجو در کاتالوگ"
          class="search-panel relative z-10 flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl"
        >
          <!-- Subtle top ambient glow -->
          <div class="search-panel-glow pointer-events-none" aria-hidden="true" />

          <!-- Command bar -->
          <div class="search-bar relative flex items-center gap-2.5 border-b px-4 py-3 sm:px-5">
            <span class="search-bar-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
              <Loader2
                v-if="searching"
                aria-hidden="true"
                class="h-4.5 w-4.5 animate-spin motion-reduce:animate-none"
              />
              <Search v-else aria-hidden="true" class="h-4.5 w-4.5" />
            </span>

            <input
              ref="inputRef"
              v-model="query"
              type="text"
              role="combobox"
              autocomplete="off"
              enterkeyhint="search"
              inputmode="search"
              spellcheck="false"
              placeholder="جستجوی آهنگ، هنرمند، آلبوم یا پلی‌لیست..."
              aria-label="جستجوی آهنگ، هنرمند، آلبوم یا پلی‌لیست"
              aria-autocomplete="list"
              :aria-controls="resultsListId"
              :aria-expanded="hasQuery && !searching && !noResults"
              :aria-activedescendant="activeDescendantId"
              class="search-input min-w-0 flex-1 border-0 bg-transparent py-1.5 text-start text-[15px] font-medium focus:outline-none focus-visible:outline-none"
              @input="onInput"
              @keydown="onKeydown"
            />

            <button
              v-if="query"
              type="button"
              aria-label="پاک کردن جستجو"
              class="search-icon-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
              @click="clearQuery"
            >
              <X aria-hidden="true" class="h-4 w-4" />
            </button>

            <button
              v-else
              type="button"
              aria-label="بستن جستجو"
              class="search-icon-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:hidden"
              @click="close"
            >
              <X aria-hidden="true" class="h-4 w-4" />
            </button>

            <button
              type="button"
              aria-label="بستن جستجو"
              class="search-kbd-btn hidden shrink-0 items-center rounded-lg border px-2 py-1 font-mono text-[11px] font-medium leading-none sm:inline-flex"
              dir="ltr"
              @click="close"
            >
              Esc
            </button>
          </div>

          <!-- Category filter pills (only when query is non-empty and results exist) -->
          <div
            v-if="hasQuery && !searching && !noResults"
            role="tablist"
            aria-label="فیلتر دسته‌بندی نتایج"
            class="search-tabs flex items-center gap-1.5 overflow-x-auto border-b px-4 py-2.5 sm:px-5"
          >
            <button
              v-for="tab in categoryTabs"
              :key="tab.id"
              type="button"
              role="tab"
              :aria-selected="activeTab === tab.id"
              :disabled="tab.id !== 'all' && tab.count === 0"
              class="search-tab inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium"
              :class="{
                'is-active': activeTab === tab.id,
                'is-empty': tab.id !== 'all' && tab.count === 0,
              }"
              @click="setActiveTab(tab.id)"
            >
              <span>{{ tab.label }}</span>
              <span class="search-tab-count rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums">
                {{ toPersianDigits(tab.count) }}
              </span>
            </button>
          </div>

          <!-- Scrollable body -->
          <div
            :id="resultsListId"
            class="scroll-bar min-h-0 flex-1 overflow-y-auto overscroll-contain"
            aria-live="polite"
          >
            <!-- Empty query: Recent & Suggestions -->
            <div v-if="!hasQuery && !searching" class="space-y-6 p-4 sm:p-5">
              <section v-if="recentTerms.length">
                <div class="mb-3 flex items-center justify-between">
                  <h3 class="search-section-title flex items-center gap-1.5 text-xs font-semibold">
                    <History aria-hidden="true" class="h-3.5 w-3.5" />
                    <span>جستجوهای اخیر</span>
                  </h3>
                  <button
                    type="button"
                    class="search-clear-btn text-xs font-medium hover:underline"
                    @click="clearRecent"
                  >
                    پاک کردن
                  </button>
                </div>

                <div class="flex flex-wrap gap-2">
                  <div
                    v-for="term in recentTerms"
                    :key="term"
                    class="search-recent-chip inline-flex max-w-full items-center overflow-hidden rounded-full border"
                  >
                    <button
                      type="button"
                      class="flex min-w-0 items-center gap-2 py-1.5 ps-3.5 pe-2 text-start text-xs font-medium"
                      @click="applyQuickQuery(term)"
                    >
                      <History aria-hidden="true" class="search-chip-icon h-3.5 w-3.5 shrink-0" />
                      <span class="truncate">{{ term }}</span>
                    </button>
                    <button
                      type="button"
                      :aria-label="`حذف ${term} از جستجوهای اخیر`"
                      class="search-chip-remove flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                      @click="removeRecent(term)"
                    >
                      <X aria-hidden="true" class="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </section>

              <section>
                <h3 class="search-section-title mb-3 flex items-center gap-1.5 text-xs font-semibold">
                  <Sparkles aria-hidden="true" class="h-3.5 w-3.5" />
                  <span>پیشنهادها</span>
                </h3>
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="suggestion in suggestions"
                    :key="suggestion"
                    type="button"
                    class="search-suggestion-chip rounded-full border px-3.5 py-1.5 text-xs font-medium"
                    @click="applyQuickQuery(suggestion)"
                  >
                    {{ suggestion }}
                  </button>
                </div>
              </section>
            </div>

            <!-- Loading state -->
            <div v-else-if="searching" class="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
              <div class="search-loading-ring flex h-12 w-12 items-center justify-center rounded-2xl">
                <Loader2
                  aria-hidden="true"
                  class="h-5 w-5 animate-spin motion-reduce:animate-none"
                />
              </div>
              <p class="search-muted-text text-sm font-medium">در حال جستجو...</p>
            </div>

            <!-- No results state -->
            <div v-else-if="noResults" class="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
              <div class="search-empty-icon flex h-14 w-14 items-center justify-center rounded-2xl border">
                <Search aria-hidden="true" class="h-6 w-6" />
              </div>
              <div class="space-y-1">
                <p class="search-title-text text-sm font-semibold">نتیجه‌ای پیدا نشد</p>
                <p class="search-muted-text text-xs">
                  عبارت دیگری را امتحان کن
                </p>
              </div>
            </div>

            <!-- Results -->
            <div v-else class="space-y-4 p-3 sm:p-4">
              <!-- Top Result (only in 'all' tab) -->
              <section v-if="showTopResult && topTrack" class="px-1">
                <h3 class="search-section-title mb-2 px-1 text-xs font-semibold">نتیجه برتر</h3>
                <button
                  :id="optionDomId('track', 0)"
                  :ref="(el) => setItemRef('track', 0, el)"
                  type="button"
                  class="search-top-card group relative flex w-full items-center gap-3.5 overflow-hidden rounded-2xl border p-3 text-start sm:gap-4 sm:p-3.5"
                  :class="{
                    'is-highlighted': highlightedIndex === 'track-0',
                    'is-playing': isCurrentTrack(topTrack.id),
                  }"
                  @click="selectTrack(topTrack)"
                  @focus="highlightedIndex = 'track-0'"
                  @mouseenter="highlightedIndex = 'track-0'"
                >
                  <div class="search-top-glow pointer-events-none" aria-hidden="true" />

                  <span
                    class="search-cover relative block h-16 w-16 shrink-0 overflow-hidden rounded-2xl shadow-lg sm:h-[72px] sm:w-[72px]"
                  >
                    <img
                      v-if="hasValidCover('track', topTrack.id, topTrack.coverUrl)"
                      :src="resolveMedia(topTrack.coverUrl)!"
                      :alt="topTrack.title"
                      loading="lazy"
                      class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      @error="onCoverError('track', topTrack.id, $event)"
                    />
                    <span v-else class="search-cover-fallback flex h-full w-full items-center justify-center">
                      <Music aria-hidden="true" class="h-6 w-6" />
                    </span>
                  </span>

                  <span class="relative z-10 min-w-0 flex-1 space-y-1 text-start">
                    <span class="flex items-center gap-2">
                      <span
                        class="search-top-badge inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      >
                        <span v-if="isPlayingTrack(topTrack.id)" class="inline-flex h-2.5 items-end gap-0.5" aria-hidden="true">
                          <span class="search-eq-bar eq-bar eq-bar-1 w-0.5 rounded-full" />
                          <span class="search-eq-bar eq-bar eq-bar-2 w-0.5 rounded-full" />
                          <span class="search-eq-bar eq-bar eq-bar-3 w-0.5 rounded-full" />
                        </span>
                        <span>{{ isCurrentTrack(topTrack.id) ? 'در حال پخش' : 'آهنگ برتر' }}</span>
                      </span>
                      <span
                        v-if="topTrack.durationSeconds"
                        dir="ltr"
                        class="search-subtle-text text-[11px] tabular-nums"
                      >
                        {{ formatTimePersian(topTrack.durationSeconds) }}
                      </span>
                    </span>
                    <span class="search-title-text block truncate text-base font-bold leading-snug">
                      {{ topTrack.title }}
                    </span>
                    <span class="search-muted-text block truncate text-xs font-medium">
                      {{ getTrackArtist(topTrack) }}
                    </span>
                  </span>

                  <span
                    class="search-top-play relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-lg sm:h-12 sm:w-12"
                    aria-hidden="true"
                  >
                    <Play class="h-4.5 w-4.5 fill-current -ms-0.5" />
                  </span>
                </button>
              </section>

              <!-- Tracks list -->
              <section v-if="visibleTracks.length" class="space-y-1">
                <h3 class="search-section-title mb-1.5 px-2 text-xs font-semibold">آهنگ‌ها</h3>
                <button
                  v-for="{ index, item } in visibleTracks"
                  :id="optionDomId('track', index)"
                  :key="item.id"
                  :ref="(el) => setItemRef('track', index, el)"
                  type="button"
                  class="search-row group relative flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-start"
                  :class="{
                    'is-highlighted': highlightedIndex === `track-${index}`,
                    'is-playing': isCurrentTrack(item.id),
                  }"
                  @click="selectTrack(item)"
                  @focus="highlightedIndex = `track-${index}`"
                  @mouseenter="highlightedIndex = `track-${index}`"
                >
                  <span
                    v-if="isCurrentTrack(item.id)"
                    class="search-playing-bar absolute inset-y-2.5 inset-s-1 w-0.5 rounded-full"
                    aria-hidden="true"
                  />

                  <span class="search-cover relative block h-11 w-11 shrink-0 overflow-hidden rounded-xl">
                    <img
                      v-if="hasValidCover('track', item.id, item.coverUrl)"
                      :src="resolveMedia(item.coverUrl)!"
                      :alt="item.title"
                      loading="lazy"
                      class="h-full w-full object-cover"
                      @error="onCoverError('track', item.id, $event)"
                    />
                    <span v-else class="search-cover-fallback flex h-full w-full items-center justify-center">
                      <Music aria-hidden="true" class="h-4 w-4" />
                    </span>

                    <span
                      class="search-row-play absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 backdrop-blur-[1px] transition-opacity duration-150 group-hover:opacity-100"
                      :class="{ 'opacity-100': isPlayingTrack(item.id) }"
                      aria-hidden="true"
                    >
                      <span v-if="isPlayingTrack(item.id)" class="inline-flex h-3.5 items-end gap-0.5">
                        <span class="search-eq-bar eq-bar eq-bar-1 w-0.5 rounded-full" />
                        <span class="search-eq-bar eq-bar eq-bar-2 w-0.5 rounded-full" />
                        <span class="search-eq-bar eq-bar eq-bar-3 w-0.5 rounded-full" />
                      </span>
                      <Play v-else class="h-4 w-4 fill-current text-white" />
                    </span>
                  </span>

                  <span class="min-w-0 flex-1 text-start">
                    <span class="search-row-title block truncate text-sm font-semibold leading-snug">
                      {{ item.title }}
                    </span>
                    <span class="search-muted-text block truncate text-xs">
                      {{ getTrackArtist(item) }}
                    </span>
                  </span>

                  <span
                    v-if="item.durationSeconds"
                    dir="ltr"
                    class="search-subtle-text shrink-0 text-xs tabular-nums"
                  >
                    {{ formatTimePersian(item.durationSeconds) }}
                  </span>
                </button>
              </section>

              <!-- Artists -->
              <section v-if="visibleArtists.length" class="space-y-1">
                <h3 class="search-section-title mb-1.5 px-2 text-xs font-semibold">هنرمندان</h3>
                <RouterLink
                  v-for="(item, i) in visibleArtists"
                  :id="optionDomId('artist', i)"
                  :key="item.id"
                  :ref="(el) => setItemRef('artist', i, el)"
                  :to="`/artist/${item.id}`"
                  class="search-row group flex items-center gap-3 rounded-2xl px-2.5 py-2 text-start"
                  :class="{ 'is-highlighted': highlightedIndex === `artist-${i}` }"
                  @click="closeForNavigation"
                  @focus="highlightedIndex = `artist-${i}`"
                  @mouseenter="highlightedIndex = `artist-${i}`"
                >
                  <span class="search-cover search-artist-ring block h-11 w-11 shrink-0 overflow-hidden rounded-full">
                    <img
                      v-if="hasValidCover('artist', item.id, item.imageUrl)"
                      :src="resolveMedia(item.imageUrl)!"
                      :alt="item.name"
                      loading="lazy"
                      class="h-full w-full object-cover"
                      @error="onCoverError('artist', item.id, $event)"
                    />
                    <span v-else class="search-cover-fallback flex h-full w-full items-center justify-center">
                      <User aria-hidden="true" class="h-4.5 w-4.5" />
                    </span>
                  </span>

                  <span class="min-w-0 flex-1 text-start">
                    <span class="flex items-center gap-1.5">
                      <span class="search-title-text truncate text-sm font-semibold leading-snug">
                        {{ item.name }}
                      </span>
                      <BadgeCheck
                        v-if="item.isVerified"
                        aria-label="هنرمند تاییدشده"
                        class="search-verified h-3.5 w-3.5 shrink-0"
                      />
                    </span>
                    <span class="search-muted-text block truncate text-xs">
                      {{ formatArtistSubtitle(item.monthlyListeners) }}
                    </span>
                  </span>

                  <ChevronLeft
                    aria-hidden="true"
                    class="search-row-chevron h-4 w-4 shrink-0 transition-transform duration-150 group-hover:-translate-x-0.5"
                  />
                </RouterLink>
              </section>

              <!-- Albums -->
              <section v-if="visibleAlbums.length" class="space-y-1">
                <h3 class="search-section-title mb-1.5 px-2 text-xs font-semibold">آلبوم‌ها</h3>
                <RouterLink
                  v-for="(item, i) in visibleAlbums"
                  :id="optionDomId('album', i)"
                  :key="item.id"
                  :ref="(el) => setItemRef('album', i, el)"
                  :to="`/album/${item.id}`"
                  class="search-row group flex items-center gap-3 rounded-2xl px-2.5 py-2 text-start"
                  :class="{ 'is-highlighted': highlightedIndex === `album-${i}` }"
                  @click="closeForNavigation"
                  @focus="highlightedIndex = `album-${i}`"
                  @mouseenter="highlightedIndex = `album-${i}`"
                >
                  <span class="search-cover block h-11 w-11 shrink-0 overflow-hidden rounded-xl">
                    <img
                      v-if="hasValidCover('album', item.id, item.coverUrl)"
                      :src="resolveMedia(item.coverUrl)!"
                      :alt="item.title"
                      loading="lazy"
                      class="h-full w-full object-cover"
                      @error="onCoverError('album', item.id, $event)"
                    />
                    <span v-else class="search-cover-fallback flex h-full w-full items-center justify-center">
                      <Disc3 aria-hidden="true" class="h-4.5 w-4.5" />
                    </span>
                  </span>

                  <span class="min-w-0 flex-1 text-start">
                    <span class="search-title-text block truncate text-sm font-semibold leading-snug">
                      {{ item.title }}
                    </span>
                    <span class="search-muted-text block truncate text-xs">
                      {{ getAlbumSubtitle(item) }}
                    </span>
                  </span>

                  <ChevronLeft
                    aria-hidden="true"
                    class="search-row-chevron h-4 w-4 shrink-0 transition-transform duration-150 group-hover:-translate-x-0.5"
                  />
                </RouterLink>
              </section>

              <!-- Playlists -->
              <section v-if="visiblePlaylists.length" class="space-y-1">
                <h3 class="search-section-title mb-1.5 px-2 text-xs font-semibold">پلی‌لیست‌ها</h3>
                <RouterLink
                  v-for="(item, i) in visiblePlaylists"
                  :id="optionDomId('playlist', i)"
                  :key="item.id"
                  :ref="(el) => setItemRef('playlist', i, el)"
                  :to="{ name: 'playlist.detail', params: { id: item.id } }"
                  class="search-row group flex items-center gap-3 rounded-2xl px-2.5 py-2 text-start"
                  :class="{ 'is-highlighted': highlightedIndex === `playlist-${i}` }"
                  @click="closeForNavigation"
                  @focus="highlightedIndex = `playlist-${i}`"
                  @mouseenter="highlightedIndex = `playlist-${i}`"
                >
                  <span class="search-cover search-playlist-cover block h-11 w-11 shrink-0 overflow-hidden rounded-xl">
                    <img
                      v-if="hasValidCover('playlist', item.id, item.coverUrl)"
                      :src="resolveMedia(item.coverUrl)!"
                      :alt="item.name"
                      loading="lazy"
                      class="h-full w-full object-cover"
                      @error="onCoverError('playlist', item.id, $event)"
                    />
                    <span v-else class="flex h-full w-full items-center justify-center">
                      <ListMusic aria-hidden="true" class="search-playlist-icon h-4.5 w-4.5" />
                    </span>
                  </span>

                  <span class="min-w-0 flex-1 text-start">
                    <span class="search-title-text block truncate text-sm font-semibold leading-snug">
                      {{ item.name }}
                    </span>
                    <span class="search-muted-text block truncate text-xs">
                      {{ item.description || 'پلی‌لیست' }}
                    </span>
                  </span>

                  <ChevronLeft
                    aria-hidden="true"
                    class="search-row-chevron h-4 w-4 shrink-0 transition-transform duration-150 group-hover:-translate-x-0.5"
                  />
                </RouterLink>
              </section>
            </div>
          </div>

          <!-- Footer keyboard hints -->
          <footer
            class="search-footer flex items-center justify-between gap-3 border-t px-4 py-2.5 text-[11px] sm:px-5"
          >
            <div class="flex flex-wrap items-center gap-3 sm:gap-4">
              <span class="inline-flex items-center gap-1.5">
                <kbd dir="ltr" class="search-footer-kbd rounded-md border px-1.5 py-0.5 font-mono text-[10px] leading-none">
                  ↑↓
                </kbd>
                <span>ناوبری</span>
              </span>
              <span class="inline-flex items-center gap-1.5">
                <kbd dir="ltr" class="search-footer-kbd rounded-md border px-1.5 py-0.5 font-mono text-[10px] leading-none">
                  ↵
                </kbd>
                <span>انتخاب</span>
              </span>
              <span class="inline-flex items-center gap-1.5">
                <kbd dir="ltr" class="search-footer-kbd rounded-md border px-1.5 py-0.5 font-mono text-[10px] leading-none">
                  Esc
                </kbd>
                <span>بستن</span>
              </span>
            </div>

            <span
              v-if="hasQuery && !searching && !noResults"
              class="search-subtle-text hidden shrink-0 tabular-nums sm:inline"
            >
              {{ toPersianDigits(totalResultsCount) }} نتیجه
            </span>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import {
  BadgeCheck,
  ChevronLeft,
  Disc3,
  History,
  ListMusic,
  Loader2,
  Music,
  Play,
  Search,
  Sparkles,
  User,
  X,
} from 'lucide-vue-next'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import type { UseRequestConfig } from '@/plugins/client/types'

import { usePlayer } from '@/composables/player'
import { useRecentSearches } from '@/composables/search/useRecentSearches'
import { useAppToast } from '@/composables/useAppToast'
import { buildPlaybackTrack } from '@/factories/playbackTrack'
import { type SearchResult, useSearchApi } from '@/services/api/catalog/search'
import { normalizeMediaUrl } from '@/utils/helpers'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

type CategoryTab = 'albums' | 'all' | 'artists' | 'playlists' | 'tracks'
type SearchAlbum = SearchResult['albums'][number]
type SearchGroup = 'album' | 'artist' | 'playlist' | 'track'
type SearchTrack = SearchResult['tracks'][number]

const PERSIAN_NORMALIZE: Record<string, string> = {
  آ: 'ا',
  أ: 'ا',
  ٱ: 'ا',
  ؤ: 'و',
  إ: 'ا',
  ئ: 'ی',
  ة: 'ه',
  ك: 'ک',
  ڪ: 'ک',
  ګ: 'ک',
  ۀ: 'ه',
  ى: 'ی',
  ي: 'ی',
  ۍ: 'ی',
  ێ: 'ی',
  ے: 'ی',
  ۓ: 'ی',
}

const UNKNOWN_ARTIST = 'هنرمند ناشناس'
const LEGACY_RECENT_KEY = 'music_recent_searches'
const resultsListId = 'search-overlay-results'

const suggestions = [
  'پاپ',
  'سنتی',
  'کلاسیک',
  'الکترونیک',
  'راک',
  'لو-فای',
  'بی‌کلام',
  'آرامش‌بخش',
  'پرطرفدار',
]

const props = defineProps<{ visible: boolean }>()
const emit = defineEmits<{ 'update:visible': [value: boolean] }>()

const router = useRouter()
const player = usePlayer()
const searchApi = useSearchApi()
const toast = useAppToast()
const {
  addRecentSearch,
  clearRecentSearches,
  recentSearches,
  removeRecentSearch,
} = useRecentSearches()

const _visible = ref(false)
const activeTab = ref<CategoryTab>('all')
const failedCovers = ref<Record<string, boolean>>({})
const highlightedIndex = ref<null | string>(null)
const inputRef = ref<HTMLInputElement | null>(null)
const noResults = ref(false)
const panelRef = ref<HTMLElement | null>(null)
const query = ref('')
const recentTerms = ref<string[]>([])
const results = ref<SearchResult>({
  albums: [],
  artists: [],
  playlists: [],
  tracks: [],
})
const searching = ref(false)

let abortController: AbortController | null = null
let debounceTimer: null | ReturnType<typeof setTimeout> = null
let itemRefs: Record<string, HTMLElement> = {}
let previouslyFocused: HTMLElement | null = null
let pushedHistoryState = false

const hasQuery = computed(() => query.value.trim().length > 0)

const totalResultsCount = computed(
  () =>
    results.value.tracks.length +
    results.value.artists.length +
    results.value.albums.length +
    results.value.playlists.length,
)

const categoryTabs = computed<{ count: number; id: CategoryTab; label: string }[]>(() => [
  { count: totalResultsCount.value, id: 'all', label: 'همه' },
  { count: results.value.tracks.length, id: 'tracks', label: 'آهنگ‌ها' },
  { count: results.value.artists.length, id: 'artists', label: 'هنرمندان' },
  { count: results.value.albums.length, id: 'albums', label: 'آلبوم‌ها' },
  { count: results.value.playlists.length, id: 'playlists', label: 'پلی‌لیست‌ها' },
])

const showTopResult = computed(() => activeTab.value === 'all' && results.value.tracks.length > 0)
const topTrack = computed<null | SearchTrack>(() => results.value.tracks[0] ?? null)

const visibleTracks = computed<{ index: number; item: SearchTrack }[]>(() => {
  if (activeTab.value === 'all') {
    return results.value.tracks.slice(1, 5).map((item, offset) => ({
      index: offset + 1,
      item,
    }))
  }
  if (activeTab.value === 'tracks') {
    return results.value.tracks.slice(0, 12).map((item, index) => ({
      index,
      item,
    }))
  }
  return []
})

const visibleArtists = computed(() => {
  if (activeTab.value === 'all') return results.value.artists.slice(0, 3)
  if (activeTab.value === 'artists') return results.value.artists.slice(0, 10)
  return []
})

const visibleAlbums = computed(() => {
  if (activeTab.value === 'all') return results.value.albums.slice(0, 3)
  if (activeTab.value === 'albums') return results.value.albums.slice(0, 10)
  return []
})

const visiblePlaylists = computed(() => {
  if (activeTab.value === 'all') return results.value.playlists.slice(0, 3)
  if (activeTab.value === 'playlists') return results.value.playlists.slice(0, 10)
  return []
})

const activeDescendantId = computed(() => {
  if (!highlightedIndex.value) return undefined
  return `search-opt-${highlightedIndex.value}`
})

watch(
  () => props.visible,
  (v) => {
    if (v === _visible.value) return
    if (v) open()
    else close()
  },
)

watch(_visible, (v) => {
  emit('update:visible', v)
})

function activateHighlight() {
  if (!highlightedIndex.value) {
    if (hasQuery.value) {
      if (debounceTimer) clearTimeout(debounceTimer)
      doSearch()
    }
    return
  }

  const [group, indexStr] = highlightedIndex.value.split('-')
  const i = Number(indexStr)
  if (Number.isNaN(i)) return

  if (group === 'track') {
    const item = results.value.tracks[i]
    if (item) selectTrack(item)
  } else if (group === 'artist') {
    const item = results.value.artists[i]
    if (item) {
      closeForNavigation()
      void router.push(`/artist/${item.id}`)
    }
  } else if (group === 'album') {
    const item = results.value.albums[i]
    if (item) {
      closeForNavigation()
      void router.push(`/album/${item.id}`)
    }
  } else if (group === 'playlist') {
    const item = results.value.playlists[i]
    if (item) {
      closeForNavigation()
      void router.push({ name: 'playlist.detail', params: { id: item.id } })
    }
  }
}

function applyQuickQuery(term: string) {
  query.value = term
  activeTab.value = 'all'
  highlightedIndex.value = null
  if (debounceTimer) clearTimeout(debounceTimer)
  doSearch()
  nextTick(() => inputRef.value?.focus())
}

function clearQuery() {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
  abortController?.abort()
  query.value = ''
  activeTab.value = 'all'
  resetResults()
  nextTick(() => inputRef.value?.focus())
}

function clearRecent() {
  try {
    clearRecentSearches()
    localStorage.removeItem(LEGACY_RECENT_KEY)
    recentTerms.value = []
  } catch (err: unknown) {
    toast.apiError(err, 'خطا در پاک کردن جستجوهای اخیر')
  }
}

function close() {
  closeOverlay(false)
}

function closeForNavigation() {
  pushedHistoryState = false
  closeOverlay(true)
}

function closeOverlay(fromPopstate: boolean) {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
  abortController?.abort()
  if (!_visible.value) return
  _visible.value = false
  if (pushedHistoryState) {
    pushedHistoryState = false
    if (!fromPopstate && window.history.state?.searchOverlay) {
      window.history.back()
    }
  }
  nextTick(() => {
    if (previouslyFocused && document.contains(previouslyFocused)) {
      previouslyFocused.focus()
    }
    previouslyFocused = null
  })
}

function coverKey(group: SearchGroup, id: number | string) {
  return `${group}-${id}`
}

async function doSearch() {
  const raw = query.value.trim()
  const normalized = normalizePersianQuery(raw)

  if (!normalized) {
    resetResults()
    searching.value = false
    return
  }

  abortController?.abort()
  const currentController = new AbortController()
  abortController = currentController

  searching.value = true
  noResults.value = false
  failedCovers.value = {}
  itemRefs = {}
  highlightedIndex.value = null

  try {
    const res = await searchApi.searchCatalog({ limit: 20, query: normalized }, {
      signal: currentController.signal,
    } as UseRequestConfig<SearchResult>)

    if (currentController.signal.aborted) return

    results.value = {
      albums: res.albums ?? [],
      artists: res.artists ?? [],
      playlists: res.playlists ?? [],
      tracks: res.tracks ?? [],
    }

    const empty = totalResultsCount.value === 0
    noResults.value = empty

    if (
      activeTab.value !== 'all' &&
      results.value[activeTab.value].length === 0
    ) {
      activeTab.value = 'all'
    }

    if (!empty) {
      saveRecent(raw)
    }
  } catch (err: unknown) {
    const abortErr = err as { code?: string; name?: string }
    if (
      currentController.signal.aborted ||
      abortErr?.name === 'AbortError' ||
      abortErr?.code === 'ERR_CANCELED'
    ) {
      return
    }
    toast.apiError(err, 'خطا در جستجو')
    results.value = { albums: [], artists: [], playlists: [], tracks: [] }
    noResults.value = true
  } finally {
    if (abortController === currentController) {
      searching.value = false
    }
  }
}

function formatArtistSubtitle(monthlyListeners?: number) {
  if (!monthlyListeners || monthlyListeners <= 0) return 'هنرمند'
  if (monthlyListeners >= 1_000_000) {
    const num = (monthlyListeners / 1_000_000).toFixed(1).replace(/\.0$/, '')
    return `${toPersianDigits(num)} میلیون شنونده ماهانه`
  }
  if (monthlyListeners >= 1_000) {
    const num = (monthlyListeners / 1_000).toFixed(1).replace(/\.0$/, '')
    return `${toPersianDigits(num)} هزار شنونده ماهانه`
  }
  return `${toPersianDigits(monthlyListeners)} شنونده ماهانه`
}

function getAlbumSubtitle(album: SearchAlbum) {
  const artist = album.artists?.map((a) => a.name).filter(Boolean).join('، ')
  const yearMatch = album.releaseDate?.slice(0, 4)
  const year = yearMatch && /^\d{4}$/.test(yearMatch) ? toPersianDigits(yearMatch) : ''
  if (artist && year) return `${artist} · ${year}`
  if (artist) return artist
  if (year) return `آلبوم · ${year}`
  return 'آلبوم'
}

function getFlatItems(): { el?: HTMLElement; key: string }[] {
  const flat: { el?: HTMLElement; key: string }[] = []

  if (showTopResult.value && topTrack.value) {
    flat.push({ el: itemRefs['track-0'], key: 'track-0' })
  }

  for (const entry of visibleTracks.value) {
    const key = `track-${entry.index}`
    flat.push({ el: itemRefs[key], key })
  }

  visibleArtists.value.forEach((_, i) => {
    const key = `artist-${i}`
    flat.push({ el: itemRefs[key], key })
  })

  visibleAlbums.value.forEach((_, i) => {
    const key = `album-${i}`
    flat.push({ el: itemRefs[key], key })
  })

  visiblePlaylists.value.forEach((_, i) => {
    const key = `playlist-${i}`
    flat.push({ el: itemRefs[key], key })
  })

  return flat
}

function getTrackArtist(track: SearchTrack) {
  const joined = track.artists?.map((a) => a.name).filter(Boolean).join('، ')
  return joined || UNKNOWN_ARTIST
}

function hasValidCover(group: SearchGroup, id: number | string, url?: null | string) {
  return Boolean(resolveMedia(url) && !failedCovers.value[coverKey(group, id)])
}

function isCurrentTrack(id: number | string) {
  return player.currentTrack.value?.id === String(id)
}

function isPlayingTrack(id: number | string) {
  return isCurrentTrack(id) && player.isPlaying.value
}

function loadRecent() {
  try {
    const stored = recentSearches.value.map((entry) => entry.query).filter(Boolean)
    if (stored.length) {
      recentTerms.value = stored
      return
    }
    const legacyRaw = localStorage.getItem(LEGACY_RECENT_KEY)
    if (!legacyRaw) {
      recentTerms.value = []
      return
    }
    const parsed = JSON.parse(legacyRaw) as unknown
    if (Array.isArray(parsed)) {
      const cleaned = parsed.filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
      recentTerms.value = cleaned.slice(0, 5)
    } else {
      recentTerms.value = []
    }
  } catch (err: unknown) {
    toast.apiError(err, 'خطا در بارگذاری جستجوهای اخیر')
    recentTerms.value = []
  }
}

function moveHighlight(dir: number) {
  const flat = getFlatItems()
  if (!flat.length) return
  const currentIdx = flat.findIndex((item) => item.key === highlightedIndex.value)
  let next = currentIdx === -1 ? (dir > 0 ? 0 : flat.length - 1) : currentIdx + dir
  if (next < 0) next = flat.length - 1
  if (next >= flat.length) next = 0
  const target = flat[next]
  if (!target) return
  highlightedIndex.value = target.key
  target.el?.scrollIntoView?.({ block: 'nearest' })
}

function normalizePersianQuery(q: string): string {
  let normalized = ''
  for (const ch of q) {
    normalized += PERSIAN_NORMALIZE[ch] ?? ch
  }
  return normalized.trim()
}

function onCoverError(group: SearchGroup, id: number | string, e: Event) {
  const img = e.currentTarget as HTMLImageElement | null
  if (img && !img.dataset?.retried && img.src.includes('localhost:8080')) {
    img.dataset.retried = 'true'
    try {
      const url = new URL(img.src)
      img.src = url.pathname + url.search
      return
    } catch {
      // Fall through to icon fallback
    }
  }
  failedCovers.value[coverKey(group, id)] = true
}

function onInput() {
  if (debounceTimer) clearTimeout(debounceTimer)
  highlightedIndex.value = null
  if (!query.value.trim()) {
    abortController?.abort()
    searching.value = false
    resetResults()
    return
  }
  debounceTimer = setTimeout(doSearch, 250)
}

function onKeybind(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    if (_visible.value) close()
    else open()
    return
  }

  if (e.key === 'Escape' && _visible.value) {
    e.preventDefault()
    close()
    return
  }

  const target = e.target as HTMLElement | null
  const isEditable =
    ['INPUT', 'SELECT', 'TEXTAREA'].includes(target?.tagName || '') ||
    Boolean(target?.isContentEditable)
  if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isEditable) {
    if (!_visible.value) {
      e.preventDefault()
      open()
    }
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.preventDefault()
    close()
    return
  }
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    moveHighlight(1)
    return
  }
  if (e.key === 'ArrowUp') {
    e.preventDefault()
    moveHighlight(-1)
    return
  }
  if (e.key === 'Enter') {
    e.preventDefault()
    activateHighlight()
  }
}

function onPopState() {
  if (_visible.value) {
    closeOverlay(true)
  }
}

function open() {
  if (_visible.value) return
  previouslyFocused =
    document.activeElement instanceof HTMLElement ? document.activeElement : null
  _visible.value = true
  query.value = ''
  activeTab.value = 'all'
  resetResults()
  loadRecent()
  nextTick(() => inputRef.value?.focus())
  window.history.pushState({ ...(window.history.state ?? {}), searchOverlay: true }, '')
  pushedHistoryState = true
}

function optionDomId(group: SearchGroup, index: number) {
  return `search-opt-${group}-${index}`
}

function removeRecent(term: string) {
  removeRecentSearch(term)
  recentTerms.value = recentTerms.value.filter(
    (entry) => entry.toLowerCase() !== term.toLowerCase(),
  )
}

function resetResults() {
  results.value = { albums: [], artists: [], playlists: [], tracks: [] }
  noResults.value = false
  highlightedIndex.value = null
  failedCovers.value = {}
  itemRefs = {}
}

function resolveMedia(url?: null | string) {
  return normalizeMediaUrl(url)
}

function saveRecent(term: string) {
  const cleaned = term.trim()
  if (!cleaned) return
  try {
    addRecentSearch(cleaned)
    recentTerms.value = recentSearches.value.map((entry) => entry.query)
  } catch (err: unknown) {
    toast.apiError(err, 'خطا در ذخیره جستجوهای اخیر')
  }
}

function selectTrack(track: SearchTrack) {
  const artistName = getTrackArtist(track)
  player.playTrack(
    buildPlaybackTrack({
      albumTitle: null,
      artistName,
      audio_url: track.audioUrl ?? null,
      coverUrl: resolveMedia(track.coverUrl),
      durationSeconds: track.durationSeconds ?? null,
      id: String(track.id),
      streamUrl: track.audioUrl ?? null,
      title: track.title,
    }),
  )
  saveRecent(track.title)
  close()
}

function setActiveTab(tab: CategoryTab) {
  activeTab.value = tab
  highlightedIndex.value = null
  itemRefs = {}
}

function setItemRef(group: SearchGroup, index: number, el: unknown) {
  const key = `${group}-${index}`
  if (el instanceof HTMLElement) {
    itemRefs[key] = el
  } else if (el && typeof el === 'object' && '$el' in el) {
    const domEl = (el as { $el?: unknown }).$el
    if (domEl instanceof HTMLElement) itemRefs[key] = domEl
  } else {
    delete itemRefs[key]
  }
}

onMounted(() => {
  document.addEventListener('keydown', onKeybind)
  window.addEventListener('popstate', onPopState)
  loadRecent()
})

onUnmounted(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
  abortController?.abort()
  pushedHistoryState = false
  document.removeEventListener('keydown', onKeybind)
  window.removeEventListener('popstate', onPopState)
})
</script>

<style scoped>
/* Panel container */
.search-panel {
  background: color-mix(in srgb, var(--surface-popover, var(--c-surface, #161820)) 92%, transparent);
  backdrop-filter: blur(24px) saturate(140%);
  -webkit-backdrop-filter: blur(24px) saturate(140%);
  border: 1px solid var(--border-strong, var(--c-border, rgba(255, 255, 255, 0.12)));
  box-shadow:
    var(--shadow-dialog, 0 24px 80px rgb(0 0 0 / 55%)),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.search-panel-glow {
  position: absolute;
  inset-block-start: -90px;
  inset-inline: 15%;
  height: 160px;
  background: radial-gradient(
    ellipse at center,
    color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent),
    transparent 70%
  );
  z-index: 0;
}

/* Command bar */
.search-bar {
  border-color: var(--border-default, var(--c-border, rgba(255, 255, 255, 0.08)));
}

.search-bar-icon {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 12%, transparent);
  color: var(--accent, var(--c-primary, #10b981));
}

.search-input {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
  caret-color: var(--accent, var(--c-primary, #10b981));
}

.search-input::placeholder {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.45)));
}

.search-icon-btn {
  background: var(--surface-active, rgba(255, 255, 255, 0.07));
  color: var(--text-secondary, rgba(255, 255, 255, 0.65));
  transition:
    background-color 150ms ease,
    color 150ms ease,
    transform 150ms ease;
}

.search-icon-btn:hover {
  background: color-mix(in srgb, var(--text-primary, #fff) 14%, transparent);
  color: var(--text-primary, rgba(255, 255, 255, 0.94));
}

.search-icon-btn:active {
  transform: scale(0.94);
}

.search-kbd-btn {
  background: var(--surface-active, rgba(255, 255, 255, 0.06));
  border-color: var(--border-default, var(--c-border, rgba(255, 255, 255, 0.1)));
  color: var(--text-secondary, rgba(255, 255, 255, 0.6));
  transition:
    background-color 150ms ease,
    border-color 150ms ease,
    color 150ms ease;
}

.search-kbd-btn:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.1));
  border-color: var(--border-strong, rgba(255, 255, 255, 0.18));
  color: var(--text-primary, rgba(255, 255, 255, 0.94));
}

/* Filter tabs */
.search-tabs {
  border-color: var(--border-subtle, var(--c-border, rgba(255, 255, 255, 0.06)));
  scrollbar-width: none;
}

.search-tabs::-webkit-scrollbar {
  display: none;
}

.search-tab {
  background: transparent;
  border-color: var(--border-default, var(--c-border, rgba(255, 255, 255, 0.08)));
  color: var(--text-secondary, rgba(255, 255, 255, 0.65));
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease,
    opacity 160ms ease;
}

.search-tab:hover:not(:disabled):not(.is-active) {
  background: var(--surface-hover, rgba(255, 255, 255, 0.05));
  border-color: var(--border-strong, rgba(255, 255, 255, 0.16));
  color: var(--text-primary, rgba(255, 255, 255, 0.94));
}

.search-tab.is-active {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent);
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 42%, transparent);
  color: var(--accent, var(--c-primary, #10b981));
}

.search-tab.is-empty {
  cursor: not-allowed;
  opacity: 0.42;
}

.search-tab-count {
  background: var(--surface-active, rgba(255, 255, 255, 0.08));
  color: inherit;
}

.search-tab.is-active .search-tab-count {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 18%, transparent);
}

/* Text & Section helpers */
.search-section-title {
  color: var(--text-secondary, rgba(255, 255, 255, 0.6));
}

.search-title-text {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.search-muted-text {
  color: var(--text-secondary, var(--c-text-muted, rgba(255, 255, 255, 0.62)));
}

.search-subtle-text {
  color: var(--text-tertiary, var(--c-text-muted, rgba(255, 255, 255, 0.46)));
}

.search-clear-btn {
  color: var(--accent, var(--c-primary, #10b981));
}

/* Recent & Suggestion chips */
.search-recent-chip {
  background: var(--surface-active, rgba(255, 255, 255, 0.06));
  border-color: var(--border-default, var(--c-border, rgba(255, 255, 255, 0.08)));
  color: var(--text-primary, rgba(255, 255, 255, 0.9));
  transition:
    background-color 150ms ease,
    border-color 150ms ease,
    transform 150ms ease;
}

.search-recent-chip:hover {
  background: color-mix(in srgb, var(--surface-active, rgba(255, 255, 255, 0.08)) 100%, rgba(255, 255, 255, 0.04));
  border-color: var(--border-strong, rgba(255, 255, 255, 0.16));
}

.search-chip-icon {
  color: var(--text-tertiary, rgba(255, 255, 255, 0.48));
}

.search-chip-remove {
  color: var(--text-tertiary, rgba(255, 255, 255, 0.48));
  transition:
    background-color 140ms ease,
    color 140ms ease;
}

.search-chip-remove:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.08));
  color: var(--text-primary, rgba(255, 255, 255, 0.94));
}

.search-suggestion-chip {
  background: var(--surface-hover, rgba(255, 255, 255, 0.04));
  border-color: var(--border-default, var(--c-border, rgba(255, 255, 255, 0.08)));
  color: var(--text-secondary, rgba(255, 255, 255, 0.72));
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease,
    transform 160ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.search-suggestion-chip:hover {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 12%, transparent);
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 36%, transparent);
  color: var(--text-primary, rgba(255, 255, 255, 0.96));
  transform: translateY(-1px);
}

.search-suggestion-chip:active {
  transform: scale(0.97);
}

/* Loading & Empty */
.search-loading-ring {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 12%, transparent);
  color: var(--accent, var(--c-primary, #10b981));
}

.search-empty-icon {
  background: var(--surface-active, rgba(255, 255, 255, 0.05));
  border-color: var(--border-default, rgba(255, 255, 255, 0.08));
  color: var(--text-tertiary, rgba(255, 255, 255, 0.48));
}

/* Top Result card */
.search-top-card {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 10%, var(--surface-2, #181a24)) 0%,
    var(--surface-2, var(--c-surface-container, #151720)) 65%
  );
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 18%, var(--border-default, rgba(255, 255, 255, 0.08)));
  transition:
    background-color 180ms ease,
    border-color 180ms ease,
    box-shadow 180ms ease,
    transform 180ms cubic-bezier(0.16, 1, 0.3, 1);
}

.search-top-glow {
  position: absolute;
  inset-block: -40%;
  inset-inline-end: -10%;
  width: 55%;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 16%, transparent),
    transparent 68%
  );
  opacity: 0.7;
  transition: opacity 200ms ease;
}

.search-top-card:hover,
.search-top-card.is-highlighted {
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 46%, transparent);
  box-shadow:
    0 10px 28px rgba(0, 0, 0, 0.24),
    0 0 0 1px color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 32%, transparent);
}

.search-top-card:hover .search-top-glow,
.search-top-card.is-highlighted .search-top-glow {
  opacity: 1;
}

.search-top-badge {
  background: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 14%, transparent);
  color: var(--accent, var(--c-primary, #10b981));
}

.search-top-play {
  background: var(--accent, var(--c-primary, #10b981));
  color: var(--accent-text, #050807);
  transition:
    transform 180ms cubic-bezier(0.34, 1.56, 0.64, 1),
    box-shadow 180ms ease;
}

.search-top-card:hover .search-top-play,
.search-top-card.is-highlighted .search-top-play {
  box-shadow: 0 0 24px var(--accent-glow, rgba(16, 185, 129, 0.32));
  transform: scale(1.06);
}

/* Result rows */
.search-row {
  border: 1px solid transparent;
  transition:
    background-color 140ms ease,
    border-color 140ms ease,
    box-shadow 140ms ease;
}

.search-row:hover {
  background: var(--surface-hover, rgba(255, 255, 255, 0.05));
}

.search-row.is-highlighted {
  background: var(--surface-active, rgba(255, 255, 255, 0.08));
  border-color: color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 38%, transparent);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 16%, transparent);
}

.search-row.is-playing .search-row-title {
  color: var(--accent, var(--c-primary, #10b981));
}

.search-row-title {
  color: var(--text-primary, var(--c-on-surface, rgba(255, 255, 255, 0.94)));
}

.search-playing-bar {
  background: var(--accent, var(--c-primary, #10b981));
}

.search-eq-bar {
  height: 100%;
  background: currentColor;
}

.search-row-play .search-eq-bar {
  background: var(--accent, var(--c-primary, #10b981));
}

.search-cover {
  background: var(--surface-3, var(--c-surface-container, #1e202b));
}

.search-cover-fallback {
  color: var(--text-tertiary, rgba(255, 255, 255, 0.45));
}

.search-artist-ring {
  box-shadow: 0 0 0 1.5px var(--border-strong, rgba(255, 255, 255, 0.12));
}

.search-verified {
  color: var(--accent, var(--c-primary, #10b981));
}

.search-playlist-cover {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 22%, transparent),
    color-mix(in srgb, var(--accent, var(--c-primary, #10b981)) 6%, transparent)
  );
}

.search-playlist-icon {
  color: var(--accent, var(--c-primary, #10b981));
}

.search-row-chevron {
  color: var(--text-tertiary, rgba(255, 255, 255, 0.4));
}

/* Footer */
.search-footer {
  background: color-mix(in srgb, var(--surface-1, #0e0f14) 72%, transparent);
  border-color: var(--border-default, var(--c-border, rgba(255, 255, 255, 0.08)));
  color: var(--text-secondary, rgba(255, 255, 255, 0.56));
}

.search-footer-kbd {
  background: var(--surface-active, rgba(255, 255, 255, 0.06));
  border-color: var(--border-default, rgba(255, 255, 255, 0.1));
  color: var(--text-secondary, rgba(255, 255, 255, 0.72));
}

/* Enter / Leave transitions */
.search-overlay-enter-active {
  transition: opacity 220ms cubic-bezier(0.16, 1, 0.3, 1);
}

.search-overlay-leave-active {
  transition: opacity 150ms ease-in;
}

.search-overlay-enter-active .search-panel {
  transition:
    opacity 220ms cubic-bezier(0.16, 1, 0.3, 1),
    transform 220ms cubic-bezier(0.16, 1, 0.3, 1);
}

.search-overlay-leave-active .search-panel {
  transition:
    opacity 150ms ease-in,
    transform 150ms ease-in;
}

.search-overlay-enter-from,
.search-overlay-leave-to {
  opacity: 0;
}

.search-overlay-enter-from .search-panel {
  opacity: 0;
  transform: translateY(-14px) scale(0.965);
}

.search-overlay-leave-to .search-panel {
  opacity: 0;
  transform: translateY(-8px) scale(0.98);
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .search-overlay-enter-active,
  .search-overlay-leave-active,
  .search-overlay-enter-active .search-panel,
  .search-overlay-leave-active .search-panel,
  .search-icon-btn,
  .search-kbd-btn,
  .search-tab,
  .search-recent-chip,
  .search-chip-remove,
  .search-suggestion-chip,
  .search-top-card,
  .search-top-glow,
  .search-top-play,
  .search-row,
  .search-row-play,
  .search-row-chevron,
  .search-cover img {
    animation: none !important;
    transition: none !important;
  }
}
</style>
