<template>
  <div dir="rtl" class="artist-page relative min-h-[70vh] w-full overflow-x-clip pb-16">
    <!-- Full-bleed ambient backdrop derived from artist portrait (no box/border) -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-x-0 top-0 h-[440px] sm:h-[500px]"
      :style="ambientBg"
    />

    <div class="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
      <!-- Loading skeleton (open canvas) -->
      <div
        v-if="loading"
        class="space-y-8 pt-8"
        aria-busy="true"
        aria-label="در حال بارگذاری اطلاعات هنرمند"
      >
        <SkeletonLoader variant="hero" />
        <div class="space-y-3">
          <SkeletonLoader v-for="i in 5" :key="i" variant="track" />
        </div>
      </div>

      <!-- Error state -->
      <div v-else-if="error" class="mx-auto max-w-lg py-20">
        <AppEmptyState
          variant="error"
          icon="pi pi-exclamation-circle"
          title="هنرمند پیدا نشد"
          description="این هنرمند ممکن است حذف شده باشد یا لینک نامعتبر باشد."
        >
          <template #action>
            <RouterLink
              to="/"
              class="bg-accent hover:bg-accent-hover text-accent-text focus-visible:outline-accent inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Home aria-hidden="true" class="h-4 w-4 shrink-0" />
              <span>بازگشت به خانه</span>
            </RouterLink>
          </template>
        </AppEmptyState>
      </div>

      <!-- Artist content (minimal, borderless, artwork-first) -->
      <template v-else-if="artist">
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

        <!-- Popular Tracks — spacious, full-width, ZERO boxes or borders -->
        <section class="mt-6 sm:mt-8" aria-live="polite">
          <template v-if="displayedTracks.length">
            <div class="mb-4 flex items-baseline justify-between gap-3">
              <h2 class="text-primary text-xl font-black tracking-tight sm:text-2xl">
                آهنگ‌های محبوب
              </h2>
              <button
                v-if="tracks.length > 5"
                type="button"
                :aria-expanded="showAllTracks"
                class="text-secondary hover:text-primary focus-visible:outline-accent text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-sm"
                @click="showAllTracks = !showAllTracks"
              >
                {{
                  showAllTracks
                    ? 'نمایش کمتر'
                    : `مشاهده همه (${toPersianDigits(tracks.length)})`
                }}
              </button>
            </div>

            <div class="space-y-0.5">
              <div
                v-for="(track, index) in displayedTracks"
                :key="String(track.id)"
                role="button"
                tabindex="0"
                :aria-label="`پخش ${track.title}`"
                class="group grid min-h-[68px] cursor-pointer grid-cols-[28px_52px_1fr_auto] items-center gap-3 rounded-xl px-2 py-2 transition-colors duration-150 hover:bg-white/[0.06] sm:grid-cols-[32px_56px_1fr_auto] sm:gap-4 sm:px-3"
                :class="isCurrentTrack(track) ? 'bg-white/[0.07]' : ''"
                @click="playTrackAt(index)"
                @keydown.enter.prevent="playTrackAt(index)"
                @keydown.space.prevent="playTrackAt(index)"
              >
                <!-- Rank / Play / EQ -->
                <div class="flex items-center justify-center">
                  <span
                    v-if="isCurrentTrack(track) && player.isPlaying.value"
                    class="flex h-4 items-end gap-0.5"
                    aria-label="در حال پخش"
                  >
                    <span class="eq-bar h-2" />
                    <span class="eq-bar animation-delay-150 h-4" />
                    <span class="eq-bar animation-delay-300 h-3" />
                  </span>
                  <template v-else>
                    <span
                      class="text-sm font-semibold tabular-nums group-hover:hidden"
                      :class="isCurrentTrack(track) ? 'text-accent' : 'text-tertiary'"
                    >
                      {{ toPersianDigits(index + 1) }}
                    </span>
                    <Play
                      aria-hidden="true"
                      class="text-primary hidden h-4 w-4 fill-current group-hover:block"
                    />
                  </template>
                </div>

                <!-- Crisp full-opacity cover -->
                <div class="bg-surface-2 relative h-[52px] w-[52px] overflow-hidden rounded-lg sm:h-14 sm:w-14">
                  <CoverImage
                    v-if="track.cover_url"
                    :src="track.cover_url"
                    :alt="track.title"
                    container-class="h-full w-full"
                    img-class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div v-else class="flex h-full w-full items-center justify-center">
                    <Music aria-hidden="true" class="text-tertiary h-5 w-5" />
                  </div>
                </div>

                <!-- Title & stats -->
                <div class="min-w-0">
                  <RouterLink
                    :to="`/track/${track.id}`"
                    class="block truncate text-[15px] font-bold transition-colors hover:underline sm:text-base"
                    :class="isCurrentTrack(track) ? 'text-accent' : 'text-primary'"
                    @click.stop
                  >
                    <bdi>{{ track.title }}</bdi>
                  </RouterLink>
                  <p class="text-secondary mt-0.5 truncate text-xs sm:text-[13px]">
                    <template v-if="track.play_count > 0">
                      <span class="tabular-nums">{{ formatCompact(track.play_count) }}</span>
                      <span> پخش</span>
                    </template>
                    <span v-else>{{ artist.name }}</span>
                  </p>
                </div>

                <!-- Duration -->
                <span class="text-tertiary pe-1 text-xs font-medium tabular-nums sm:text-sm">
                  {{ track.duration_seconds > 0 ? formatTimePersian(track.duration_seconds) : '' }}
                </span>
              </div>
            </div>
          </template>

          <p v-else class="text-tertiary py-8 text-sm">
            هنوز آهنگی برای این هنرمند ثبت نشده است.
          </p>
        </section>

        <!-- Discography: Albums & Singles / EPs (minimal underline tabs, open shelves) -->
        <section v-if="hasDiscography" class="mt-14 sm:mt-16">
          <div class="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/8 pb-3">
            <h2 class="text-primary text-xl font-black tracking-tight sm:text-2xl">آثار</h2>

            <div
              v-if="showDiscographyTabs"
              role="tablist"
              aria-label="فیلتر مجموعه آثار"
              class="flex items-center gap-5"
            >
              <button
                v-for="tab in discographyTabs"
                :key="tab.value"
                type="button"
                role="tab"
                :aria-selected="discographyTab === tab.value"
                class="focus-visible:outline-accent relative pb-3 -mb-[13px] text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
                :class="
                  discographyTab === tab.value
                    ? 'text-primary after:bg-accent after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full'
                    : 'text-tertiary hover:text-secondary'
                "
                @click="discographyTab = tab.value"
              >
                {{ tab.label }}
              </button>
            </div>
          </div>

          <div v-if="showAlbumsSection" class="min-w-0">
            <p v-if="showSinglesSection" class="text-secondary mb-3 text-xs font-bold">
              آلبوم‌ها
            </p>
            <HomeCarousel>
              <AlbumCard
                v-for="album in albums"
                :key="String(album.id)"
                :album="album"
                class="hover-lift"
              />
            </HomeCarousel>
          </div>

          <div v-if="showSinglesSection" :class="showAlbumsSection ? 'mt-10' : ''" class="min-w-0">
            <p v-if="showAlbumsSection" class="text-secondary mb-3 text-xs font-bold">
              تک‌آهنگ‌ها و EPها
            </p>
            <HomeCarousel>
              <AlbumCard
                v-for="single in singles"
                :key="String(single.id)"
                :album="single"
                class="hover-lift"
              />
            </HomeCarousel>
          </div>
        </section>

        <!-- Appears On — redesigned as clean open artwork cards (real primary artist, never "Unknown") -->
        <section v-if="appearsOn.length" class="mt-14 sm:mt-16">
          <div class="mb-5 flex items-baseline justify-between gap-3">
            <h2 class="text-primary text-xl font-black tracking-tight sm:text-2xl">
              حضور در آثار دیگر
            </h2>
            <span class="text-tertiary text-xs tabular-nums">
              {{ toPersianDigits(appearsOn.length) }} اثر
            </span>
          </div>

          <HomeCarousel>
            <article
              v-for="(item, idx) in appearsOn"
              :key="String(item.id)"
              class="group w-40 shrink-0 cursor-pointer space-y-2.5 sm:w-44"
              @click="playAppearsOn(idx)"
            >
              <div class="bg-surface-2 relative aspect-square w-full overflow-hidden rounded-xl">
                <CoverImage
                  v-if="item.cover_url"
                  :src="item.cover_url"
                  :alt="item.title"
                  container-class="h-full w-full"
                  img-class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div v-else class="flex h-full w-full items-center justify-center">
                  <Music aria-hidden="true" class="text-tertiary h-8 w-8" />
                </div>

                <button
                  type="button"
                  :aria-label="`پخش ${item.title}`"
                  class="bg-accent text-accent-text absolute inset-e-2.5 bottom-2.5 flex h-10 w-10 translate-y-1.5 items-center justify-center rounded-full opacity-0 shadow-lg transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100"
                  @click.stop="playAppearsOn(idx)"
                >
                  <Play aria-hidden="true" class="h-4 w-4 fill-current" />
                </button>
              </div>

              <div class="min-w-0 space-y-0.5 px-0.5">
                <RouterLink
                  :to="`/track/${item.id}`"
                  class="text-primary block truncate text-sm font-bold hover:underline"
                  @click.stop
                >
                  <bdi>{{ item.title }}</bdi>
                </RouterLink>
                <p class="text-secondary truncate text-xs">
                  <bdi>{{ appearsOnSubtitle(item) }}</bdi>
                </p>
              </div>
            </article>
          </HomeCarousel>
        </section>

        <!-- Similar Artists (open circular avatars, no box) -->
        <section v-if="related.length" class="mt-14 sm:mt-16">
          <h2 class="text-primary mb-5 text-xl font-black tracking-tight sm:text-2xl">
            هنرمندان مشابه
          </h2>
          <HomeCarousel>
            <ArtistCard
              v-for="a in related"
              :key="String(a.id)"
              :artist="a"
              class="hover-lift"
            />
          </HomeCarousel>
        </section>

        <!-- Biography (clean open prose with subtle top hairline, no box) -->
        <section v-if="artist.bio" class="mt-14 border-t border-white/8 pt-10 sm:mt-16">
          <div class="max-w-2xl">
            <h2 class="text-primary mb-3 text-lg font-black sm:text-xl">درباره هنرمند</h2>
            <p class="text-secondary text-sm leading-loose whitespace-pre-line sm:text-[15px]">
              <bdi>{{ bioExpanded ? artist.bio : truncateBio(artist.bio) }}</bdi>
            </p>
            <button
              v-if="artist.bio.length > 320"
              type="button"
              :aria-expanded="bioExpanded"
              class="text-accent hover:text-accent-hover focus-visible:outline-accent mt-2 inline-flex min-h-[40px] items-center text-sm font-semibold transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
              @click="bioExpanded = !bioExpanded"
            >
              {{ bioExpanded ? 'نمایش کمتر' : 'ادامه مطلب' }}
            </button>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Home, Music, Play } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import type { Track } from '@/services/api/catalog/tracks'

