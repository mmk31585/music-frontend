<template>
  <div
    dir="rtl"
    class="artist-page relative mx-auto w-full max-w-7xl overflow-x-clip px-3.5 pt-4 pb-6 sm:px-6 sm:pt-6 lg:px-8"
  >
    <!-- Loading skeleton -->
    <div
      v-if="loading"
      class="space-y-6"
      aria-busy="true"
      aria-label="در حال بارگذاری اطلاعات هنرمند"
    >
      <div class="glass-panel rounded-2xl p-4 sm:rounded-3xl sm:p-6">
        <SkeletonLoader variant="hero" />
      </div>
      <div class="glass-panel space-y-3 rounded-2xl p-3 sm:rounded-3xl sm:p-4">
        <SkeletonLoader v-for="i in 5" :key="i" variant="track" />
      </div>
    </div>

    <!-- Error state -->
    <div
      v-else-if="error"
      class="glass-panel border-danger/20 mx-auto my-8 max-w-xl rounded-3xl px-5 py-6 sm:px-8 sm:py-10"
    >
      <AppEmptyState
        variant="error"
        icon="pi pi-exclamation-circle"
        title="هنرمند پیدا نشد"
        description="این هنرمند ممکن است حذف شده باشد یا لینک نامعتبر باشد."
      >
        <template #action>
          <RouterLink
            to="/"
            class="bg-accent hover:bg-accent-hover text-accent-text hover-lift focus-visible:outline-accent inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Home aria-hidden="true" class="h-4 w-4 shrink-0" />
            <span>بازگشت به خانه</span>
          </RouterLink>
        </template>
      </AppEmptyState>
    </div>

    <!-- Artist content -->
    <template v-else-if="artist">
      <!-- Hero banner with dynamic palette tint -->
      <div
        class="glass-panel border-border-subtle relative overflow-hidden rounded-2xl sm:rounded-3xl"
        :style="headerBg"
      >
        <div
          aria-hidden="true"
          class="bg-accent/15 pointer-events-none absolute -inset-s-24 -top-28 h-64 w-64 rounded-full blur-3xl sm:h-80 sm:w-80"
        />
        <div
          aria-hidden="true"
          class="bg-accent/10 pointer-events-none absolute -inset-e-24 -bottom-28 h-64 w-64 rounded-full blur-3xl sm:h-80 sm:w-80"
        />
        <div class="relative z-10">
          <ArtistHero
            :artist="artist"
            :follower-count="followerCount"
            :has-tracks="tracks.length > 0"
            :monthly-listeners="monthlyListeners"
            :is-following="isFollowing"
            @play-all="playAll"
            @report="openReport"
            @share="openShare"
            @shuffle="shuffleAll"
            @toggle-follow="toggleFollow"
          />
        </div>
      </div>

      <!-- Top Tracks -->
      <section class="mt-10 sm:mt-14" aria-live="polite">
        <template v-if="displayedTracks.length">
          <div class="flex flex-wrap items-end justify-between gap-3">
            <div class="min-w-0">
              <p class="text-accent/85 text-xs font-bold">برترین‌ها</p>
              <h2 class="text-primary mt-1 text-xl font-black sm:text-2xl">آهنگ‌های محبوب</h2>
            </div>
            <span
              class="border-border-subtle bg-surface-2/65 text-secondary shrink-0 rounded-full border px-3 py-1 text-xs font-medium tabular-nums"
            >
              {{ toPersianDigits(tracks.length) }} آهنگ
            </span>
          </div>

          <div class="glass-panel mt-5 overflow-hidden rounded-2xl p-1.5 sm:rounded-3xl sm:p-2">
            <TrackList
              :tracks="displayedTracks"
              empty-message="هنوز آهنگی برای این هنرمند ثبت نشده است."
              class="border-0! bg-transparent!"
            />
          </div>

          <div v-if="tracks.length > 5" class="mt-3 flex justify-start">
            <button
              type="button"
              :aria-expanded="showAllTracks"
              class="text-secondary hover:text-primary hover:bg-surface-2/70 focus-visible:outline-accent inline-flex min-h-[44px] items-center rounded-full px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
              @click="showAllTracks = !showAllTracks"
            >
              {{
                showAllTracks
                  ? 'نمایش کمتر'
                  : `نمایش همه (${toPersianDigits(tracks.length)} آهنگ)`
              }}
            </button>
          </div>
        </template>

        <div v-else class="glass-panel border-border-subtle rounded-2xl px-4 sm:rounded-3xl">
          <AppEmptyState
            icon="pi pi-music"
            title="آهنگی پیدا نشد"
            description="هنوز آهنگی برای این هنرمند ثبت نشده است."
          />
        </div>
      </section>

      <!-- Section divider -->
      <div
        v-if="hasDiscography || appearsOn.length || related.length || artist.bio"
        aria-hidden="true"
        class="border-border-subtle mt-10 border-t sm:mt-14"
      />

      <!-- Discography: Albums & Singles / EPs -->
      <section class="mt-10 sm:mt-14">
        <div
          v-if="showDiscographyTabs"
          role="tablist"
          aria-label="فیلتر مجموعه آثار"
          class="mb-7 flex flex-wrap items-center gap-2"
        >
          <button
            v-for="tab in discographyTabs"
            :key="tab.value"
            type="button"
            role="tab"
            :aria-selected="discographyTab === tab.value"
            :class="[
              'focus-visible:outline-accent inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
              discographyTab === tab.value
                ? 'border-accent bg-accent text-accent-text shadow-sm'
                : 'border-border-subtle bg-surface-2/65 text-secondary hover:border-border-strong hover:text-primary',
            ]"
            @click="discographyTab = tab.value"
          >
            <span>{{ tab.label }}</span>
            <span
              :class="[
                'rounded-full px-1.5 py-0.5 text-xs tabular-nums',
                discographyTab === tab.value
                  ? 'bg-accent-text/15 text-accent-text'
                  : 'bg-surface-3/80 text-tertiary',
              ]"
            >
              {{ toPersianDigits(tab.count) }}
            </span>
          </button>
        </div>

        <template v-if="hasDiscography">
          <!-- Albums -->
          <div v-if="showAlbumsSection">
            <div class="flex flex-wrap items-end justify-between gap-3">
              <div class="min-w-0">
                <p class="text-accent/85 text-xs font-bold">مجموعه آثار</p>
                <h2 class="text-primary mt-1 text-xl font-black sm:text-2xl">آلبوم‌ها</h2>
              </div>
              <span
                class="border-border-subtle bg-surface-2/65 text-secondary shrink-0 rounded-full border px-3 py-1 text-xs font-medium tabular-nums"
              >
                {{ toPersianDigits(albums.length) }} آلبوم
              </span>
            </div>

            <div class="mt-5 min-w-0">
              <HomeCarousel>
                <AlbumCard
                  v-for="album in albums"
                  :key="String(album.id)"
                  :album="album"
                  class="hover-lift"
                />
              </HomeCarousel>
            </div>
          </div>

          <!-- Singles & EPs -->
          <div
            v-if="showSinglesSection"
            :class="showAlbumsSection ? 'mt-10 sm:mt-14' : ''"
          >
            <div class="flex flex-wrap items-end justify-between gap-3">
              <div class="min-w-0">
                <p class="text-accent/85 text-xs font-bold">انتشارهای کوتاه</p>
                <h2 class="text-primary mt-1 text-xl font-black sm:text-2xl">تک‌آهنگ‌ها و EPها</h2>
              </div>
              <span
                class="border-border-subtle bg-surface-2/65 text-secondary shrink-0 rounded-full border px-3 py-1 text-xs font-medium tabular-nums"
              >
                {{ toPersianDigits(singles.length) }} اثر
              </span>
            </div>

            <div class="mt-5 min-w-0">
              <HomeCarousel>
                <AlbumCard
                  v-for="single in singles"
                  :key="String(single.id)"
                  :album="single"
                  class="hover-lift"
                />
              </HomeCarousel>
            </div>
          </div>
        </template>

        <div v-else class="glass-panel border-border-subtle rounded-2xl px-4 sm:rounded-3xl">
          <AppEmptyState
            icon="pi pi-inbox"
            title="هنوز آلبومی منتشر نشده است"
            description="آلبوم‌ها و تک‌آهنگ‌ها پس از انتشار در این بخش نمایش داده می‌شوند."
          />
        </div>
      </section>

      <!-- Appears On -->
      <section v-if="appearsOn.length" class="mt-10 sm:mt-14">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div class="min-w-0">
            <p class="text-accent/85 text-xs font-bold">همکاری‌ها</p>
            <h2 class="text-primary mt-1 text-xl font-black sm:text-2xl">حضور در آثار دیگر</h2>
          </div>
          <span
            class="border-border-subtle bg-surface-2/65 text-secondary shrink-0 rounded-full border px-3 py-1 text-xs font-medium tabular-nums"
          >
            {{ toPersianDigits(appearsOn.length) }} آهنگ
          </span>
        </div>

        <div class="glass-panel mt-5 overflow-hidden rounded-2xl p-1.5 sm:rounded-3xl sm:p-2">
          <TrackList
            :tracks="appearsOn"
            empty-message="اثری ثبت نشده است."
            class="border-0! bg-transparent!"
          />
        </div>
      </section>

      <!-- Related Artists -->
      <section class="mt-10 sm:mt-14">
        <template v-if="related.length">
          <div class="flex flex-wrap items-end justify-between gap-3">
            <div class="min-w-0">
              <p class="text-accent/85 text-xs font-bold">پیشنهاد مشابه</p>
              <h2 class="text-primary mt-1 text-xl font-black sm:text-2xl">هنرمندان مشابه</h2>
            </div>
            <span
              class="border-border-subtle bg-surface-2/65 text-secondary shrink-0 rounded-full border px-3 py-1 text-xs font-medium tabular-nums"
            >
              {{ toPersianDigits(related.length) }} هنرمند
            </span>
          </div>

          <div class="mt-5 min-w-0">
            <HomeCarousel>
              <ArtistCard
                v-for="a in related"
                :key="String(a.id)"
                :artist="a"
                class="hover-lift"
              />
            </HomeCarousel>
          </div>
        </template>

        <div v-else class="glass-panel border-border-subtle rounded-2xl px-4 sm:rounded-3xl">
          <AppEmptyState
            icon="pi pi-users"
            title="هنرمند مشابهی یافت نشد"
            description="بعداً برای دیدن پیشنهادهای مشابه دوباره سر بزنید."
          />
        </div>
      </section>

      <!-- Biography -->
      <section v-if="artist.bio" class="mt-10 sm:mt-14">
        <div class="mb-6 flex items-center gap-4 sm:mb-8">
          <div aria-hidden="true" class="border-border-subtle flex-1 border-t" />
          <span class="text-tertiary shrink-0 text-xs font-bold">درباره هنرمند</span>
          <div aria-hidden="true" class="border-border-subtle flex-1 border-t" />
        </div>

        <div
          class="glass-panel border-border-subtle mx-auto max-w-3xl rounded-2xl p-5 sm:rounded-3xl sm:p-8"
        >
          <h2 class="text-primary mb-3 text-base font-bold sm:text-lg">زندگی‌نامه</h2>
          <p class="text-secondary text-sm leading-loose whitespace-pre-line sm:text-[15px]">
            <bdi>{{ bioExpanded ? artist.bio : truncateBio(artist.bio) }}</bdi>
          </p>
          <button
            v-if="artist.bio.length > 300"
            type="button"
            :aria-expanded="bioExpanded"
            class="text-accent hover:text-accent-hover focus-visible:outline-accent mt-3 inline-flex min-h-[44px] items-center rounded-full px-2 text-sm font-semibold transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
            @click="bioExpanded = !bioExpanded"
          >
            {{ bioExpanded ? 'نمایش کمتر' : 'نمایش بیشتر' }}
          </button>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { Home } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { AppEmptyState, SkeletonLoader } from '@/components/common'
