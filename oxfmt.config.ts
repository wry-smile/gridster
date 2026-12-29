import { defineConfig } from 'oxfmt'
import { ignorePatterns } from './oxc-ignore.ts'

export default defineConfig({
  ignorePatterns,
  printWidth: 100,
  tabWidth: 2,
  useTabs: false,
  semi: false,
  singleQuote: true,
  jsxSingleQuote: false,
  trailingComma: 'all',
  bracketSpacing: true,
  arrowParens: 'always',
})
