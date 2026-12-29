import { customRef, h, render } from 'vue'
import { Gridster } from '../src/lib'

// The upstream inspector remains the owner of options and item arrays.
const grids = new WeakMap<Element, any>()
const owners = new WeakMap<Element, any>()

Object.assign(window, {
  parity: {
    getComponent(el: Element) {
      const grid = grids.get(el.closest('.gridster')!)
      return grid?.el === el ? grid : grid?.grid.find((item: any) => item.el === el)
    },
    getOwningComponent(el: Element) {
      return owners.get(el)
    },
    applyChanges(host: any) {
      ;(window as any).ng.applyChanges(host)
    },
  },
  mountVueGrid(container: HTMLElement, host: any) {
    let grid: any
    let version = 0
    let source: any
    let options: any
    return {
      get api() {
        return grid.api
      },
      destroy() {
        render(null, container)
      },
      update(next: any, items: any[]) {
        if (next !== source) {
          source = next
          const list = next.items
          options =
            typeof list === 'function'
              ? {
                  ...next,
                  items: customRef(() => ({ get: () => list(), set: (value) => list.set(value) })),
                }
              : next
        }
        render(
          h(
            Gridster,
            {
              options: options,
              items: items,
              'data-version': ++version,
              onInit: (event) => {
                grid = event.gridster
                grids.set(grid.el, grid)
                owners.set(grid.el, host)
              },
            },
            {
              item: ({ item }: any) =>
                h('div', { class: 'wb-item' }, [
                  h('span', { class: 'wb-item-id drag-handler' }, String(item.id)),
                  item.label && h('span', { class: 'wb-item-label' }, item.label),
                  h('span', { class: 'wb-item-size' }, `${item.cols} × ${item.rows}`),
                  h(
                    'button',
                    {
                      type: 'button',
                      class: 'wb-item-remove',
                      'aria-label': `Remove item ${item.id}`,
                      onClick: () => host.remove(item),
                      onPointerdown: (event: PointerEvent) => event.stopPropagation(),
                    },
                    '×',
                  ),
                ]),
            },
          ),
          container,
        )
      },
    }
  },
})
