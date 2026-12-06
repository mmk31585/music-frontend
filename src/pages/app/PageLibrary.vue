<template>
  <div class="relative mx-auto min-h-screen w-full pb-36">
    <!-- ── Ambient Aurora ── -->
    <div class="overflow-none pointer-events-none fixed relative inset-0" aria-hidden="true">
      <div class="absolute rounded-full" />
      <div class="absolute rounded-full" />
    </div>

    <div class="relative z-10 px-4 pt-8 md:px-6 lg:px-8">
      <div class="mx-auto max-w-7xl">
        <!-- ════════════════════════════════════════ -->
        <!-- HERO — Your Library                      -->
        <!-- ════════════════════════════════════════ -->
        <section
          class="from-spotify/10 via-surface-overlay relative overflow-hidden rounded-3xl border border-white/6 bg-linear-to-br to-black/60 p-8 md:p-12"
        >
          <div class="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
            <div class="bg-spotify/8 absolute -top-1/2 -right-1/4 h-80 w-80 rounded-full" />
            <div class="bg-aurora-purple/8 absolute -bottom-1/2 -left-1/4 h-64 w-64 rounded-full" />
          </div>
          <div class="relative">
            <p class="text-[10px] font-bold tracking-[0.35em] text-white/30 uppercase">
              Your collection
            </p>
            <h1 class="mt-2 text-4xl font-black text-white md:text-6xl">Library</h1>
            <p class="mt-3 max-w-2xl text-sm text-white/50">
              Liked songs, saved albums, followed artists, playlists, and listening history — all in
              one place.
            </p>
            <!-- Quick stats -->
            <div v-if="!loading" class="mt-5 flex flex-wrap items-center gap-3">
              <div
                class="flex items-center gap-1.5 rounded-full border border-white/6 bg-white/4 px-3 py-1.5 text-xs text-white/50"
              >
                <Heart aria-hidden="true" class="text-[10px]" /> {{ likedTracks.length }} tracks
              </div>
              <div
                class="flex items-center gap-1.5 rounded-full border border-white/6 bg-white/4 px-3 py-1.5 text-xs text-white/50"
              >
                <Images aria-hidden="true" class="text-[10px]" /> {{ likedAlbums.length }} albums
              </div>
              <div
                class="flex items-center gap-1.5 rounded-full border border-white/6 bg-white/4 px-3 py-1.5 text-xs text-white/50"
              >
                <Users aria-hidden="true" class="text-[10px]" />
                {{ followedArtists.length }} artists
              </div>
              <div
                class="flex items-center gap-1.5 rounded-full border border-white/6 bg-white/4 px-3 py-1.5 text-xs text-white/50"
              >
                <List aria-hidden="true" class="text-[10px]" /> {{ playlists.length }} playlists
              </div>
            </div>
          </div>
        </section>

        <!-- ════════════════════════════════════════ -->
        <!-- TAB NAVIGATION — Pill Tabs               -->
        <!-- ════════════════════════════════════════ -->
        <div class="mt-8">
          <div
            class="no-scrollbar flex gap-2 overflow-x-auto"
            role="tablist"
            aria-label="Library sections"
          >
            <button
              v-for="tab in tabs"
              :key="tab.id"
              role="tab"
              :aria-selected="activeTab === tab.id"
              type="button"
              class="group relative flex shrink-0 items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-bold transition-transform duration-300"
              :class="
                activeTab === tab.id
                  ? 'border-spotify/40 bg-spotify/15 shadow-spotify/5 text-white shadow-lg'
                  : 'border-white/6 bg-white/3 text-white/50 hover:border-white/12 hover:bg-white/6 hover:text-white'
              "
              @click="activeTab = tab.id"
            >
              <i aria-hidden="true" :class="tab.icon" class="text-sm" />
              {{ tab.label }}
              <span
                class="flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold"
                :class="
                  activeTab === tab.id ? 'bg-spotify/20 text-spotify' : 'bg-white/6 text-white/30'
                "
              >
                {{ tab.count }}
              </span>
            </button>
          </div>
        </div>

        <!-- ═══════════════════════════════════════ -->
        <!-- TAB CONTENT                              -->
        <!-- ════════════════════════════════════════ -->
        <div class="mt-8">
          <div v-if="loading" class="space-y-6">
            <div v-for="i in 3" :key="i">
              <div class="shimmer mb-4 h-5 w-32 rounded-lg" />
              <div class="flex gap-4">
                <div v-for="j in 4" :key="j" class="shimmer h-44 w-40 shrink-0 rounded-2xl" />
              </div>
            </div>
          </div>

          <!-- ──── TRACKS TAB ──── -->
          <div v-if="activeTab === 'tracks'" role="tabpanel" aria-live="polite">
            <!-- Filter/search + Sort + View Toggle -->
            <div class="mb-4 flex flex-wrap items-center justify-between gap-4">
              <h2 class="text-lg font-bold text-white">Liked Tracks</h2>
              <div class="flex items-center gap-2">
                <div class="relative">
                  <Search
                    aria-hidden="true"
                    class="absolute top-1/2 left-3 -translate-y-1/2 text-xs text-white/20"
                  />
                  <input
                    v-model="trackFilter"
                    type="text"
                    placeholder="Filter tracks…"
                    class="focus:border-spotify/30 w-48 rounded-full border border-white/6 bg-white/3 py-2 pr-4 pl-9 text-xs text-white outline-hidden transition placeholder:text-white/20 focus:bg-white/6"
                  />
                </div>

                <!-- Sort Dropdown -->
                <div class="relative">
                  <SelectButton
                    :modelValue="sortBy"
                    :options="sortOptions"
                    @update:modelValue="handleSortChange"
                    class="w-36"
                    pt="{
                      dropdown: 'min-w-[150px]',
                      list: 'bg-surface-container border-surface-border'
                    }"
                    aria-label="Sort tracks"
                  />

                  <!-- List View Toggle -->
                  <button
                    type="button"
                    class="flex h-8 w-8 items-center justify-center rounded-full border border-white/6 bg-white/3 text-white/50 transition hover:bg-white/6 hover:text-white hover:border-white/12"
                    @click="viewMode = viewMode === 'grid' ? 'list' : 'grid'"
                    :aria-label="viewMode === 'grid' ? 'Switch to list view' : 'Switch to grid view'"
                    :aria-pressed="viewMode === 'list'"
                  >
                    <List v-if="viewMode === 'grid'" class="h-4 w-4" aria-hidden="true" />
                    <LayoutGrid v-else class="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            <div
              v-if="sectionErrors.tracks"
              class="rounded-xl bg-red-500/10 p-4 text-center text-sm text-red-400"
            >
              Could not load tracks.
              <button @click="fetchTracks" class="underline">Retry</button>
            </div>

            <!-- Grid View -->
            <div v-else-if="filteredTracks.length && viewMode === 'grid'" class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" ref="trackGridRef">
              <div
                v-for="item in filteredTracks"
                :key="item.track_id"
                class="group relative"
              >
                <RouterLink :to="`/track/${item.track_id}`" class="block">
                  <div
                    class="group-hover:ring-spotify/30 relative mb-3 aspect-square overflow-hidden rounded-2xl bg-white/5 shadow-lg ring-1 ring-white/6 transition-transform duration-300 group-hover:scale-[1.02]"
                  >
                    <img
                      v-if="item.cover_url"
                      :src="item.cover_url"
                      :alt="item.title"
                      loading="lazy"
                      class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      @error="onImgError"
                    />
                    <div v-else class="flex h-full items-center justify-center">
                      <Music aria-hidden="true" class="text-3xl text-white/20" />
                    </div>
                    <button
                      type="button"
                      class="absolute top-2 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-red-500/20 text-red-400 opacity-0 transition group-hover:opacity-100 hover:bg-red-500/30"
                      :aria-label="`Remove ${item.title}`"
                      @click.prevent.stop="removeTrack(item.track_id)"
                    >
                      <X aria-hidden="true" class="text-xs" />
                    </button>
                    <div
                      class="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100"
                    >
                      <div
                        class="bg-spotify/90 flex h-12 w-12 items-center justify-center rounded-full text-black shadow-xl"
                      >
                        <Play aria-hidden="true" class="text-lg" />
                      </div>
                    </div>
                  </div>
                  <p class="truncate text-sm font-semibold text-white">{{ item.title }}</p>
                  <p class="truncate text-xs text-white/40">
                    {{ item.artist_name || 'Unknown artist' }}
                  </p>
                </RouterLink>
              </div>

              <!-- Infinite Scroll Sentinel -->
              <div ref="loadMoreSentinel" class="col-span-full h-10" />
            </div>

            <!-- List View -->
            <div v-else-if="filteredTracks.length && viewMode === 'list'" class="overflow-hidden rounded-2xl border border-white/6 bg-white/2">
              <div
                v-for="(item, index) in filteredTracks"
                :key="item.track_id"
                class="group/track relative"
              >
                <TrackRow :track="item" :index="index" :queue="filteredTracks" />
                <button
                  type="button"
                  class="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-red-500/20 text-red-400 opacity-0 transition group-hover/track:opacity-100 hover:bg-red-500/30"
                  :aria-label="`Remove ${item.title}`"
                  @click.stop="removeTrack(item.track_id)"
                >
                  <X aria-hidden="true" class="text-[10px]" />
                </button>
              </div>

              <!-- Infinite Scroll Sentinel -->
              <div ref="loadMoreSentinel" class="h-10" />
            </div>

            <div
              v-else
              class="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/6 bg-white/2 px-6 py-16 text-center"
            >
              <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/4">
                <Heart aria-hidden="true" class="text-xl text-white/20" />
              </div>
              <h3 class="text-base font-bold text-white">No liked tracks yet</h3>
              <p class="text-sm text-white/40">
                {{
                  trackFilter
                    ? 'No tracks match your filter.'
                    : 'Tap the heart icon on any track to save it here.'
                }}
              </p>
            </div>
          </div>

          <!-- ──── ALBUMS TAB ──── -->
          <div v-if="activeTab === 'albums'" role="tabpanel" aria-live="polite">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-4">
              <h2 class="text-lg font-bold text-white">Saved Albums</h2>
              <div class="flex items-center gap-2">
                <span class="text-xs text-white/30 tabular-nums"
                  >{{ likedAlbums.length }} albums</span
                >
                <button
                  type="button"
                  class="flex h-8 w-8 items-center justify-center rounded-full border border-white/6 bg-white/3 text-white/50 transition hover:bg-white/6 hover:text-white hover:border-white/12"
                  @click="viewMode = viewMode === 'grid' ? 'list' : 'grid'"
                  :aria-label="viewMode === 'grid' ? 'Switch to list view' : 'Switch to grid view'"
                  :aria-pressed="viewMode === 'list'"
                >
                  <List v-if="viewMode === 'grid'" class="h-4 w-4" aria-hidden="true" />
                  <LayoutGrid v-else class="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              v-if="sectionErrors.albums"
              class="rounded-xl bg-red-500/10 p-4 text-center text-sm text-red-400"
            >
              Could not load albums.
              <button @click="fetchAlbums" class="underline">Retry</button>
            </div>

            <div v-else-if="likedAlbums.length" class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" ref="albumGridRef">
              <RouterLink
                v-for="album in likedAlbums"
                :key="album.album_id"
                :to="`/album/${album.album_id}`"
                class="group"
              >
                <div
                  class="group-hover:ring-spotify/30 relative mb-3 aspect-square overflow-hidden rounded-2xl bg-white/5 shadow-lg ring-1 ring-white/6 transition-transform duration-300 group-hover:scale-[1.02]"
                >
                  <img
                    v-if="album.cover_url"
                    :src="album.cover_url"
                    :alt="album.title"
                    loading="lazy"
                    class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    @error="onImgError"
                  />
                  <div v-else class="flex h-full items-center justify-center">
                    <Images aria-hidden="true" class="text-3xl text-white/20" />
                  </div>
                  <button
                    type="button"
                    class="absolute top-2 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-red-500/20 text-red-400 opacity-0 transition group-hover:opacity-100 hover:bg-red-500/30"
                    :aria-label="`Remove ${album.title}`"
                    @click.prevent.stop="removeAlbum(album.album_id)"
                  >
                    <X aria-hidden="true" class="text-xs" />
                  </button>
                  <div
                    class="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100"
                  >
                    <div
                      class="bg-spotify/90 flex h-12 w-12 items-center justify-center rounded-full text-black shadow-xl"
                    >
                      <Play aria-hidden="true" class="text-lg" />
                    </div>
                  </div>
                </div>
                <p class="truncate text-sm font-semibold text-white">{{ album.title }}</p>
                <p class="truncate text-xs text-white/40">
                  {{ album.artist_name || 'Unknown artist' }}
                </p>
              </RouterLink>

              <!-- Infinite Scroll Sentinel -->
              <div ref="loadMoreSentinel" class="col-span-full h-10" />
            </div>

            <div
              v-else
              class="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/6 bg-white/2 px-6 py-16 text-center"
            >
              <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/4">
                <Images aria-hidden="true" class="text-xl text-white/20" />
              </div>
              <h3 class="text-base font-bold text-white">No saved albums</h3>
              <p class="text-sm text-white/40">Save albums to your library to find them quickly.</p>
            </div>
          </div>

          <!-- ──── ARTISTS TAB ──── -->
          <div v-if="activeTab === 'artists'" role="tabpanel" aria-live="polite">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-4">
              <h2 class="text-lg font-bold text-white">Followed Artists</h2>
              <div class="flex items-center gap-2">
                <span class="text-xs text-white/30 tabular-nums"
                  >{{ followedArtists.length }} artists</span
                >
                <button
                  type="button"
                  class="flex h-8 w-8 items-center justify-center rounded-full border border-white/6 bg-white/3 text-white/50 transition hover:bg-white/6 hover:text-white hover:border-white/12"
                  @click="viewMode = viewMode === 'grid' ? 'list' : 'grid'"
                  :aria-label="viewMode === 'grid' ? 'Switch to list view' : 'Switch to grid view'"
                  :aria-pressed="viewMode === 'list'"
                >
                  <List v-if="viewMode === 'grid'" class="h-4 w-4" aria-hidden="true" />
                  <LayoutGrid v-else class="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              v-if="sectionErrors.artists"
              class="rounded-xl bg-red-500/10 p-4 text-center text-sm text-red-400"
            >
              Could not load artists.
              <button @click="fetchArtists" class="underline">Retry</button>
            </div>

            <div v-else-if="followedArtists.length" class="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" ref="artistGridRef">
              <RouterLink
                v-for="artist in followedArtists"
                :key="artist.artist_id"
                :to="`/artist/${artist.artist_id}`"
                class="group relative block text-center"
              >
                <div
                  class="group-hover:ring-spotify/30 relative mx-auto mb-3 h-36 w-36 overflow-hidden rounded-full bg-white/4 ring-1 ring-white/6 transition-transform duration-300"
                >
                  <img
                    v-if="artist.cover_url"
                    :src="artist.cover_url"
                    :alt="artist.name"
                    loading="lazy"
                    class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    @error="onImgError"
                  />
                  <div v-else class="flex h-full items-center justify-center">
                    <User aria-hidden="true" class="text-3xl text-white/20" />
                  </div>
                  <button
                    type="button"
                    class="absolute top-0 right-0 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-red-500/20 text-red-400 opacity-0 transition group-hover:opacity-100 hover:bg-red-500/30"
                    :aria-label="`Unfollow ${artist.name}`"
                    @click.prevent.stop="unfollowArtist(artist.artist_id)"
                  >
                    <X aria-hidden="true" class="text-xs" />
                  </button>
                </div>
                <p class="truncate text-sm font-bold text-white">{{ artist.name }}</p>
                <p class="text-xs text-white/40">Artist</p>
              </RouterLink>

              <!-- Infinite Scroll Sentinel -->
              <div ref="loadMoreSentinel" class="col-span-full h-10" />
            </div>

            <div
              v-else
              class="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/6 bg-white/2 px-6 py-16 text-center"
            >
              <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/4">
                <Users aria-hidden="true" class="text-xl text-white/20" />
              </div>
              <h3 class="text-base font-bold text-white">No followed artists</h3>
              <p class="text-sm text-white/40">
                Follow artists to keep up with their latest releases.
              </p>
            </div>
          </div>

          <!-- ──── PLAYLISTS TAB ──── -->
          <div v-if="activeTab === 'playlists'" role="tabpanel" aria-live="polite">
            <div class="mb-4 flex items-center justify-between">
              <h2 class="text-lg font-bold text-white">My Playlists</h2>
              <button
                type="button"
                class="bg-spotify hover:bg-spotify-hover inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-black transition hover:scale-105"
                @click="showCreate = true"
              >
                <Plus aria-hidden="true" class="text-[10px]" />
                Create
              </button>
            </div>

            <div
              v-if="sectionErrors.playlists"
              class="rounded-xl bg-red-500/10 p-4 text-center text-sm text-red-400"
            >
              Could not load playlists.
              <button @click="fetchPlaylists" class="underline">Retry</button>
            </div>

            <div v-else-if="playlists.length" class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4" ref="playlistGridRef">
              <RouterLink
                v-for="playlist in playlists"
                :key="playlist.id"
                :to="`/playlist/${playlist.id}`"
                class="group rounded-2xl border border-white/6 bg-white/2 p-4 transition-transform duration-300 hover:-translate-y-0.5 hover:border-white/12 hover:bg-white/6"
              >
                <div
                  class="relative mb-3 aspect-square overflow-hidden rounded-xl bg-white/5 ring-1 ring-white/6"
                >
                  <img
                    v-if="playlist.cover_url"
                    :src="playlist.cover_url"
                    :alt="playlist.name"
                    loading="lazy"
                    class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    @error="onImgError"
                  />
                  <PlaylistCoverGrid
                    v-else
                    :covers="[]"
                    :track-count="playlist.track_count"
                    class="h-full w-full"
                  />
                  <button
                    type="button"
                    class="absolute top-2 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-red-500/20 text-red-400 opacity-0 transition group-hover:opacity-100 hover:bg-red-500/30"
                    :aria-label="`Delete ${playlist.name}`"
                    @click.prevent.stop="deletePlaylist(playlist.id)"
                  >
                    <X aria-hidden="true" class="text-xs" />
                  </button>
                  <div
                    class="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition group-hover:opacity-100"
                  >
                    <div
                      class="bg-spotify/90 flex h-12 w-12 items-center justify-center rounded-full text-black shadow-xl"
                    >
                      <Play aria-hidden="true" class="text-lg" />
                    </div>
                  </div>
                </div>
                <p class="truncate text-sm font-semibold text-white">{{ playlist.name }}</p>
                <p class="text-xs text-white/40">{{ playlist.track_count }} tracks</p>
              </RouterLink>

              <!-- Infinite Scroll Sentinel -->
              <div ref="loadMoreSentinel" class="col-span-full h-10" />
            </div>

            <div
              v-else
              class="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/6 bg-white/2 px-6 py-16 text-center"
            >
              <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/4">
                <List aria-hidden="true" class="text-xl text-white/20" />
              </div>
              <h3 class="text-base font-bold text-white">No playlists yet</h3>
              <p class="text-sm text-white/40">
                Create your first playlist to start organizing your music.
              </p>
              <button
                type="button"
                class="bg-spotify hover:bg-spotify-hover mt-2 rounded-full px-6 py-2.5 text-sm font-bold text-black transition"
                @click="showCreate = true"
              >
                <Plus aria-hidden="true" class="mr-1 text-xs" />
                Create Playlist
              </button>
            </div>
          </div>

          <!-- ──── HISTORY TAB ──── -->
          <div v-if="activeTab === 'history'" role="tabpanel" aria-live="polite">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-4">
              <h2 class="text-lg font-bold text-white">Recently Played</h2>
              <div class="flex items-center gap-2">
                <span class="text-xs text-white/30 tabular-nums"
                  >{{ recentTracks.length }} tracks</span
                >
                <button
                  type="button"
                  class="flex h-8 w-8 items-center justify-center rounded-full border border-white/6 bg-white/3 text-white/50 transition hover:bg-white/6 hover:text-white hover:border-white/12"
                  @click="viewMode = viewMode === 'grid' ? 'list' : 'grid'"
                  :aria-label="viewMode === 'grid' ? 'Switch to list view' : 'Switch to grid view'"
                  :aria-pressed="viewMode === 'list'"
                >
                  <List v-if="viewMode === 'grid'" class="h-4 w-4" aria-hidden="true" />
                  <LayoutGrid v-else class="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              v-if="sectionErrors.history"
              class="rounded-xl bg-red-500/10 p-4 text-center text-sm text-red-400"
            >
              Could not load history.
              <button @click="fetchHistory" class="underline">Retry</button>
            </div>

            <div v-else-if="recentTracks.length" class="overflow-hidden rounded-2xl border border-white/6 bg-white/2" ref="historyGridRef">
              <TrackRow
                v-for="(item, index) in recentTrackItems"
                :key="item.track_id"
                :track="item"
                :index="index"
                :queue="recentTrackItems"
              />

              <!-- Infinite Scroll Sentinel -->
              <div ref="loadMoreSentinel" class="h-10" />
            </div>

            <div
              v-else
              class="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/6 bg-white/2 px-6 py-16 text-center"
            >
              <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/4">
                <History aria-hidden="true" class="text-xl text-white/20" />
              </div>
              <h3 class="text-base font-bold text-white">No history yet</h3>
              <p class="text-sm text-white/40">
                Start playing tracks and your history will appear here.
              </p>
              <RouterLink
                to="/discover"
                class="bg-spotify hover:bg-spotify-hover mt-2 inline-flex rounded-full px-6 py-2.5 text-sm font-bold text-black transition"
              >
                Discover music
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ════════════════════════════════════════ -->
    <!-- CREATE PLAYLIST DIALOG                   -->
    <!-- ════════════════════════════════════════ -->
    <Dialog
      v-model:visible="showCreate"
      :modal="true"
      :draggable="false"
      :style="{ maxWidth: '440px', width: '90vw' }"
      :pt="{
        root: 'border-none',
        mask: 'surface-card bg-black/60',
        header: 'border-b border-white/5',
        title: 'text-white text-sm font-bold',
        content: 'p-0',
      }"
    >
      <template #header>
        <div class="flex items-center gap-2 px-1">
          <Plus aria-hidden="true" class="text-spotify text-sm" />
          <span>Create Playlist</span>
        </div>
      </template>

      <div class="space-y-5 p-6">
        <div>
          <label class="mb-2 block text-xs font-medium text-white/40">Name</label>
          <InputText v-model="newName" placeholder="My awesome playlist" class="w-full" />
        </div>
        <div>
          <label class="mb-2 block text-xs font-medium text-white/40">Description</label>
          <Textarea
            v-model="newDescription"
            placeholder="Optional description"
            rows="3"
            class="w-full"
          />
        </div>
        <div class="flex items-center gap-2">
          <Checkbox v-model="newIsPublic" :binary="true" input-id="playlist-public" />
          <label for="playlist-public" class="text-sm text-white/60">Public playlist</label>
        </div>
        <div class="flex justify-end gap-3 pt-2">
          <Button
            label="Cancel"
            severity="secondary"
            text
            class="text-sm"
            @click="showCreate = false"
          />
          <Button
            label="Create"
            severity="success"
            class="text-sm"
            :disabled="!newName.trim() || creating"
            :loading="creating"
            @click="handleCreate"
          />
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import {
  Heart,
  History,
  Images,
  LayoutGrid,
  List,
  Music,
  Play,
  Plus,
  Search,
  User,
  Users,
  X,
} from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import type { LibraryAlbum, LibraryArtist, LibraryTrack } from '@/services/api/library'
import type { PlaylistListItem } from '@/services/api/playlist'

