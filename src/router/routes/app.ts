import type { RouteRecordRaw } from 'vue-router'

import LayoutMusicApp from '@/layouts/LayoutMusicApp.vue'

export const appRoutes: RouteRecordRaw[] = [
  {
    children: [
      {
        component: () => import(/* webpackChunkName: "app-home" */ '@/pages/app/PageHome.vue'),
        meta: { title: 'Home' },
        name: 'app.home',
        path: '',
      },
      {
        component: () => import(/* webpackChunkName: "app-search" */ '@/pages/app/PageSearch.vue'),
        meta: { title: 'Search' },
        name: 'search',
        path: 'search',
      },
      {
        component: () => import(/* webpackChunkName: "app-search" */ '@/pages/app/PageSearch.vue'),
        meta: { title: 'Browse' },
        name: 'browse',
        path: 'browse',
      },
      {
        path: 'discover',
        redirect: '/search',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "app-recommendations" */ '@/pages/app/recommendations/PageRecommendationsHub.vue'
          ),
        meta: { title: 'Recommendations' },
        name: 'recommendations',
        path: 'recommendations',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "app-recommendations-for-you" */ '@/pages/app/recommendations/PageRecommendationsForYou.vue'
          ),
        meta: { title: 'For You' },
        name: 'recommendations.for-you',
        path: 'recommendations/for-you',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "app-recommendations-popular" */ '@/pages/app/recommendations/PageRecommendationsPopular.vue'
          ),
        meta: { title: 'Popular' },
        name: 'recommendations.popular',
        path: 'recommendations/popular',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "app-recommendations-best" */ '@/pages/app/recommendations/PageRecommendationsBest.vue'
          ),
        meta: { title: 'Best' },
        name: 'recommendations.best',
        path: 'recommendations/best',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "app-recommendations-recent" */ '@/pages/app/recommendations/PageRecommendationsRecent.vue'
          ),
        meta: { title: 'Recent' },
        name: 'recommendations.recent',
        path: 'recommendations/recent',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-library" */ '@/pages/app/PageLibrary.vue'),
        meta: { requiresAuth: true, title: 'Library' },
        name: 'library',
        path: 'library',
      },
      {
        path: 'playlists',
        redirect: '/library',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "app-playlist-detail" */ '@/pages/app/PagePlaylistDetail.vue'
          ),
        meta: { title: 'Playlist' },
        name: 'playlist.detail',
        path: 'playlist/:id',
      },
      {
        path: 'recently-played',
        redirect: '/library',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-track-detail" */ '@/pages/app/PageTrack.vue'),
        meta: { title: 'Track' },
        name: 'track.detail',
        path: 'track/:id',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-album-detail" */ '@/pages/app/PageAlbum.vue'),
        meta: { title: 'Album' },
        name: 'album.detail',
        path: 'album/:id',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-artist-detail" */ '@/pages/app/PageArtist.vue'),
        meta: { title: 'Artist' },
        name: 'artist.detail',
        path: 'artist/:id',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-explore" */ '@/pages/app/PageExplore.vue'),
        meta: { title: 'Explore' },
        name: 'app.explore',
        path: 'explore',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-create-edit" */ '@/pages/app/PageCreateEdit.vue'),
        meta: { requiresAuth: true, title: 'Create Edit' },
        name: 'app.create-edit',
        path: 'create-edit',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-notifications" */ '@/pages/app/PageNotifications.vue'),
        meta: { requiresAuth: true, title: 'Notifications' },
        name: 'notifications',
        path: 'notifications',
      },
      {
        component: () => import(/* webpackChunkName: "app-social" */ '@/pages/app/PageSocial.vue'),
        meta: { requiresAuth: true, title: 'Social Hub' },
        name: 'social',
        path: 'social',
      },
      {
        alias: 'social/party/:id',
        component: () =>
          import(/* webpackChunkName: "app-party-detail" */ '@/pages/app/PagePartyDetail.vue'),
        meta: { title: 'Listening Party' },
        name: 'social.party',
        path: 'social/parties/:id',
      },
      {
        alias: 'social/room/:id',
        component: () =>
          import(/* webpackChunkName: "app-room-live" */ '@/pages/app/PageRoomLive.vue'),
        meta: { title: 'Live Room' },
        name: 'social.room',
        path: 'social/rooms/:id',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-clubs-browse" */ '@/pages/app/PageClubsBrowse.vue'),
        meta: { requiresAuth: true, title: 'Browse Clubs' },
        name: 'social.clubs.browse',
        path: 'social/clubs/browse',
      },
      {
        alias: 'social/club/:id',
        component: () =>
          import(/* webpackChunkName: "app-club-detail" */ '@/pages/app/PageClubDetail.vue'),
        meta: { title: 'Music Club' },
        name: 'social.club',
        path: 'social/clubs/:id',
      },
      {
        path: 'profile',
        redirect: { name: 'user.profile' },
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-user-profile" */ '@/pages/app/PageUserProfile.vue'),
        meta: { title: 'Profile' },
        name: 'user.profile',
        path: 'user/:id?',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-settings" */ '@/pages/app/PageUserSettings.vue'),
        meta: { requiresAuth: true, title: 'Settings' },
        name: 'settings',
        path: 'settings',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-reports" */ '@/pages/app/PageMyReports.vue'),
        meta: { requiresAuth: true, title: 'Reports' },
        name: 'reports',
        path: 'reports',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-help" */ '@/pages/app/PageHelp.vue'),
        meta: { title: 'Help' },
        name: 'help',
        path: 'help',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-subscription" */ '@/pages/app/PageSubscriptions.vue'),
        meta: { requiresAuth: true, title: 'Subscription' },
        name: 'subscription',
        path: 'subscription',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-contributions" */ '@/pages/app/PageContributions.vue'),
        meta: { requiresAuth: true, title: 'Contributions' },
        name: 'contributions',
        path: 'contributions',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "app-creator-dashboard" */ '@/pages/app/PageCreatorDashboard.vue'
          ),
        meta: { requiresAuth: true, title: 'Creator Dashboard' },
        name: 'creator.dashboard',
        path: 'creator-dashboard',
      },
      {
        component: () => import(/* webpackChunkName: "app-upload" */ '@/pages/app/PageUpload.vue'),
        meta: { requiresAuth: true, requiresPermission: 'upload_track', title: 'Upload' },
        name: 'app.upload',
        path: 'upload',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-upload-review" */ '@/pages/app/PageUploadReview.vue'),
        meta: { requiresAuth: true, requiresPermission: 'review_uploads', title: 'Upload Review' },
        name: 'app.upload-review',
        path: 'upload/review',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-gamification" */ '@/pages/app/PageGamification.vue'),
        meta: { requiresAuth: true, title: 'Gamification' },
        name: 'gamification',
        path: 'gamification',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "app-listening-stats" */ '@/pages/app/PageListeningStats.vue'
          ),
        meta: { requiresAuth: true, title: 'Listening Stats' },
        name: 'listening-stats',
        path: 'stats',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-mood-explorer" */ '@/pages/app/PageAIMoodExplorer.vue'),
        meta: { title: 'Mood Explorer' },
        name: 'ai.mood-explorer',
        path: 'ai/mood-explorer',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "app-playlist-generator" */ '@/pages/app/PageAIPlaylistGenerator.vue'
          ),
        meta: { requiresAuth: true, title: 'AI Playlist Generator' },
        name: 'ai.playlist-generator',
        path: 'ai/playlist-generator',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-music-videos" */ '@/pages/app/PageMusicVideos.vue'),
        meta: { title: 'Music Videos' },
        name: 'app.videos',
        path: 'videos',
      },
      {
        component: () =>
          import(/* webpackChunkName: "app-music-video" */ '@/pages/app/PageMusicVideo.vue'),
        meta: { title: 'Music Video' },
        name: 'app.music-video',
        path: 'music-video/:videoId',
      },
    ],
    component: LayoutMusicApp,
    path: '/',
  },
]
