import type { GridsterInstance, GridsterItemConfig } from '../index'
import { describe, expect, it } from 'vitest'
import { createApp, h, nextTick, ref } from 'vue'
import { Gridster, useGridster } from '../index'

describe('vue grid binding', () => {
  it('renders keyed item slots and syncs collection actions and reactive options', async () => {
    const items = ref<GridsterItemConfig[]>([{ code: 'a', x: 0, y: 0, cols: 1, rows: 1 }])
    const margin = ref(10)
    let grid!: GridsterInstance
    const host = document.createElement('div')
    const app = createApp({
      setup() {
        grid = useGridster(() => ({ margin: margin.value, disableWarnings: true }))
        return () =>
          h(
            Gridster,
            {
              itemKey: 'code',
              items: items.value,
              'onUpdate:items': (value: GridsterItemConfig[]) => {
                items.value = value
              },
            },
            {
              item: ({ item, index, moving }) => h('span', item.code + index + String(moving)),
            },
          )
      },
    })
    app.mount(host)
    await nextTick()
    const first = host.querySelector('.gridster-item')
    expect(first?.textContent).toBe('a0false')
    margin.value = 24
    grid.addItem({ code: 'b', x: 1, y: 0, cols: 1, rows: 1 })
    await nextTick()
    expect(grid.optionsStrict.value.margin).toBe(24)
    expect(items.value).toHaveLength(2)
    items.value.reverse()
    await nextTick()
    expect(host.querySelectorAll('.gridster-item')[1]).toBe(first)
    expect(first?.textContent).toBe('a1false')
    grid.removeItem((item) => item.code === 'a')
    await nextTick()
    expect(host.querySelectorAll('.gridster-item')).toHaveLength(1)
    app.unmount()
  })

  it('isolates sibling and nested grid hosts under a setup provider', () => {
    const grids = new Set<GridsterInstance>()
    const capture = ({ grid }: { grid: GridsterInstance }) => {
      grids.add(grid)
      return []
    }
    const app = createApp({
      setup() {
        useGridster()
        return () => [
          h(Gridster, null, {
            default: (scope) => {
              capture(scope)
              return h(Gridster, null, { default: capture })
            },
          }),
          h(Gridster, null, { default: capture }),
        ]
      },
    })
    app.mount(document.createElement('div'))
    expect(grids.size).toBe(3)
    app.unmount()
  })
})

it('syncs selected and items models across a grouped keyboard drag and a placement', async () => {
  const items = ref<GridsterItemConfig[]>([
    { id: 1, x: 0, y: 0, cols: 1, rows: 1, group: 'g' },
    { id: 2, x: 0, y: 1, cols: 1, rows: 1, group: 'g' },
  ])
  const selected = ref([items.value[0]])
  const options = {
    gridType: 'fixed' as const,
    mobileBreakpoint: 0,
    minCols: 4,
    minRows: 4,
    selectable: { enabled: true, multiple: true },
    draggable: { enabled: true, keyboard: true },
  }
  let grid!: GridsterInstance
  const host = document.createElement('div')
  const app = createApp({
    setup() {
      grid = useGridster(options)
      return () =>
        h(
          Gridster,
          {
            items: items.value,
            selected: selected.value,
            'onUpdate:items': (value: GridsterItemConfig[]) => {
              items.value = value
            },
            'onUpdate:selected': (value: GridsterItemConfig[]) => {
              selected.value = value
            },
          },
          { item: ({ selected }) => String(selected) },
        )
    },
  })
  app.mount(host)
  await nextTick()
  const el = host.querySelector('.gridster-item')!
  expect(el.textContent).toBe('true')
  expect(el.getAttribute('tabindex')).toBe('0')
  grid.api!.setSelectedItems([items.value[1]])
  expect(selected.value).toEqual([items.value[1]])
  selected.value = []
  await nextTick()
  expect(grid.api!.getSelectedItems()).toEqual([])
  const press = (key: string) =>
    el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  press(' ')
  press('ArrowRight')
  expect(items.value.map((item) => item.x)).toEqual([0, 0])
  press('Escape')
  expect(items.value.map((item) => item.x)).toEqual([0, 0])
  press(' ')
  press('ArrowRight')
  press('Enter')
  await nextTick()
  expect(items.value.map((item) => item.x)).toEqual([1, 1])
  expect(host.querySelector('.gridster-announcer')?.textContent).toContain('Dropped at column 2')
  const added = { id: 3, x: 3, y: 0, cols: 1, rows: 1 }
  expect(grid.api!.addItem(added).ok).toBe(true)
  await nextTick()
  expect(grid.api!.getItemComponent(added)?.item()).toBe(items.value[2])
  expect(grid.getItemComponents()).toHaveLength(3)
  app.unmount()
})

it('only captures an empty-cell press when a callback or Vue listener is present', async () => {
  const host = document.createElement('div')
  const listen = ref(false)
  let grid!: GridsterInstance
  const app = createApp({
    setup() {
      grid = useGridster({ enableEmptyCellDrag: true })
      return () => h(Gridster, { onEmptyCellDrag: listen.value ? () => {} : undefined })
    },
  })
  app.mount(host)
  const press = () =>
    host
      .querySelector('.gridster')!
      .dispatchEvent(new MouseEvent('mousedown', { cancelable: true }))
  try {
    expect(press()).toBe(true)
    listen.value = true
    await nextTick()
    expect(press()).toBe(false)
    listen.value = false
    await nextTick()
    expect(press()).toBe(true)
    const off = grid.onEmptyCellDrag(() => {})
    await nextTick()
    expect(press()).toBe(false)
    off()
    await nextTick()
    expect(press()).toBe(true)
  } finally {
    app.unmount()
  }
})