import { PlaylistCoverGrid, TrackRow } from '@/components/music'
import { useAppToast } from '@/composables/useAppToast'
import { useLibraryApi } from '@/services/api/library'
import { usePlaylistsApi } from '@/services/api/playlist'
import { onImgError } from '@/utils/helpers'

const router = useRouter()
const libraryApi = useLibraryApi()
const playlistsApi = usePlaylistsApi()
const toast = useAppToast()

const loading = ref(false)
const activeTab = ref<'albums' | 'artists' | 'history' | 'playlists' | 'tracks'>('tracks')

// Pagination state
const trackPage = ref(1)
const albumPage = ref(1)
const artistPage = ref(1)
const historyPage = ref(1)
const LIMIT = 50

// Track loading state per tab
const trackLoading = ref(false)
const albumLoading = ref(false)
const artistLoading = ref(false)
const historyLoading = ref(false)
const hasMoreTracks = ref(true)
const hasMoreAlbums = ref(true)
const hasMoreArtists = ref(true)
const hasMoreHistory = ref(true)

// Library data
const likedTracks = ref<LibraryTrack[]>([])
const likedAlbums = ref<LibraryAlbum[]>([])
const followedArtists = ref<LibraryArtist[]>([])
const playlists = ref<PlaylistListItem[]>([])
const recentTracks = ref<LibraryTrack[]>([])
const recentTrackItems = computed(() => recentTracks.value.map((t) => ({ ...t, id: t.track_id })))
const trackFilter = ref('')

