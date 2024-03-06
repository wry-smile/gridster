import { cwd } from 'node:process'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import dtsPlugin from 'vite-plugin-dts'

function pathResolve(dir: string) {
  return resolve(cwd(), '.', dir)
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    dtsPlugin({
      outDir: ['dist/@types'],
      cleanVueFileName: true,
      tsconfigPath: resolve(__dirname, 'tsconfig.json'),
      include: [
        './index.ts',
        './src/enums/index.ts',
        './components/**/*.ts',
        './components/**/*.vue',
      ],
    }),
  ],
  resolve: {
    alias: [
      {
        find: /\@\//,
        replacement: `${pathResolve('src')}/`,
      },
      {
        find: /\#\//,
        replacement: `${pathResolve('components')}/`,
      },
    ],
  },
  build: {
    emptyOutDir: true,
    sourcemap: true,
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
      format: {
        comments: false,
      },
    },
    rollupOptions: {
      external: ['vue'],
      input: pathResolve('./index.ts'),
      output: {
        globals: {
          vue: 'Vue',
        },
      },
    },
    lib: {
      entry: pathResolve('./index.ts'),
      name: 'gridster',
      fileName: 'gridster',
      formats: ['es', 'umd', 'cjs'],
    },
  },
})
