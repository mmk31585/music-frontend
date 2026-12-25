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
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          // Split only standalone leaf packages to avoid vendor-vue TDZ cycles.
          if (id.includes('music-metadata-browser') || id.includes('file-type') || id.includes('strtok3')) {
            return 'vendor-audio-meta'
          }
          if (id.includes('lucide-vue-next')) return 'vendor-icons'
          if (id.includes('primevue') || id.includes('@primeuix')) return 'vendor-primevue'
          if (id.includes('crypto-js')) return 'vendor-crypto'
          if (id.includes('zod')) return 'vendor-zod'
        },
      },
    },
  },
  define: {
    __VUE_I18N_FULL_INSTALL__: true,
    __VUE_I18N_LEGACY_API__: false,
  },
  optimizeDeps: {
    include: [
      'primevue/button',
      'primevue/checkbox',
      'primevue/dialog',
      'primevue/drawer',
      'primevue/inputtext',
      'primevue/menu',
      'primevue/message',
      'primevue/popover',
      'primevue/scrolltop',
      'primevue/skeleton',
      'primevue/slider',
      'primevue/tab',
      'primevue/tablist',
      'primevue/tabpanel',
      'primevue/tabpanels',
      'primevue/tabs',
      'primevue/toast',
    ],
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
      includeAssets: ['icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'],
      includeManifestIcons: false,
      manifest: {
        background_color: '#07080b',
        categories: ['music', 'entertainment', 'social'],
        description: 'کشف و پخش موسیقی فارسی و بین‌المللی، ساخت پلی‌لیست و گوش‌دادن آفلاین.',
        dir: 'rtl',
        display: 'standalone',
        icons: [
          {
            purpose: 'any',
            sizes: '192x192',
            src: 'assets/brand/app-icons/icon-192x192.png',
            type: 'image/png',
          },
          {
            purpose: 'any',
            sizes: '512x512',
            src: 'assets/brand/app-icons/icon-512x512.png',
            type: 'image/png',
          },
          {
            purpose: 'maskable',
            sizes: '192x192',
            src: 'assets/brand/app-icons/maskable-192x192.png',
            type: 'image/png',
          },
          {
            purpose: 'maskable',
            sizes: '512x512',
            src: 'assets/brand/app-icons/maskable-512x512.png',
            type: 'image/png',
          },
          {
            purpose: 'any',
            sizes: 'any',
            src: 'icons/icon.svg',
            type: 'image/svg+xml',
          },
        ],
        id: '/',
        lang: 'fa-IR',
        name: 'MUSE — پلتفرم موسیقی',
        orientation: 'any',
        scope: '/',
        short_name: 'MUSE',
        shortcuts: [
          {
            description: 'مشاهده کتابخانه و آهنگ‌های پسندیده',
            icons: [{ sizes: '192x192', src: 'assets/brand/app-icons/icon-192x192.png', type: 'image/png' }],
            name: 'کتابخانه من',
            short_name: 'کتابخانه',
            url: '/library',
          },
          {
            description: 'جستجو و کشف موسیقی جدید',
            icons: [{ sizes: '192x192', src: 'assets/brand/app-icons/icon-192x192.png', type: 'image/png' }],
            name: 'جستجو',
            short_name: 'جستجو',
            url: '/search',
          },
        ],
        start_url: '/',
        theme_color: '#07080b',
      },
      registerType: 'prompt',
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/uploads\//],
        skipWaiting: true,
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
            urlPattern: /\.(?:png|jpg|jpeg|gif|webp|avif|svg)(?:\?.*)?$/i,
          },
          {
            // Only cache public read-only catalog metadata & lyrics.
            // Private user APIs (profile, library, playlists, sessions) stay network-only.
            handler: 'NetworkFirst',
            options: {
              cacheName: 'muse-public-catalog',
              expiration: {
                maxAgeSeconds: 12 * 60 * 60,
                maxEntries: 80,
              },
              networkTimeoutSeconds: 4,
            },
            urlPattern:
              /^\/api\/v1\/(?:catalog|tracks|albums|artists|genres|browse|lyrics)(?:\/|\?|$)(?!.*(?:stream|audio|hls|m3u8|mp3|aac|flac|ogg|wav))/i,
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
    },
    host: '0.0.0.0',
    port: 3000,
    proxy: {
      '/api/v1': {
        changeOrigin: true,
        secure: false,
        target: 'http://localhost:8080',
        ws: true,
      },
      '/uploads': {
        changeOrigin: true,
        target: 'http://localhost:8080',
      },
    },
  },
})