import { AlbumCard, ArtistCard, ArtistHero, HomeCarousel, TrackList } from '@/components/music'
import { useArtist } from '@/composables/catalog/useArtist'
import { usePlayer } from '@/composables/player'
import { useSocialShare } from '@/composables/social'
import { useAlbumColors } from '@/composables/useAlbumColors'
import { useReportDialog } from '@/composables/useReportDialog'
import { mapToPlaybackTracks } from '@/factories/playbackTrack'
import { toPersianDigits } from '@/utils/persian'

type DiscographyTab = 'albums' | 'all' | 'singles'

const route = useRoute()
const artistId = computed(() => String(route.params.id ?? ''))
const {
  albums,
  appearsOn,
  artist,
  error,
  fetchArtist,
  followerCount,
  isFollowing,
  loading,
  monthlyListeners,
  related,
  singles,
  toggleFollow,
  tracks,
} = useArtist(artistId)

const { openShareStudio } = useSocialShare()
const { openContentReport } = useReportDialog()
const artistImageUrl = computed(() => artist.value?.image_url || null)
const { palette } = useAlbumColors(artistImageUrl)

const headerBg = computed(() => {
  const p = palette.value
  if (!artistImageUrl.value) {
    return {
      background:
        'linear-gradient(135deg, color-mix(in oklch, var(--accent) 12%, var(--surface-1)) 0%, var(--surface-1) 58%, var(--surface-2) 100%)',
    }
  }
  return {
    background: `linear-gradient(160deg, color-mix(in oklch, ${p.dominant} 38%, var(--surface-1)) 0%, color-mix(in oklch, ${p.muted} 28%, var(--surface-1)) 52%, var(--surface-1) 100%)`,
  }
})

