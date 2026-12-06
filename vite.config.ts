import { PrimeVueResolver } from '@primevue/auto-import-resolver'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'
import Components from 'unplugin-vue-components/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        chunkFileNames: 'assets/[name]-[hash:8].js',
      },
    },
  },
  define: {
    __VUE_I18N_FULL_INSTALL__: true,
    __VUE_I18N_LEGACY_API__: false,
  },
  plugins: [
    vue(),
    Components({
      resolvers: [PrimeVueResolver()],
    }),
    tailwindcss(),
    VitePWA({
      devOptions: {
        enabled: false,
        type: 'module',
      },
      includeAssets: ['icons/icon.svg'],
      manifest: {
        background_color: '#050505',
        categories: ['music', 'entertainment', 'social'],
        description:
          'Discover and stream Persian music. Create playlists, follow artists, and connect with the community.',
        dir: 'rtl',
        display: 'standalone',
        icons: [
          {
            purpose: 'any',
            sizes: '192x192',
            src: 'icons/icon-192.png',
            type: 'image/png',
          },
          {
            purpose: 'any',
            sizes: '512x512',
            src: 'icons/icon-512.png',
            type: 'image/png',
          },
          {
            purpose: 'maskable',
            sizes: '512x512',
            src: 'icons/icon-maskable-512.png',
            type: 'image/png',
          },
          {
            purpose: 'any',
            sizes: 'any',
            src: 'icons/icon.svg',
            type: 'image/svg+xml',
          },
        ],
        lang: 'fa-IR',
        name: 'Muse — Persian Music Platform',
        orientation: 'portrait',
        scope: '/',
        short_name: 'Muse',
        shortcuts: [
          {
            description: 'View your profile',
            icons: [{ sizes: 'any', src: 'icons/icon.svg' }],
            name: 'My Profile',
            short_name: 'Profile',
            url: '/profile',
          },
          {
            description: 'View your liked tracks',
            icons: [{ sizes: 'any', src: 'icons/icon.svg' }],
            name: 'Liked Tracks',
            short_name: 'Tracks',
            url: '/library',
          },
        ],
        start_url: '/',
        theme_color: '#050505',
      },
      registerType: 'prompt',
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\/v1\//, /^\/uploads\//],
        runtimeCaching: [
          {
            handler: 'CacheFirst',
            options: {
              cacheableResponse: {
                statuses: [0, 200],
              },
              cacheName: 'muse-images',
              expiration: {
                maxAgeSeconds: 30 * 24 * 60 * 60,
                maxEntries: 200,
              },
            },
            urlPattern: /\.(?:png|jpg|jpeg|gif|webp|avif|svg)$/,
          },
          {
            handler: 'NetworkFirst',
            options: {
              cacheName: 'muse-api',
              expiration: {
                maxAgeSeconds: 24 * 60 * 60,
                maxEntries: 100,
              },
              networkTimeoutSeconds: 4,
            },
            urlPattern: /^\/api\/v1\/(?!.*(?:stream|audio|hls|m3u8|ts|mp3|aac|flac|ogg|wav|auth\/me|home)).*$/,
          },
          {
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'muse-stats',
              expiration: {
                maxAgeSeconds: 60 * 60,
              },
            },
            urlPattern: /^\/api\/v1\/(?:gamification|recommendations\/stats)/,
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    allowedHosts: true,
    hmr: {
      clientPort: 3000,
      host: 'localhost',
    },
    host: '0.0.0.0',
    port: 3000,
    proxy: {
      '/api/v1': {
        changeOrigin: true,
        secure: false,
        target: 'http://localhost:8080',
      },
      '/uploads': {
        changeOrigin: true,
        target: 'http://localhost:8080',
      },
    },
  },
})
