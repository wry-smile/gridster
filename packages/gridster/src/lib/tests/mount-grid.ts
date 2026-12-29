import type { Gridster as Engine } from '../core/gridster'
import type { GridsterConfig, GridsterItemConfig } from '../index'
import { createApp, h } from 'vue'
import { Gridster } from '../index'

export function mountGrid(items: GridsterItemConfig[], options: GridsterConfig) {
  const host = document.createElement('div')
  document.body.append(host)
  let grid!: Engine
  const app = createApp({
    render: () =>
      h(
        Gridster,
        {
          items,
          options,
          onInit: (event) => {
            grid = event.gridster
          },
        },
        { item: () => [] },
      ),
  })
  app.mount(host)
  return {
    grid,
    destroy() {
      app.unmount()
      host.remove()
    },
  }
}
