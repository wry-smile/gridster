import { resolve } from 'node:path'
import { cwd } from 'node:process'
import vue from '@vitejs/plugin-vue'
import UnoCSS from 'unocss/vite'
import AutoImport from 'unplugin-auto-import/vite'
import { ArcoResolver } from 'unplugin-vue-components/resolvers'
import Components from 'unplugin-vue-components/vite'
import { defineConfig } from 'vite'

function pathResolve(dir: string) {
  return resolve(cwd(), '.', dir)
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    UnoCSS(),
    AutoImport({
      dts: './types/auto-imports.d.ts',
      resolvers: [ArcoResolver()],
    }),
    Components({
      dts: './types/components.d.ts',
      resolvers: [
        ArcoResolver({
          sideEffect: true,
        }),
      ],
    }),
  ],
  build: {
    emptyOutDir: true,
    rollupOptions: {
      external: ['vue'],
      input: pathResolve('./src/views/index.ts'),
      output: {
        globals: {
          vue: 'Vue',
        },
      },
    },
    lib: {
      entry: pathResolve('./src/views/index.ts'),
      name: 'docs',
      fileName: 'docs',
      formats: ['es', 'umd', 'cjs'],
    },
  },
})