const sectionErrors = ref<Record<string, boolean>>({})

// View mode: 'grid' or 'list'
const viewMode = ref<'grid' | 'list'>('grid')

// Sort options
const sortBy = ref<'added_at' | 'album' | 'artist' | 'title'>('added_at')
const sortOptions = [
  { label: 'Recently Added', value: 'added_at' },
  { label: 'Title (A-Z)', value: 'title' },
  { label: 'Artist (A-Z)', value: 'artist' },
  { label: 'Album (A-Z)', value: 'album' },
]

// Create playlist
const showCreate = ref(false)
const creating = ref(false)
const newName = ref('')
const newDescription = ref('')
const newIsPublic = ref(true)

// IntersectionObserver for infinite scroll
const loadMoreObserver = ref<IntersectionObserver | null>(null)
const loadMoreSentinel = ref<HTMLElement | null>(null)

// ── Filtered & Sorted Tracks ──
const filteredTracks = computed(() => {
  const items = [...likedTracks.value]
  const filtered = trackFilter.value.trim()
    ? items.filter(
        (t) =>
          t.title.toLowerCase().includes(trackFilter.value.toLowerCase()) ||
          (t.artist_name || '').toLowerCase().includes(trackFilter.value.toLowerCase()) ||
          (t.album_title || '').toLowerCase().includes(trackFilter.value.toLowerCase()),
      )
    : items

  // Apply sort
  switch (sortBy.value) {
    case 'album':
      filtered.sort((a, b) => (a.album_title || '').localeCompare(b.album_title || ''))
      break
    case 'artist':
      filtered.sort((a, b) => (a.artist_name || '').localeCompare(b.artist_name || ''))
      break
    case 'title':
      filtered.sort((a, b) => (a.title || '').localeCompare(b.title || ''))
      break
    case 'added_at':
    default:
      // Already sorted by added_at from API (newest first)
      break
  }

  return filtered.map((t) => ({ ...t, id: t.track_id }))
})

