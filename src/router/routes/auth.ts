import type { RouteRecordRaw } from 'vue-router'

import LayoutAuth from '@/layouts/LayoutAuth.vue'
import AuthPage from '@/pages/auth/AuthPage.vue'

export const authRoutes: RouteRecordRaw[] = [
  {
    children: [
      {
        component: AuthPage,
        meta: {
          title: 'Login',
        },
        name: 'auth',
        path: '',
      },
    ],
    component: LayoutAuth,
    meta: {
      guestOnly: true,
    },
    path: '/auth',
  },
]
