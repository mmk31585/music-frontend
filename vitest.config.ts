import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig, mergeConfig } from 'vitest/config'

import viteConfig from './vite.config'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      coverage: {
        exclude: [
          'src/**/*.d.ts',
          'src/**/__tests__/**',
          'src/tests/**',
          'src/app.ts',
          'src/**/docs.md',
          'docs/**',
          'dist/**',
        ],
        include: ['src/**/*.{ts,vue}'],
        provider: 'v8',
        reporter: ['text', 'html', 'lcov'],
      },
      environment: 'jsdom',
      exclude: [...configDefaults.exclude, 'e2e/**', 'tests/e2e/**', 'seed.spec.ts', 'specs/**'],
      globals: true,
      root: fileURLToPath(new URL('./', import.meta.url)),
      setupFiles: ['src/tests/setup.ts'],
    },
  }),
)