// ── Tab definitions ──
const tabs = computed(() => [
  { count: likedTracks.value.length, icon: 'pi pi-heart', id: 'tracks', label: 'Tracks' },
  { count: likedAlbums.value.length, icon: 'pi pi-images', id: 'albums', label: 'Albums' },
  { count: followedArtists.value.length, icon: 'pi pi-users', id: 'artists', label: 'Artists' },
  { count: playlists.value.length, icon: 'pi pi-list', id: 'playlists', label: 'Playlists' },
  { count: recentTracks.value.length, icon: 'pi pi-history', id: 'history', label: 'History' },
])

function cleanupInfiniteScroll() {
  if (loadMoreObserver.value) {
    loadMoreObserver.value.disconnect()
    loadMoreObserver.value = null
  }
}

// ── Sort handler ──
function handleSortChange(value: 'added_at' | 'album' | 'artist' | 'title') {
  sortBy.value = value
}

// ── Infinite Scroll ──
function setupInfiniteScroll() {
  if (loadMoreObserver.value) {
    loadMoreObserver.value.disconnect()
  }

  loadMoreObserver.value = new IntersectionObserver(
    (entries) => {
      const entry = entries[0]
      if (entry.isIntersecting && !isLoadingCurrentTab.value && hasMoreCurrentTab.value) {
        loadMoreCurrentTab()
      }
    },
    { rootMargin: '200px', threshold: 0.1 },
  )

  if (loadMoreSentinel.value) {
    loadMoreObserver.value.observe(loadMoreSentinel.value)
  }
}

