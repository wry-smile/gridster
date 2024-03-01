import { defineConfig } from 'vite'
import { resolve } from 'path'
import vue from '@vitejs/plugin-vue'
import dts from 'vite-plugin-dts'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue(), dts({ cleanVueFileName: true, rollupTypes: true,  })],
  build: {
    emptyOutDir: true,
    lib: {
      entry: resolve(__dirname, './src/components/index.ts'),
      name: 'lib',
      fileName: 'lib',
      formats: ['es']
    },
    rollupOptions: {
      external: ['vue'],
      output: {
        globals: {
          vue: 'Vue'
        }
      }
    }

  }
})
