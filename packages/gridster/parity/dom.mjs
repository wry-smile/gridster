import { registerHooks } from 'node:module'
// Optional isolated DOM for checkouts whose installed jsdom predates the upstream lockfile.
const url = new URL('./generated/dom/node_modules/jsdom/lib/api.js', import.meta.url).href
registerHooks({
  resolve(id, context, next) {
    return id === 'jsdom' ? { url, shortCircuit: true } : next(id, context)
  },
})
