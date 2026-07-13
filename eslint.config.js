import antfu from '@antfu/eslint-config'

export default antfu({
  vue: {
    overrides: {
      'vue/custom-event-name-casing': ['error', 'kebab-case'],
    },
  },
  typescript: true,
  formatters: true,
  markdown: true,
  stylistic: {
    indent: 2,
    quotes: 'single',
  },
})
