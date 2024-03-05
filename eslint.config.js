import antfu from '@antfu/eslint-config'

export default antfu({
  vue: true,
  typescript: true,
  formatters: true,
  markdown: true,
  stylistic: {
    indent: 2,
    quotes: 'single',
  },
})
