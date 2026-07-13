import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const e2eDir = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [vue()],
  root: e2eDir,
  resolve: {
    alias: {
      '@': e2eDir,
    },
  },
  server: {
    port: 5178,
    host: false,
    strictPort: true,
  },
  build: {
    outDir: `${e2eDir}.dist`,
    emptyOutDir: true,
  },
})
