import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import dts from 'unplugin-dts/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    vue(),
    dts({
      entryRoot: 'src',
      insertTypesEntry: true,
      exclude: ['src/**/*.spec.ts', 'src/**/*.test.ts'],
      bundleTypes: {
        extractorConfig: {
          dtsRollup: {
            enabled: true,
            untrimmedFilePath: fileURLToPath(new URL('./dist/gridster.d.ts', import.meta.url)),
          },
        },
      },
      tsconfigPath: fileURLToPath(new URL('./tsconfig.lib.json', import.meta.url)),
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    lib: {
      entry: fileURLToPath(new URL('./src/lib/index.ts', import.meta.url)),
      name: 'Gridster',
      formats: ['es', 'cjs', 'iife', 'umd'],
      fileName: (format) => (format === 'cjs' ? 'gridster.cjs' : `gridster.${format}.js`),
    },
    rollupOptions: {
      external: ['vue'],
      output: {
        globals: { vue: 'Vue' },
        name: 'Gridster',
      },
    },
    sourcemap: true,
    target: 'es2022',
  },
})
