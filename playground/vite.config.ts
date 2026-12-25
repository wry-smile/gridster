import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: [
      {
        find: '@wry-smile/gridster/styles.css',
        replacement: fileURLToPath(
          new URL('../packages/gridster/src/lib/styles.css', import.meta.url),
        ),
      },
      {
        find: '@wry-smile/gridster',
        replacement: fileURLToPath(
          new URL('../packages/gridster/src/lib/index.ts', import.meta.url),
        ),
      },
      {
        find: '@',
        replacement: fileURLToPath(new URL('./src', import.meta.url)),
      },
    ],
  },
  server: {
    port: 5174,
    host: true,
  },
})
