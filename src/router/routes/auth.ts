import type { RouteRecordRaw } from 'vue-router'

import LayoutAuth from '@/layouts/LayoutAuth.vue'

export const authRoutes: RouteRecordRaw[] = [
  {
    children: [
      {
        component: () => import(/* webpackChunkName: "auth-login" */ '@/pages/auth/PageLogin.vue'),
        meta: {
          title: 'Login',
        },
        name: 'auth.login',
        path: 'login',
      },
      {
        component: () =>
          import(/* webpackChunkName: "auth-register" */ '@/pages/auth/PageRegister.vue'),
        meta: {
          title: 'Register',
        },
        name: 'auth.register',
        path: 'register',
      },
      {
        component: () =>
          import(/* webpackChunkName: "auth-phone-login" */ '@/pages/auth/PagePhoneLogin.vue'),
        meta: {
          title: 'ورود با شماره',
        },
        name: 'auth.phone-login',
        path: 'phone-login',
      },
      {
        component: () =>
          import(
            /* webpackChunkName: "auth-forgot-password" */ '@/pages/auth/PageForgotPassword.vue'
          ),
        meta: {
          title: 'Forgot Password',
        },
        name: 'auth.forgot-password',
        path: 'forgot-password',
      },
    ],
    component: LayoutAuth,
    meta: {
      guestOnly: true,
    },
    path: '/auth',
  },
]