import { AppEmptyState, CoverImage, SkeletonLoader } from '@/components/common'
import { AlbumCard, ArtistCard, ArtistHero, HomeCarousel } from '@/components/music'
import { useArtist } from '@/composables/catalog/useArtist'
import { usePlayer } from '@/composables/player'
import { useSocialShare } from '@/composables/social'
import { useAlbumColors } from '@/composables/useAlbumColors'
import { useReportDialog } from '@/composables/useReportDialog'
import { mapToPlaybackTracks } from '@/factories/playbackTrack'
import { formatTimePersian, toPersianDigits } from '@/utils/persian'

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

const ambientBg = computed(() => {
  const p = palette.value
  if (!artistImageUrl.value) {
    return {
      background:
        'linear-gradient(180deg, color-mix(in oklch, var(--accent) 18%, transparent) 0%, transparent 100%)',
    }
  }
  return {
    background: `radial-gradient(ellipse 90% 80% at 50% 0%, color-mix(in oklch, ${p.dominant} 42%, transparent) 0%, color-mix(in oklch, ${p.muted} 16%, transparent) 52%, transparent 100%)`,
  }
})

const player = usePlayer()
const showAllTracks = ref(false)
const bioExpanded = ref(false)
const discographyTab = ref<DiscographyTab>('all')

