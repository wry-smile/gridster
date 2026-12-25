import type { GridsterConfig, GridsterItemConfig } from '../src/lib'
import { afterEach } from 'vitest'
import { computed, h, nextTick, render, toValue } from 'vue'
import { Gridster as Host, GridsterItem as Tile } from '../src/lib'
import { Gridster } from '../src/lib/core/gridster'
import { GridsterItem } from '../src/lib/core/gridster-item'
import { signal } from '../src/lib/core/runtime'

import GridsterLines from '../src/lib/vue/gridster-lines.vue'

export { signal }
export function asRef(state: any) {
  return computed({ get: () => state(), set: (value) => state.set(value) })
}

let server = false
const dispose = new Set<() => void>()
export function serverMode(value: boolean) {
  server = value
}
afterEach(() => {
  for (const destroy of dispose) destroy()
  server = false
})

export function mountDetachedItem(grid: Gridster) {
  let instance: GridsterItem
  return {
    get instance() {
      return instance
    },
    setInput(_: string, value: GridsterItemConfig) {
      if (instance) instance.setItem(value)
      else instance = new GridsterItem(document.createElement('div'), grid, value)
    },
    detectChanges() {
      instance.mount()
    },
    destroy() {
      instance.destroy()
    },
  }
}

// Direct component tests need the element before init to mock its geometry.
function mountEngine(el: HTMLElement, destroy: () => void) {
  const preview = document.createElement('div')
  const hover = document.createElement('div')
  el.append(preview, hover)
  let mounted = false
  let revision = 0
  const grid = new Gridster(el, hover, preview, signal<GridsterConfig>({}), () => {
    render(h(GridsterLines, { engine: grid, revision: ++revision }), el)
  })
  function detectChanges() {
    if (!mounted) {
      grid.init()
      grid.ready()
      mounted = true
    }
    grid.applyOptions()
  }
  return {
    grid,
    nativeElement: el,
    componentInstance: grid,
    setOptions(options: GridsterConfig) {
      Object.assign(grid, { options: signal(options) })
    },
    detectChanges,
    async whenStable() {
      if (!mounted) detectChanges()
      await nextTick()
    },
    destroy,
  }
}

export function mountFixture(Type: any) {
  const root = document.createElement('div')
  document.body.append(root)
  let grid: Gridster
  const direct = Type === Gridster
  function destroy() {
    if (!dispose.delete(destroy)) return
    if (direct) grid.destroy()
    render(null, root)
    root.remove()
  }
  dispose.add(destroy)
  if (direct) {
    const fixture = mountEngine(root, destroy)
    grid = fixture.grid
    return fixture
  }

  const host = new Type()
  const template: string = Type.template
  const keys = new WeakMap<object, symbol>()
  function key(item: GridsterItemConfig, index: number) {
    if (template.includes('track $index')) return index
    if (/track item[.[]/.test(template)) return item.id ?? index
    if (!keys.has(item)) keys.set(item, Symbol('item'))
    return keys.get(item)
  }
  let revision = 0
  function detectChanges() {
    if (host.shown && !host.shown()) {
      render(null, root)
      return
    }
    const options = toValue(host.options) as GridsterConfig
    const list: GridsterItemConfig[] = host.item
      ? [host.item()]
      : toValue(host.items ?? host.dashboard)
    const external = options.items
    const bound = typeof external === 'function' ? { ...options, items: asRef(external) } : options
    render(
      h(
        Host,
        {
          options: bound,
          'data-revision': ++revision,
          onInit: (event) => {
            grid = event.gridster
            if (server) Object.assign(grid, { isBrowser: false })
          },
          'onItem-push': ({ place }) => host.pushes?.push(place),
        },
        {
          default: () => [
            template.includes('class="before"') && h('span', { class: 'before' }),
            ...list.map((item, index) =>
              h(
                Tile,
                {
                  item: item,
                  'data-revision': revision,
                  key: key(item, index),
                  'data-id': item.id,
                  tabindex: item.tabindex,
                },
                template.includes('<button') && !template.includes('gridsterEmptyCellHover')
                  ? { default: () => h('button', { class: 'inside' }, 'content') }
                  : undefined,
              ),
            ),
          ],
          hover: () =>
            template.includes('gridsterEmptyCellHover') ? h('button', { class: 'add' }, '+') : [],
        },
      ),
      root,
    )
  }
  return {
    get grid() {
      return grid
    },
    componentInstance: host,
    nativeElement: root,
    detectChanges,
    async whenStable() {
      if (!grid) detectChanges()
      await nextTick()
    },
    destroy,
  }
}
