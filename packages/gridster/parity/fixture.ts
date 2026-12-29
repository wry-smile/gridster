import type { GridsterConfig, GridsterItemConfig } from '../src/lib'
import { afterEach } from 'vitest'
import { computed, h, nextTick, render, toValue, effectScope, shallowRef } from 'vue'
import { Gridster as Host, GridsterItem as Tile } from '../src/lib'
import { Gridster } from '../src/lib/core/gridster'
import { GridsterItem } from '../src/lib/core/gridster-item'
import { GridsterRenderer } from '../src/lib/core/gridster-renderer'
import { signal } from '../src/lib/core/runtime'

import {
  createScopedListener,
  bindGridMeasurements,
  gridClasses,
  gridPadding,
  useItemBindings,
} from '../src/lib/vue/render-state'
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
  dispose.clear()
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
      else
        instance = new GridsterItem(
          document.createElement('div'),
          grid,
          value,
          createScopedListener(),
        )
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
function mountEngine(root: HTMLElement, destroy: () => void) {
  let mounted = false
  let revision = 0
  function draw(engine?: Gridster) {
    render(
      h(
        'div',
        {
          class: ['gridster', gridClasses(engine)],
          style: gridPadding(engine),
        },
        [
          h(GridsterLines, { engine, revision: ++revision }),
          h('div', { class: 'gridster-preview' }),
          h('div', { class: 'gridster-empty-cell-hover' }),
        ],
      ),
      root,
    )
  }
  draw()
  const el = root.firstElementChild as HTMLElement
  const hover = el.querySelector<HTMLElement>('.gridster-empty-cell-hover')!
  const grid = new Gridster(
    el,
    hover,
    signal<GridsterConfig>({}),
    () => draw(grid),
    createScopedListener(),
  )
  dispose.add(bindGridMeasurements(grid))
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

// Angular unit spies observe per-property writes. Replay the Vue style diff for them.

export class RendererProbe extends GridsterRenderer {
  private previous = new WeakMap<Element, Record<string, string>>()
  constructor(private host: Gridster) {
    super(host)
  }
  updateItem(el: Element, item: GridsterItemConfig, spy: any) {
    const next = this.getItemStyle(item)
    for (const key in this.previous.get(el)) if (!(key in next)) spy.setStyle(el, key, '')
    for (const [key, value] of Object.entries(next)) {
      spy.setStyle(el, key, !this.host.mobile && key.startsWith('margin-') && !value ? null : value)
    }
    this.previous.set(el, next)
  }
  setCellPosition(spy: any, el: Element, x: number, y: number) {
    for (const [key, value] of Object.entries(this.positionStyle(x, y)))
      spy.setStyle(el, key, value)
  }
}

export function draggableFixture(item: any) {
  if (!item.renderer) return item
  const scope = effectScope()
  dispose.add(() => scope.stop())
  item.listen = item.renderer.listen
  item.gridster.listen = item.renderer.listen
  item.isMoving = signal(false)
  item.following = signal(false)
  item.motion = signal(null)
  item.layout = signal({})
  item.isResizing = signal(false)
  item.moveTo = GridsterItem.prototype.moveTo
  const toggle = item.el.classList.toggle.bind(item.el.classList)
  item.el.classList.toggle = (name: string, on: boolean) => {
    if (item.el.classList.contains(name) !== on)
      item.renderer[on ? 'addClass' : 'removeClass'](item.el, name)
    return toggle(name, on)
  }
  scope.run(() => useItemBindings(shallowRef(item)))
  return item
}
