import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

/**
 * Vite config for the e2e test host. The host lives at
 * packages/gridster/e2e/index.html and uses a minimal Vue 3 app
 * driven by a `?scenario=` query param. We keep this config separate
 * from the package's library-mode `vite.config.ts` so the test bundle
 * never mixes with the published npm artifact.
 *
 * NOTE: this config is loaded from packages/gridster/e2e/vite.config.ts
 * so `root: '..'` points back at e2e/ (the config's directory).
 */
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
    port: 5175,
    host: false,
    strictPort: true,
  },
  build: {
    outDir: `${e2eDir}.dist`,
    emptyOutDir: true,
  },
})