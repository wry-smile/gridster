import type { App as VueApp } from 'vue'
/**
 * Smoke test — mount <Gridster><GridsterItem/></Gridster> under jsdom and
 * assert no synchronously raised error. Regression for the runtime crash
 * reported as `GridsterItem must be used inside <Gridster>`, which was caused
 * by `provide()` running inside `onMounted` instead of synchronously during
 * the parent setup.
 *
 * The component is mounted via the `<gridster>` kebab-case tag in a string
 * template (registered via `components:`). We rely on the parent <Gridster>
 * establishing `provide(GridsterKey, …)` synchronously during its own setup
 * so the child <GridsterItem> can `inject()` during its own setup. If that
 * promise is broken, this test fails synchronously.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from 'vue'
import Gridster from '../Gridster.vue'
import GridsterItem from '../GridsterItem.vue'

function buildHost() {
  const host = document.createElement('div')
  document.body.appendChild(host)
  host.style.width = '1000px'
  host.style.height = '600px'
  ;(host as HTMLElement).getBoundingClientRect = () => ({
    top: 0,
    left: 0,
    right: 1000,
    bottom: 600,
    width: 1000,
    height: 600,
    x: 0,
    y: 0,
    toJSON() {},
  })
  Object.defineProperty(host, 'clientWidth', { configurable: true, value: 1000 })
  Object.defineProperty(host, 'clientHeight', { configurable: true, value: 600 })
  Object.defineProperty(host, 'offsetWidth', { configurable: true, value: 1000 })
  Object.defineProperty(host, 'offsetHeight', { configurable: true, value: 600 })
  return host
}

describe('gridster mount', () => {
  let host: HTMLElement
  let app: VueApp

  beforeEach(() => {
    host = buildHost()
    app = createApp({
      components: { Gridster, GridsterItem },
      template: `
        <gridster :options="{ gridType: 'fit' }">
          <gridster-item :item="{ x: 0, y: 0, cols: 1, rows: 1 }" />
        </gridster>
      `,
    })
  })

  afterEach(() => {
    app.unmount()
    host.remove()
  })

  it('mounts without raising "GridsterItem must be used inside <Gridster>"', () => {
    // The original bug raised this synchronously inside <GridsterItem> setup
    // because provide() was deferred to onMounted. After the fix the child
    // resolves the inject synchronously and mounts cleanly.
    expect(() => app.mount(host)).not.toThrow()
  })
})