// Current tab loading state
const isLoadingCurrentTab = computed(() => {
  switch (activeTab.value) {
    case 'albums':
      return albumLoading.value
    case 'artists':
      return artistLoading.value
    case 'history':
      return historyLoading.value
    case 'tracks':
      return trackLoading.value
    default:
      return false
  }
})

const hasMoreCurrentTab = computed(() => {
  switch (activeTab.value) {
    case 'albums':
      return hasMoreAlbums.value
    case 'artists':
      return hasMoreArtists.value
    case 'history':
      return hasMoreHistory.value
    case 'tracks':
      return hasMoreTracks.value
    default:
      return false
  }
})

// Load more for current tab
async function loadMoreCurrentTab() {
  switch (activeTab.value) {
    case 'albums':
      await fetchAlbums(++albumPage.value)
      break
    case 'artists':
      await fetchArtists(++artistPage.value)
      break
    case 'history':
      await fetchHistory(++historyPage.value)
      break
    case 'tracks':
      await fetchTracks(++trackPage.value)
      break
  }
}

// Reset pagination when tab changes
watch(activeTab, (newTab) => {
  // Reset view mode for each tab
  viewMode.value = 'grid'
  // Reset sort when switching tabs
  if (newTab !== 'tracks') {
    sortBy.value = 'added_at'
  }
  // Setup infinite scroll for new tab
  nextTick(() => {
    setupInfiniteScroll()
  })
})

