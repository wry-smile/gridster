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
        'src/lib/**/*.d.ts',
        'src/lib/**/*Types.ts',
        'src/lib/**/*.spec.ts',
        'src/lib/**/*.test.ts',
        'src/lib/tests/**',
        'src/lib/core/gridster-item-config.ts',
        'src/lib/core/gridster-renderer-types.ts',
        'src/lib/core/gridster-resize-event-type.ts',
        'src/lib/styles.css',
      ],
    },
  },
})
