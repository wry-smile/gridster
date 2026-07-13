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
      exclude: [
        'src/**/*.spec.ts',
        'src/**/*.test.ts',
      ],
      bundleTypes: {
        extractorConfig: {
          dtsRollup: {
            enabled: true,
            untrimmedFilePath: fileURLToPath(new URL('./dist/gridster-next.d.ts', import.meta.url)),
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
    minify: false,
    emptyOutDir: true,
    lib: {
      entry: fileURLToPath(new URL('./src/lib/index.ts', import.meta.url)),
      name: 'GridsterNext',
      formats: ['es', 'cjs'],
      fileName: format => `gridster-next.${format}.js`,
    },
    rollupOptions: {
      external: ['vue'],
      output: {
        globals: { vue: 'Vue' },
      },
    },
    sourcemap: true,
    target: 'es2022',
  },
})