// ── Actions ──
async function deletePlaylist(playlistId: string) {
  try {
    await playlistsApi.deletePlaylist(playlistId)
    playlists.value = playlists.value.filter((p) => p.id !== playlistId)
    toast.success('Removed')
  } catch {
    toast.error('Failed to delete playlist')
  }
}

async function fetchAlbums(page = 1) {
  if (page === 1) {
    loading.value = true
  } else {
    albumLoading.value = true
  }
  try {
    const data = await libraryApi.getLikedAlbums({ limit: LIMIT, page })
    if (page === 1) {
      likedAlbums.value = Array.isArray(data) ? (data as LibraryAlbum[]) : []
    } else {
      likedAlbums.value.push(...(Array.isArray(data) ? (data as LibraryAlbum[]) : []))
    }
    sectionErrors.value.albums = false
    hasMoreAlbums.value = Array.isArray(data) ? (data as LibraryAlbum[]).length >= LIMIT : false
  } catch {
    sectionErrors.value.albums = true
    hasMoreAlbums.value = false
  } finally {
    loading.value = false
    albumLoading.value = false
  }
}

async function fetchAll() {
  trackPage.value = 1
  albumPage.value = 1
  artistPage.value = 1
  historyPage.value = 1
  hasMoreTracks.value = true
  hasMoreAlbums.value = true
  hasMoreArtists.value = true
  hasMoreHistory.value = true

  await Promise.all([
    fetchTracks(),
    fetchAlbums(),
    fetchArtists(),
    fetchPlaylists(),
    fetchHistory(),
  ])
}