const player = usePlayer()
const showAllTracks = ref(false)
const bioExpanded = ref(false)
const discographyTab = ref<DiscographyTab>('all')

const hasDiscography = computed(() => albums.value.length > 0 || singles.value.length > 0)
const showDiscographyTabs = computed(() => albums.value.length > 0 && singles.value.length > 0)

const discographyTabs = computed<Array<{ count: number; label: string; value: DiscographyTab }>>(
  () => [
    { count: albums.value.length + singles.value.length, label: 'همه', value: 'all' },
    { count: albums.value.length, label: 'آلبوم‌ها', value: 'albums' },
    { count: singles.value.length, label: 'تک‌آهنگ‌ها و EP', value: 'singles' },
  ],
)

const showAlbumsSection = computed(
  () =>
    albums.value.length > 0 && (discographyTab.value === 'all' || discographyTab.value === 'albums'),
)
const showSinglesSection = computed(
  () =>
    singles.value.length > 0 &&
    (discographyTab.value === 'all' || discographyTab.value === 'singles'),
)

const displayedTracks = computed(() =>
  showAllTracks.value ? tracks.value : tracks.value.slice(0, 5),
)

function truncateBio(bio: string) {
  return bio.length > 300 ? `${bio.slice(0, 300)}…` : bio
}

watch(
  artistId,
  () => {
    showAllTracks.value = false
    bioExpanded.value = false
    discographyTab.value = 'all'
    void fetchArtist()
  },
  { immediate: true },
)

function openReport() {
  if (!artist.value) return
  openContentReport({
    entityId: String(artist.value.id),
    entityTitle: artist.value.name,
    entityType: 'artist',
  })
}

function openShare() {
  if (!artist.value) return
  openShareStudio({
    coverUrl: artist.value.image_url ?? null,
    id: artist.value.id,
    subtitle:
      monthlyListeners.value > 0
        ? `${toPersianDigits(monthlyListeners.value)} شنونده ماهانه`
        : undefined,
    title: artist.value.name,
    type: 'artist',
  })
}

function playAll() {
  if (!tracks.value.length) return
  const queue = mapToPlaybackTracks(tracks.value)
  player.setQueueAndPlay(queue, 0)
}

function shuffleAll() {
  const shuffled = [...tracks.value].sort(() => Math.random() - 0.5)
  if (!shuffled.length) return
  const queue = mapToPlaybackTracks(shuffled)
  player.setQueueAndPlay(queue, 0)
}
</script>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .artist-page :deep(*) {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
