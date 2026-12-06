import type { RouteRecordRaw } from 'vue-router'

import LayoutAdmin from '@/layouts/LayoutAdmin.vue'

export const adminRoutes: RouteRecordRaw[] = [
  {
    children: [
      {
        component: () =>
          import(/* webpackChunkName: "admin-dashboard" */ '@/pages/admin/PageAdminDashboard.vue'),
        meta: { title: 'Dashboard' },
        name: 'admin.dashboard',
        path: '',
      },
      {
        component: () =>
          import(/* webpackChunkName: "admin-catalog" */ '@/pages/admin/PageAdminCatalog.vue'),
        meta: { title: 'Catalog' },
        name: 'admin.catalog',
        path: 'catalog',
      },
      {
        component: () =>
          import(/* webpackChunkName: "admin-tracks" */ '@/pages/admin/PageAdminTracks.vue'),
        meta: { title: 'Tracks' },
        name: 'admin.tracks',
        path: 'tracks',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "admin-track-detail" */ '@/pages/admin/PageAdminTrackDetail.vue'
          ),
        meta: { title: 'Track Detail' },
        name: 'admin.track.detail',
        path: 'tracks/:id',
      },
      {
        component: () =>
          import(/* webpackChunkName: "admin-artists" */ '@/pages/admin/AdminArtistsPage.vue'),
        meta: { title: 'Artists' },
        name: 'admin.artists',
        path: 'artists',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "admin-artist-detail" */ '@/pages/admin/PageAdminArtistDetail.vue'
          ),
        meta: { title: 'Artist Detail' },
        name: 'admin.artist.detail',
        path: 'artists/:id',
      },
      {
        component: () =>
          import(/* webpackChunkName: "admin-albums" */ '@/pages/admin/AdminAlbumsPage.vue'),
        meta: { title: 'Albums' },
        name: 'admin.albums',
        path: 'albums',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "admin-album-detail" */ '@/pages/admin/PageAdminAlbumDetail.vue'
          ),
        meta: { title: 'Album Detail' },
        name: 'admin.album.detail',
        path: 'albums/:id',
      },
      {
        component: () =>
          import(/* webpackChunkName: "admin-genres" */ '@/pages/admin/AdminGenresPage.vue'),
        meta: { title: 'Genres' },
        name: 'admin.genres',
        path: 'genres',
      },
      {
        component: () =>
          import(/* webpackChunkName: "admin-users" */ '@/pages/admin/PageAdminUsers.vue'),
        meta: { title: 'Users' },
        name: 'admin.users',
        path: 'users',
      },
      {
        component: () =>
          import(/* webpackChunkName: "admin-media" */ '@/pages/admin/PageAdminMedia.vue'),
        meta: { title: 'Media' },
        name: 'admin.media',
        path: 'media',
      },
      {
        component: () =>
          import(/* webpackChunkName: "admin-videos" */ '@/pages/admin/PageAdminVideos.vue'),
        meta: { title: 'Videos' },
        name: 'admin.videos',
        path: 'videos',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "admin-video-upload" */ '@/pages/admin/PageAdminVideoUpload.vue'
          ),
        meta: { title: 'Video Upload' },
        name: 'admin.video-upload',
        path: 'video-upload',
      },
      {
        component: () =>
          import(/* webpackChunkName: "admin-import" */ '@/pages/admin/PageAdminImport.vue'),
        meta: { title: 'Import from Internet' },
        name: 'admin.import',
        path: 'import',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "admin-import-artist" */ '@/pages/admin/PageAdminImportArtist.vue'
          ),
        meta: { title: 'Import by Artist' },
        name: 'admin.import.artist',
        path: 'import/artist',
      },
      {
        component: () =>
          import(/* webpackChunkName: "admin-ingestion" */ '@/pages/admin/PageAdminIngestion.vue'),
        meta: { title: 'Music Ingestion' },
        name: 'admin.ingestion',
        path: 'ingestion',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "admin-ingestion-review" */ '@/pages/admin/PageAdminIngestionReview.vue'
          ),
        meta: { title: 'Review Draft' },
        name: 'admin.ingestion.review',
        path: 'ingestion/review/:id',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "admin-moderation" */ '@/pages/admin/PageAdminModeration.vue'
          ),
        meta: { title: 'Moderation' },
        name: 'admin.moderation',
        path: 'moderation',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "admin-subscriptions" */ '@/pages/admin/PageAdminSubscriptions.vue'
          ),
        meta: { title: 'Subscriptions' },
        name: 'admin.subscriptions',
        path: 'subscriptions',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "admin-contributions" */ '@/pages/admin/PageAdminContributions.vue'
          ),
        meta: { title: 'Contributions' },
        name: 'admin.contributions',
        path: 'contributions',
      },
      {
        component: () =>
          import(/* webpackChunkName: "admin-analytics" */ '@/pages/admin/PageAdminAnalytics.vue'),
        meta: { title: 'Analytics' },
        name: 'admin.analytics',
        path: 'analytics',
      },
      {
        component: () =>
          import(/* webpackChunkName: "admin-cache" */ '@/pages/admin/PageAdminCache.vue'),
        meta: { title: 'Cache Management' },
        name: 'admin.cache',
        path: 'cache',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "admin-permissions" */ '@/pages/admin/PageAdminPermissions.vue'
          ),
        meta: { title: 'Permissions' },
        name: 'admin.permissions',
        path: 'permissions',
      },
      {
        component: () =>
          import(/* webpackChunkName: "admin-settings" */ '@/pages/admin/PageAdminSettings.vue'),
        meta: { title: 'Settings' },
        name: 'admin.settings',
        path: 'settings',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "admin-featured" */ '@/pages/admin/PageAdminFeatured.vue'
          ),
        meta: { title: 'Featured' },
        name: 'admin.featured',
        path: 'featured',
      },
    ],
    component: LayoutAdmin,
    meta: {
      requiresAuth: true,
      requiresRole: 'admin',
    },
    path: '/admin',
  },
]