async function fetchArtists(page = 1) {
  if (page === 1) {
    loading.value = true
  } else {
    artistLoading.value = true
  }
  try {
    const data = await libraryApi.getFollowedArtists({ limit: LIMIT, page })
    if (page === 1) {
      followedArtists.value = Array.isArray(data) ? (data as LibraryArtist[]) : []
    } else {
      followedArtists.value.push(...(Array.isArray(data) ? (data as LibraryArtist[]) : []))
    }
    sectionErrors.value.artists = false
    hasMoreArtists.value = Array.isArray(data) ? (data as LibraryArtist[]).length >= LIMIT : false
  } catch {
    sectionErrors.value.artists = true
    hasMoreArtists.value = false
  } finally {
    loading.value = false
    artistLoading.value = false
  }
}

async function fetchHistory(page = 1) {
  if (page === 1) {
    loading.value = true
  } else {
    historyLoading.value = true
  }
  try {
    const data = await libraryApi.getRecentlyPlayed({ limit: LIMIT })
    if (page === 1) {
      recentTracks.value = Array.isArray(data) ? (data as LibraryTrack[]) : []
    } else {
      recentTracks.value.push(...(Array.isArray(data) ? (data as LibraryTrack[]) : []))
    }
    sectionErrors.value.history = false
    hasMoreHistory.value = Array.isArray(data) ? (data as LibraryTrack[]).length >= LIMIT : false
  } catch {
    sectionErrors.value.history = true
    hasMoreHistory.value = false
  } finally {
    loading.value = false
    historyLoading.value = false
  }
}

