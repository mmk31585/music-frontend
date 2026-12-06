import type { RouteRecordRaw } from 'vue-router'

import LayoutAuth from '@/layouts/LayoutAuth.vue'
import AuthView from '@/views/auth/AuthView.vue'

export const authRoutes: RouteRecordRaw[] = [
  {
    children: [
      {
        component: AuthView,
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
