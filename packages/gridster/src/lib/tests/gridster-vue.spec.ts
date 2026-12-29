import type { GridsterInstance, GridsterItemConfig } from '../index'
import { describe, expect, it } from 'vitest'
import { createApp, h, nextTick, ref } from 'vue'
import { Gridster, GridsterItem, useGridster } from '../index'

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

it('merges Vue-owned layout with app bindings and releases late listeners on unmount', async () => {
  const host = document.createElement('div')
  const active = ref(false)
  const item = { x: 0, y: 0, cols: 1, rows: 1 }
  let grid!: GridsterInstance
  const app = createApp({
    setup() {
      grid = useGridster({ mobileBreakpoint: 0, selectable: { enabled: true } })
      return () =>
        h(
          Gridster,
          { class: 'dashboard' },
          {
            default: () =>
              h(GridsterItem, {
                item,
                class: active.value ? 'highlight' : 'regular',
                style: { color: active.value ? 'red' : 'blue' },
                tabindex: active.value ? -1 : undefined,
              }),
          },
        )
    },
  })
  app.mount(host)
  let presses = 0
  try {
    grid.calculateLayout()
    await nextTick()
    const tile = grid.getItemComponents()[0]
    const el = tile.el
    expect(el.tabIndex).toBe(0)
    tile.layout.update((style) => ({ ...style, width: '227px' }))
    expect(el.style.width).not.toBe('227px')
    active.value = true
    await nextTick()
    expect(el.style.width).toBe('227px')
    expect(el.style.color).toBe('red')
    expect(el.classList.contains('highlight')).toBe(true)
    expect(el.tabIndex).toBe(-1)
    tile.listen('document', 'gridster-probe', () => presses++)
    document.dispatchEvent(new Event('gridster-probe'))
    expect(presses).toBe(1)
  } finally {
    app.unmount()
  }
  document.dispatchEvent(new Event('gridster-probe'))
  expect(presses).toBe(1)
})

it('switches grid classes and outer margins without replacing the host or its app styles', async () => {
  const mode = ref<'verticalFixed' | 'horizontalFixed'>('verticalFixed')
  const host = document.createElement('div')
  const app = createApp({
    setup() {
      useGridster(() => ({
        gridType: mode.value,
        mobileBreakpoint: 0,
        margin: 12,
        outerMargin: mode.value === 'verticalFixed',
        outerMarginLeft: 0,
        outerMarginTop: 20,
      }))
      return () => h(Gridster, { class: 'dashboard', style: { color: 'red' } })
    },
  })
  app.mount(host)
  try {
    await nextTick()
    const root = host.querySelector<HTMLElement>('.gridster')!
    expect(root.classList.contains('scrollVertical')).toBe(true)
    expect(root.style.paddingLeft).toBe('0px')
    expect(root.style.paddingRight).toBe('12px')
    expect(root.style.paddingTop).toBe('20px')
    mode.value = 'horizontalFixed'
    await nextTick()
    expect(host.firstElementChild).toBe(root)
    expect(root.classList.contains('scrollVertical')).toBe(false)
    expect(root.classList.contains('scrollHorizontal')).toBe(true)
    expect(root.classList.contains('dashboard')).toBe(true)
    expect(root.style.color).toBe('red')
    expect(root.style.paddingTop).toBe('0px')
  } finally {
    app.unmount()
  }
})

it('refreshes grid lines without rendering unrelated item slots on each move', async () => {
  const host = document.createElement('div')
  const items = [
    { id: 1, x: 0, y: 0, cols: 1, rows: 1 },
    { id: 2, x: 1, y: 1, cols: 1, rows: 1 },
  ]
  let grid!: GridsterInstance
  let siblingRenders = 0
  const label = ref('before')
  const app = createApp({
    setup() {
      grid = useGridster({
        gridType: 'fixed',
        mobileBreakpoint: 0,
        minCols: 4,
        minRows: 4,
        displayGrid: 'always',
      })
      return () =>
        h(
          Gridster,
          { items, itemKey: 'id' },
          {
            item: ({ item }) => {
              if (item.id === 2) siblingRenders++
              return h('span', label.value)
            },
          },
        )
    },
  })
  app.mount(host)
  try {
    grid.calculateLayout()
    await nextTick()
    const [tile, sibling] = grid.getItemComponents()
    const count = siblingRenders
    expect(count).toBeGreaterThan(0)
    tile.isMoving.set(true)
    tile.moveTo(32, 48)
    tile.gridster.updateGrid()
    await nextTick()
    expect(tile.el.style.transform).toContain('32px, 48px')
    expect(siblingRenders).toBe(count)
    tile.setSize()
    tile.isMoving.set(false)
    label.value = 'after'
    await nextTick()
    expect(sibling.el.textContent).toBe('after')
    expect(tile.el.style.transform).not.toContain('32px, 48px')
  } finally {
    app.unmount()
  }
})

it('batches geometry changes without rerunning the card slot', async () => {
  let grid!: GridsterInstance
  let renders = 0
  const host = document.createElement('div')
  const items = [{ id: 1, x: 0, y: 0, cols: 1, rows: 1 }]
  const app = createApp({
    setup() {
      grid = useGridster({ gridType: 'fixed', mobileBreakpoint: 0, margin: 0, fixedColWidth: 120 })
      return () =>
        h(
          Gridster,
          { items },
          {
            item: () => {
              renders++
              return h('span', 'card')
            },
          },
        )
    },
  })
  app.mount(host)
  try {
    grid.calculateLayout()
    await nextTick()
    const [tile] = grid.getItemComponents()
    const count = renders
    const card = tile.el.firstElementChild
    for (const cols of [2, 3, 4]) {
      tile.$item().cols = cols
      tile.setSize()
    }
    expect(tile.el.style.width).toBe('120px')
    await nextTick()
    expect(tile.el.style.width).toBe('480px')
    expect(tile.el.firstElementChild).toBe(card)
    expect(renders).toBe(count)
    tile.motion.set({ width: 310, height: 60 })
    expect(tile.el.style.width).toBe('310px')
    expect(tile.el.style.height).toBe('60px')
    tile.setSize()
    expect(tile.el.style.width).toBe('480px')
  } finally {
    app.unmount()
  }
})
