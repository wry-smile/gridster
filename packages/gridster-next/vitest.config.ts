import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.ts'],
    globals: false,
    setupFiles: [],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html', 'lcov'],
      reportsDirectory: './coverage',
      include: ['src/lib/**/*.{ts,vue}'],
      exclude: [
        'src/lib/index.ts',
        'src/lib/components/**',
        'src/lib/**/*.d.ts',
        'src/lib/**/*Types.ts',
        'src/lib/**/*.spec.ts',
        'src/lib/**/*.test.ts',
        'src/lib/tests/**',
        'src/lib/types/**',
        'src/lib/core/gridsterItemConfig.ts',
        'src/lib/core/gridsterRendererTypes.ts',
        'src/lib/core/gridsterResizeEventType.ts',
        'src/lib/styles.css',
      ],
    },
  },
})