const hasDiscography = computed(() => albums.value.length > 0 || singles.value.length > 0)
const showDiscographyTabs = computed(() => albums.value.length > 0 && singles.value.length > 0)

const discographyTabs = computed<Array<{ label: string; value: DiscographyTab }>>(() => [
  { label: 'همه', value: 'all' },
  { label: 'آلبوم‌ها', value: 'albums' },
  { label: 'تک‌آهنگ‌ها و EP', value: 'singles' },
])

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

function isCurrentTrack(track: Track): boolean {
  const currentId = player.currentTrack.value?.id
  return currentId != null && String(currentId) === String(track.id)
}

function formatCompact(n: number): string {
  if (n >= 1_000_000) {
    return `${toPersianDigits((n / 1_000_000).toFixed(1).replace(/\.0$/, ''))}M`
  }
  if (n >= 1_000) {
    return `${toPersianDigits((n / 1_000).toFixed(1).replace(/\.0$/, ''))}K`
  }
  return toPersianDigits(n)
}

function appearsOnSubtitle(item: Track): string {
  const name = item.artist_name?.trim()
  if (name && name.toLowerCase() !== 'unknown' && name !== 'ناشناس') {
    return name
  }
  return 'همکاری'
}

function truncateBio(bio: string) {
  return bio.length > 320 ? `${bio.slice(0, 320)}…` : bio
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

function playTrackAt(index: number) {
  if (!tracks.value.length) return
  const queue = mapToPlaybackTracks(tracks.value)
  player.setQueueAndPlay(queue, index)
}

function playAppearsOn(index: number) {
  if (!appearsOn.value.length) return
  const queue = mapToPlaybackTracks(appearsOn.value)
  player.setQueueAndPlay(queue, index)
}

function shuffleAll() {
  const shuffled = [...tracks.value].sort(() => Math.random() - 0.5)
  if (!shuffled.length) return
  const queue = mapToPlaybackTracks(shuffled)
  player.setQueueAndPlay(queue, 0)
}
</script>

<style scoped>
.eq-bar {
  width: 3px;
  border-radius: 9999px;
  background-color: var(--accent);
  animation: artist-eq 0.9s ease-in-out infinite alternate;
}

.animation-delay-150 {
  animation-delay: 0.15s;
}

.animation-delay-300 {
  animation-delay: 0.3s;
}

@keyframes artist-eq {
  0% {
    transform: scaleY(0.35);
  }
  100% {
    transform: scaleY(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .artist-page :deep(*) {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
