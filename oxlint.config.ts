import { defineConfig } from 'oxlint'
import { ignorePatterns } from './oxc-ignore.ts'

export default defineConfig({
  ignorePatterns,
  plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'import', 'vue'],
  env: {
    browser: true,
    es2022: true,
  },

  rules: {
    'unicorn/filename-case': [
      'error',
      {
        case: 'kebabCase',
      },
    ],
  },
})
