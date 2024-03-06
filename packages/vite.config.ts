import { cwd } from 'node:process'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import dtsPlugin from 'vite-plugin-dts'
import copy from 'rollup-plugin-copy'
import del from 'rollup-plugin-delete'

function pathResolve(dir: string) {
  return resolve(cwd(), '.', dir)
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    dtsPlugin({
      outDir: ['es', 'lib', 'dist/@types'],
      tsconfigPath: resolve(__dirname, 'tsconfig.json'),
    }),
    copy({
      targets: [
        { src: 'es/*.css', dest: 'dist' },
      ],
      verbose: true,
      hook: 'generateBundle',

    }),
    del({
      targets: [
        // 设置删除规则，删除原来位置的 CSS 文件
        'es/*.css',
        'lib/*.css',
        'dist/style.css',
      ],
      hook: 'closeBundle', // 在 writeBundle 钩子时执行删除操作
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
    rollupOptions: {
      external: ['vue'],
      input: './index.ts',
      output: [

        {
          format: 'es',
          entryFileNames: '[name].mjs',
          // 让打包目录和我们目录对应
          preserveModules: true,
          exports: 'named',
          // 配置打包根目录
          dir: 'es',
        },
        {
          // 打包格式
          format: 'cjs',
          // 打包后文件名
          entryFileNames: '[name].js',
          // 让打包目录和我们目录对应
          preserveModules: true,
          exports: 'named',
          // 配置打包根目录
          dir: 'lib',
        },
      ],

    },
    lib: {
      entry: './index.ts',
      name: 'gridster',
      fileName: 'gridster',
      formats: ['es', 'umd', 'cjs'],
    },
  },
})
