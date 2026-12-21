import type { RouteRecordRaw } from 'vue-router'

import { adminRoutes } from './admin'
import { appRoutes } from './app'
import { authRoutes } from './auth'

const routes: RouteRecordRaw[] = [
  {
    component: () =>
      import(/* webpackChunkName: "error-maintenance" */ '@/pages/errors/PageMaintenance.vue'),
    meta: {
      layout: 'layout-empty',
      title: 'Under Maintenance',
    },
    name: 'maintenance',
    path: '/maintenance',
  },
  ...authRoutes,
  {
    component: () =>
      import(/* webpackChunkName: "legal-privacy" */ '@/pages/legal/PrivacyPage.vue'),
    meta: {
      layout: 'layout-empty',
      title: 'حریم خصوصی و قوانین — MUSE',
    },
    name: 'privacy',
    path: '/privacy',
  },
  {
    children: [
      {
        component: () =>
          import(
            /* webpackChunkName: "onboarding-genres" */ '@/pages/onboarding/PageGenreOnboarding.vue'
          ),
        meta: { requiresAuth: true, title: 'Onboarding' },
        name: 'onboarding',
        path: '',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "onboarding-genres" */ '@/pages/onboarding/PageGenreOnboarding.vue'
          ),
        meta: { requiresAuth: true, title: 'Genre Onboarding' },
        name: 'onboarding.genres',
        path: 'genres',
      },
    ],
    meta: { layout: 'layout-empty' },
    path: '/onboarding',
  },
  ...appRoutes,
  ...adminRoutes,
  {
    component: () =>
      import(/* webpackChunkName: "error-not-found" */ '@/pages/errors/PageNotFound.vue'),
    meta: {
      layout: 'layout-app',
      title: 'Page Not Found',
    },
    name: 'not-found',
    path: '/:pathMatch(.*)*',
  },
]

export default routes