async function fetchPlaylists() {
  loading.value = true
  try {
    const data = await playlistsApi.getMyPlaylists()
    playlists.value = Array.isArray(data) ? (data as PlaylistListItem[]) : []
    sectionErrors.value.playlists = false
  } catch {
    sectionErrors.value.playlists = true
  } finally {
    loading.value = false
  }
}

// ── Fetch functions ──
async function fetchTracks(page = 1) {
  if (page === 1) {
    loading.value = true
  } else {
    trackLoading.value = true
  }
  try {
    const data = await libraryApi.getLikedTracks({ limit: LIMIT, page })
    if (page === 1) {
      likedTracks.value = Array.isArray(data) ? (data as LibraryTrack[]) : []
    } else {
      likedTracks.value.push(...(Array.isArray(data) ? (data as LibraryTrack[]) : []))
    }
    sectionErrors.value.tracks = false
    hasMoreTracks.value = Array.isArray(data) ? (data as LibraryTrack[]).length >= LIMIT : false
  } catch {
    sectionErrors.value.tracks = true
    hasMoreTracks.value = false
  } finally {
    loading.value = false
    trackLoading.value = false
  }
}

async function handleCreate() {
  if (!newName.value.trim() || creating.value) return
  creating.value = true
  try {
    const result = await playlistsApi.createPlaylist({
      description: newDescription.value.trim() || undefined,
      is_public: newIsPublic.value,
      name: newName.value.trim(),
    })
    showCreate.value = false
    newName.value = ''
    newDescription.value = ''
    if (result?.id) {
      await router.push(`/playlist/${result.id}`)
    } else {
      await fetchPlaylists()
    }
  } catch {
    toast.error('Failed to create playlist')
  } finally {
    creating.value = false
  }
}

async function removeAlbum(albumId: number | string) {
  try {
    await libraryApi.unlikeAlbum(albumId)
    likedAlbums.value = likedAlbums.value.filter((a) => a.album_id !== albumId)
    toast.success('Removed')
  } catch {
    toast.error('Failed to remove album')
  }
}

async function removeTrack(trackId: number | string) {
  try {
    await libraryApi.unlikeTrack(trackId)
    likedTracks.value = likedTracks.value.filter((t) => t.track_id !== trackId)
    toast.success('Removed')
  } catch {
    toast.error('Failed to remove track')
  }
}

async function unfollowArtist(artistId: number | string) {
  try {
    await libraryApi.unfollowArtist(artistId)
    followedArtists.value = followedArtists.value.filter((a) => a.artist_id !== artistId)
    toast.success('Removed')
  } catch {
    toast.error('Failed to unfollow artist')
  }
}

onMounted(() => {
  void fetchAll()
  // Setup initial infinite scroll
  nextTick(() => {
    setupInfiniteScroll()
  })
})

onUnmounted(() => {
  cleanupInfiniteScroll()
})
</script>