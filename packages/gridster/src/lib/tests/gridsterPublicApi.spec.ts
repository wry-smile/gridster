import type { ComputedRef } from 'vue'
import type { Gridster } from '../composables/store/createGridster'
import type { GridsterInstance } from '../composables/store/createGridsterPublicApi'
import type { GridsterItemConfig } from '../types/gridsterItemConfig'
import { describe, expect, it, vi } from 'vitest'
import { computed, createApp, defineComponent, h, nextTick, ref } from 'vue'
import GridsterComponent from '../components/Gridster.vue'
import GridsterItemComponent from '../components/GridsterItem.vue'
import { useGridsterEventEmitters } from '../composables/events/useGridsterEvents'
import { createGridsterItem } from '../composables/items/createGridsterItem'
import { useGridsterItem } from '../composables/items/useGridsterItem'
import { useGridsterItem as useConsumerGridsterItem } from '../composables/items/useGridsterItemContext'
import { createGridster } from '../composables/store/createGridster'
import { createGridsterPublicApi } from '../composables/store/createGridsterPublicApi'
import { useGridster } from '../composables/store/useGridster'
import { provideGridsterStore } from '../composables/store/useGridsterStore'
import { GridType } from '../config/gridsterConfig'
import { GridsterConfigService } from '../config/gridsterConfig.constant'

function createItem(gridster: Gridster, item: GridsterItemConfig) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  return createGridsterItem({
    item,
    gridster,
    el,
  })
}

describe('gridster public API', () => {
  it('exposes calculateLayout for component-ref consumers', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const gridster = createGridster({
      ...GridsterConfigService,
      gridType: GridType.Fixed,
      disableWarnings: true,
    }, el)

    expect(() => gridster.calculateLayout()).not.toThrow()
  })

  it('exposes calculateLayout through the api facade', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const gridster = createGridster({
      ...GridsterConfigService,
      gridType: GridType.Fixed,
      disableWarnings: true,
    }, el)
    const calculateLayout = vi.spyOn(gridster, 'calculateLayout')

    gridster.runtime.api.calculateLayout()

    expect(calculateLayout).toHaveBeenCalledOnce()
  })

  it('exposes feature modules through the store modules container', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const gridster = createGridster({
      ...GridsterConfigService,
      disableWarnings: true,
    }, el)

    expect(gridster.modules).toMatchObject({
      emptyCell: expect.any(Object),
      compact: expect.any(Object),
      collision: expect.any(Object),
      gridRenderer: expect.any(Object),
      coordinates: expect.any(Object),
      dimensions: expect.any(Object),
      items: expect.any(Object),
      scheduler: expect.any(Object),
      layout: expect.any(Object),
      lifecycle: expect.any(Object),
    })
    expect(gridster.runtime.calculateLayout$).toBe(gridster.modules.scheduler.calculateLayout$)
  })

  it('exposes runtime state through the store runtime container', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const gridster = createGridster({
      ...GridsterConfigService,
      disableWarnings: true,
    }, el)
    const onGridChange = vi.fn()
    const windowResize = vi.fn()

    gridster.runtime.grid = []
    gridster.runtime.onGridChange = onGridChange
    gridster.runtime.windowResize = windowResize

    expect(gridster.runtime).toMatchObject({
      api: expect.any(Object),
      grid: [],
      windowResize,
      calculateLayout$: expect.any(Object),
      onGridChange,
    })
  })

  it('exposes options through the store config container', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const gridster = createGridster({
      ...GridsterConfigService,
      margin: 12,
      disableWarnings: true,
    }, el)

    expect(gridster.config.options()).toMatchObject({ margin: 12 })
    expect(gridster.config.$options()).toMatchObject({ margin: 12 })
  })

  it('exposes hook actions backed by the store events container', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const gridster = createGridster({
      ...GridsterConfigService,
      disableWarnings: true,
    }, el)

    expect(gridster.onItemChange).toBe(gridster.events.hooks.itemChange.on)
  })

  it('exercises every public event subscription on the facade', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const gridster = createGridster({
      ...GridsterConfigService,
      disableWarnings: true,
    }, el)
    const api = createGridsterPublicApi(gridster)
    const handlers = [
      api.onInit,
      api.onDestroy,
      api.onGridSizeChanged,
      api.onItemInit,
      api.onItemChange,
      api.onItemResize,
      api.onItemRemoved,
      api.onDragStart,
      api.onDragStop,
      api.onResizeStart,
      api.onResizeStop,
      api.onDropOverItems,
      api.onEmptyCellClick,
      api.onEmptyCellDrop,
    ]

    const offCallbacks = handlers.map(register => register(vi.fn() as never))

    expect(offCallbacks).toHaveLength(14)
    offCallbacks.forEach(off => off())
  })

  it('exposes position lookup and item component helpers through the api facade', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const gridster = createGridster({
      ...GridsterConfigService,
      gridType: GridType.Fit,
      minCols: 4,
      minRows: 3,
      disableWarnings: true,
    }, el)
    gridster.curColWidth = 100
    gridster.curRowHeight = 100
    gridster.columns = 4
    gridster.rows = 3
    const source: GridsterItemConfig & { id: number } = { x: 0, y: 0, cols: 2, rows: 1, id: 1 }
    const target: GridsterItemConfig & { id: number } = { x: 2, y: 0, cols: 1, rows: 1, id: 2 }
    const sourceComponent = createItem(gridster, source)
    const targetComponent = createItem(gridster, target)
    gridster.runtime.grid = [sourceComponent, targetComponent]

    const first = gridster.runtime.api.getFirstPossiblePosition({ x: 0, y: 0, cols: 1, rows: 1 })
    const next = { x: 0, y: 0, cols: 1, rows: 1 }

    expect(first).toMatchObject({ x: 3, y: 0, cols: 1, rows: 1 })
    expect(gridster.runtime.api.getNextPossiblePosition(next, { x: 1, y: 0 })).toBe(true)
    expect(next).toMatchObject({ x: 3, y: 0 })
    expect(gridster.runtime.api.getLastPossiblePosition({ x: 0, y: 0, cols: 1, rows: 1 })).toMatchObject({ x: 3, y: 0 })
    expect(gridster.runtime.api.getItemComponent(source)).toBe(sourceComponent)
    expect(gridster.runtime.api.getItemComponent({ x: 0, y: 0, cols: 1, rows: 1 })).toBeUndefined()
    expect(gridster.runtime.api.getItemComponent(target)).toBe(targetComponent)
    const publicApi = createGridsterPublicApi(gridster)
    const calculateLayout = vi.spyOn(gridster, 'calculateLayout')
    const resize = vi.spyOn(gridster, 'onResize').mockImplementation(() => {})
    const sourceItemController = publicApi.getItemController(source)

    expect(publicApi.getOptions()).toBe(gridster.config.options())
    expect(sourceItemController).not.toBeNull()
    expect(publicApi.getItemController(source)).toBe(sourceItemController)
    expect(publicApi.getItemController({ x: 0, y: 0, cols: 1, rows: 1 })).toBeNull()
    expect(publicApi.getItemControllers()).toHaveLength(2)
    expect(publicApi.getItemComponents()).toEqual([sourceComponent, targetComponent])
    expect(publicApi.getOptionsStrict()).toMatchObject({ minCols: 4, minRows: 3 })
    publicApi.setOptions({ ...gridster.config.options(), margin: 13 })
    expect(publicApi.getOptions()).toMatchObject({ margin: 13 })
    publicApi.updateOptions(currentOptions => ({ margin: (currentOptions.margin ?? 0) + 1 }))
    expect(publicApi.getOptions()).toMatchObject({ margin: 14 })
    publicApi.calculateLayout()
    publicApi.resize()
    expect(calculateLayout).toHaveBeenCalled()
    expect(resize).toHaveBeenCalled()

    publicApi.setItems([source, target])
    expect(publicApi.getItems()).toEqual([source, target])
    expect(publicApi.getItem((item, index) => item.id === 2 && index === 1)).toEqual(target)
    expect(publicApi.getItem(item => item.id === 'missing')).toBeNull()
    const added = publicApi.addItem({ id: 3, x: 0, y: 1, cols: 1, rows: 1 })
    expect(added).toMatchObject({ id: 3 })
    expect(publicApi.updateItem(item => item.id === 3, item => ({ ...item, rows: 2 }))).toMatchObject({ id: 3, rows: 2 })
    expect(publicApi.updateItem(item => item.id === 4, { rows: 3 })).toBeNull()
    expect(publicApi.removeItem(item => item.id === 3)).toEqual([expect.objectContaining({ id: 3 })])
    expect(sourceItemController!.getItem()).toBe(source)
    expect(sourceItemController!.bringToFront(2)).toBe(source)
    expect(source.layerIndex).toBe(2)
    expect(sourceItemController!.sendToBack(1)).toBe(source)
    expect(source.layerIndex).toBe(1)
    expect(sourceItemController!.getLayerIndex()).toBe(1)
    expect(sourceItemController!.update({ cols: 3 })).toMatchObject({ id: 1, cols: 3 })
    expect(sourceItemController!.remove()).toEqual([expect.objectContaining({ id: 1, cols: 3 })])
    expect(createGridsterPublicApi(gridster)).toBe(publicApi)
  })

  it('exposes item lifecycle events through consumer hooks', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const gridster = createGridster({
      ...GridsterConfigService,
      gridType: GridType.Fit,
      minCols: 4,
      minRows: 3,
      margin: 0,
      disableWarnings: true,
    }, el)
    gridster.curColWidth = 100
    gridster.curRowHeight = 100
    const item = { x: 0, y: 0, cols: 1, rows: 1 }
    const itemComponent = createItem(gridster, item)
    const itemInit = vi.fn()
    const itemResize = vi.fn()
    const itemChange = vi.fn()

    gridster.onItemInit(itemInit)
    gridster.onItemResize(itemResize)
    gridster.onItemChange(itemChange)
    itemComponent.updateItemSize()
    itemComponent.itemChanged()

    expect(itemInit).toHaveBeenCalledWith({ item, itemComponent })
    expect(itemResize).toHaveBeenCalledWith({ item, itemComponent })
    expect(itemChange).toHaveBeenCalledWith({ item, itemComponent })
  })

  it('exposes item-local events for Vue composable bridges', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const gridster = createGridster({
      ...GridsterConfigService,
      gridType: GridType.Fit,
      minCols: 4,
      minRows: 3,
      margin: 0,
      disableWarnings: true,
    }, el)
    gridster.curColWidth = 100
    gridster.curRowHeight = 100
    const item = { x: 0, y: 0, cols: 1, rows: 1 }
    const itemComponent = createItem(gridster, item)
    const stateChange = vi.fn()
    const itemChange = vi.fn()

    itemComponent.events.stateChange.on(stateChange)
    itemComponent.events.itemChange.on(itemChange)
    itemComponent.setMoving(true)
    itemComponent.itemChanged()

    expect(stateChange).toHaveBeenCalledOnce()
    expect(itemChange).toHaveBeenCalledWith({ item, itemComponent })
  })

  it('bridges gridster hooks to root component emits', () => {
    const el = document.createElement('div')
    const gridster = createGridster({
      ...GridsterConfigService,
      disableWarnings: true,
    }, el)
    const item = { x: 0, y: 0, cols: 1, rows: 1 }
    const itemComponent = createItem(gridster, item)
    const emit = vi.fn()
    const itemPayload = { item, itemComponent }
    const gridPayload = { gridster }
    const initPayload = { gridster, api: gridster.runtime.api }
    const validatePayload = { item, valid: true }
    const event = new MouseEvent('mousedown')
    const dragPayload = { ...itemPayload, event }
    const dropOverPayload = { source: item, target: item, gridster }
    const emptyCellPayload = { event, item }
    const emptyCellDropPayload = { event: new MouseEvent('drop') as unknown as DragEvent, item }

    useGridsterEventEmitters(emit, gridster.events)
    gridster.events.hooks.init.trigger(initPayload)
    gridster.events.hooks.destroy.trigger(gridPayload)
    gridster.events.hooks.gridSizeChanged.trigger(gridPayload)
    gridster.events.hooks.itemInit.trigger(itemPayload)
    gridster.events.hooks.itemChange.trigger(itemPayload)
    gridster.events.hooks.itemResize.trigger(itemPayload)
    gridster.events.hooks.itemRemoved.trigger(itemPayload)
    gridster.events.hooks.itemValidate.trigger(validatePayload)
    gridster.events.hooks.dragStart.trigger(dragPayload)
    gridster.events.hooks.dragStop.trigger(dragPayload)
    gridster.events.hooks.resizeStart.trigger(dragPayload)
    gridster.events.hooks.resizeStop.trigger(dragPayload)
    gridster.events.hooks.dropOverItems.trigger(dropOverPayload)
    gridster.events.hooks.emptyCellClick.trigger(emptyCellPayload)
    gridster.events.hooks.emptyCellContextMenu.trigger(emptyCellPayload)
    gridster.events.hooks.emptyCellDrop.trigger(emptyCellDropPayload)
    gridster.events.hooks.emptyCellDrag.trigger(emptyCellPayload)

    expect(emit).toHaveBeenCalledWith('init', initPayload)
    expect(emit).toHaveBeenCalledWith('destroy', gridPayload)
    expect(emit).toHaveBeenCalledWith('grid-size-changed', gridPayload)
    expect(emit).toHaveBeenCalledWith('item-init', itemPayload)
    expect(emit).toHaveBeenCalledWith('item-change', itemPayload)
    expect(emit).toHaveBeenCalledWith('item-resize', itemPayload)
    expect(emit).toHaveBeenCalledWith('item-removed', itemPayload)
    expect(emit).toHaveBeenCalledWith('item-validate', validatePayload)
    expect(emit).toHaveBeenCalledWith('drag-start', dragPayload)
    expect(emit).toHaveBeenCalledWith('drag-stop', dragPayload)
    expect(emit).toHaveBeenCalledWith('resize-start', dragPayload)
    expect(emit).toHaveBeenCalledWith('resize-stop', dragPayload)
    expect(emit).toHaveBeenCalledWith('drop-over-items', dropOverPayload)
    expect(emit).toHaveBeenCalledWith('empty-cell-click', emptyCellPayload)
    expect(emit).toHaveBeenCalledWith('empty-cell-context-menu', emptyCellPayload)
    expect(emit).toHaveBeenCalledWith('empty-cell-drop', emptyCellDropPayload)
    expect(emit).toHaveBeenCalledWith('empty-cell-drag', emptyCellPayload)
  })

  it('supports empty-cell hooks without option callbacks', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    el.getBoundingClientRect = () => ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 400,
      bottom: 400,
      width: 400,
      height: 400,
      toJSON: () => ({}),
    })
    const gridster = createGridster({
      ...GridsterConfigService,
      enableEmptyCellClick: true,
      maxCols: 4,
      maxRows: 4,
      disableWarnings: true,
    }, el)
    gridster.curColWidth = 100
    gridster.curRowHeight = 100
    gridster.columns = 4
    gridster.rows = 4
    const emptyCellClick = vi.fn()

    gridster.onEmptyCellClick(emptyCellClick)
    gridster.modules.emptyCell.updateOptions()
    gridster.modules.emptyCell.emptyCellClickCb(new MouseEvent('click', { clientX: 120, clientY: 120 }))

    expect(emptyCellClick).toHaveBeenCalledWith({
      event: expect.any(MouseEvent),
      item: expect.objectContaining({ x: 1, y: 1, cols: 1, rows: 1 }),
    })
  })

  it('resolves the current gridster instance with the consumer useGridster hook', async () => {
    const el = document.createElement('div')
    const gridster = createGridster({
      ...GridsterConfigService,
      disableWarnings: true,
    }, el)
    let consumed: GridsterInstance | null = null
    const Child = defineComponent({
      setup() {
        consumed = useGridster()
        return () => null
      },
    })
    const Parent = defineComponent({
      setup() {
        provideGridsterStore(gridster)
        return () => h(Child)
      },
    })
    const host = document.createElement('div')
    const app = createApp(Parent)

    app.mount(host)
    await nextTick()

    expect(consumed).toBe(createGridsterPublicApi(gridster))
    app.unmount()
  })

  it('lets parent components consume hooks before the Gridster component is mounted', async () => {
    const init = vi.fn()
    let consumed: GridsterInstance | null = null
    let exposed: Gridster | null = null
    const Parent = defineComponent({
      setup() {
        consumed = useGridster()
        consumed.onInit(init)
        return () => h(GridsterComponent, {
          options: {
            ...GridsterConfigService,
            disableWarnings: true,
          },
          ref: (component: InstanceType<typeof GridsterComponent> | null) => {
            exposed = component?.$gridster ?? null
          },
        })
      },
    })
    const host = document.createElement('div')
    const app = createApp(Parent)

    app.mount(host)
    await nextTick()

    expect(consumed).toBe(createGridsterPublicApi(exposed!))
    expect(init).toHaveBeenCalledWith({ gridster: exposed, api: exposed!.runtime.api })
    app.unmount()
  })

  it('accepts static options and updates them through the consumer useGridster facade', async () => {
    const options = {
      ...GridsterConfigService,
      margin: 22,
      disableWarnings: true,
    }
    let consumed: GridsterInstance | null = null
    let exposed: Gridster | null = null
    const Parent = defineComponent({
      setup() {
        consumed = useGridster(options)
        return () => h(GridsterComponent, {
          ref: (component: InstanceType<typeof GridsterComponent> | null) => {
            exposed = component?.$gridster ?? null
          },
        })
      },
    })
    const host = document.createElement('div')
    const app = createApp(Parent)

    app.mount(host)
    await nextTick()

    expect(consumed).toBe(createGridsterPublicApi(exposed!))
    expect(consumed!.getOptions()).toMatchObject({ margin: 22 })

    consumed!.updateOptions({ margin: 31 })
    await nextTick()

    expect(consumed!.getOptions()).toMatchObject({ margin: 31 })
    app.unmount()
  })

  it('exposes reactive options for consumer computed values', async () => {
    const options = {
      ...GridsterConfigService,
      margin: 22,
      draggable: {
        ...GridsterConfigService.draggable,
        enabled: true,
      },
      disableWarnings: true,
    }
    let consumed: GridsterInstance | null = null
    let dragEnabled: ComputedRef<boolean> | null = null
    const Parent = defineComponent({
      setup() {
        consumed = useGridster(options)
        dragEnabled = computed(() => consumed!.options.value.draggable?.enabled ?? false)
        return () => h(GridsterComponent)
      },
    })
    const host = document.createElement('div')
    const app = createApp(Parent)

    app.mount(host)
    await nextTick()

    expect(dragEnabled!.value).toBe(true)

    consumed!.updateOptions({
      draggable: {
        ...consumed!.options.value.draggable,
        enabled: false,
      },
    })
    await nextTick()

    expect(consumed!.options.value.draggable?.enabled).toBe(false)
    expect(dragEnabled!.value).toBe(false)
    app.unmount()
  })

  it('exposes item model actions when Gridster is controlled with v-model:items', async () => {
    const items = ref<GridsterItemConfig[]>([
      { id: 'a', x: 0, y: 0, cols: 1, rows: 1 },
    ])
    let consumed: GridsterInstance | null = null
    const Parent = defineComponent({
      setup() {
        consumed = useGridster({
          ...GridsterConfigService,
          disableWarnings: true,
        })
        return () => h(GridsterComponent, {
          'items': items.value,
          'onUpdate:items': (nextItems: GridsterItemConfig[]) => {
            items.value = nextItems
          },
        })
      },
    })
    const host = document.createElement('div')
    const app = createApp(Parent)

    app.mount(host)
    await nextTick()

    const added = consumed!.addItem({ id: 'b', x: 1, y: 0, cols: 2, rows: 1 })
    expect(added).toMatchObject({ id: 'b' })
    expect(items.value).toHaveLength(2)

    const updated = consumed!.updateItem(added, { x: 2, rows: 2 })
    expect(updated).toMatchObject({ id: 'b', x: 2, rows: 2 })
    expect(items.value[1]).toMatchObject({ id: 'b', x: 2, rows: 2 })

    const removed = consumed!.removeItem(item => item.id === 'a')
    expect(removed).toEqual([expect.objectContaining({ id: 'a' })])
    expect(items.value).toEqual([expect.objectContaining({ id: 'b', x: 2, rows: 2 })])

    consumed!.setItems([{ id: 'c', x: 0, y: 1, cols: 1, rows: 1 }])
    expect(items.value).toEqual([expect.objectContaining({ id: 'c' })])
    app.unmount()
  })

  it('syncs items props into the store without writing store changes back when update:items is absent', async () => {
    const items = ref<GridsterItemConfig[]>([
      { id: 'a', x: 0, y: 0, cols: 1, rows: 1 },
    ])
    let consumed: GridsterInstance | null = null
    const Parent = defineComponent({
      setup() {
        consumed = useGridster({
          ...GridsterConfigService,
          disableWarnings: true,
        })
        return () => h(GridsterComponent, {
          items: items.value,
        })
      },
    })
    const host = document.createElement('div')
    const app = createApp(Parent)

    app.mount(host)
    await nextTick()

    expect(consumed!.items.value).toEqual([expect.objectContaining({ id: 'a' })])

    consumed!.addItem({ id: 'b', x: 1, y: 0, cols: 1, rows: 1 })
    expect(consumed!.items.value).toEqual([
      expect.objectContaining({ id: 'a' }),
      expect.objectContaining({ id: 'b' }),
    ])
    expect(items.value).toEqual([expect.objectContaining({ id: 'a' })])

    items.value = [{ id: 'c', x: 2, y: 0, cols: 1, rows: 1 }]
    await nextTick()

    expect(consumed!.items.value).toEqual([expect.objectContaining({ id: 'c' })])
    app.unmount()
  })

  it('allows a component rendered inside GridsterItem to operate the current Gridster', async () => {
    const items = ref<GridsterItemConfig[]>([
      { id: 'a', x: 0, y: 0, cols: 1, rows: 1 },
    ])
    let childApi: GridsterInstance | null = null
    let childItemController: ReturnType<typeof useConsumerGridsterItem> | null = null
    const ChildContent = defineComponent({
      setup() {
        childApi = useGridster()
        childItemController = useConsumerGridsterItem()
        return () => h('button', 'child api')
      },
    })
    const Parent = defineComponent({
      setup() {
        return () => h(GridsterComponent, {
          'items': items.value,
          'onUpdate:items': (nextItems: GridsterItemConfig[]) => {
            items.value = nextItems
          },
        }, {
          default: () => items.value.map((item, index) => h(GridsterItemComponent, {
            item,
            'onUpdate:item': (nextItem: GridsterItemConfig) => {
              items.value[index] = nextItem
            },
          }, {
            default: () => h(ChildContent),
          })),
        })
      },
    })
    const host = document.createElement('div')
    const app = createApp(Parent)

    app.mount(host)
    await nextTick()

    expect(childApi).not.toBeNull()
    expect(childItemController).not.toBeNull()

    childApi!.addItem({ id: 'b', x: 1, y: 0, cols: 1, rows: 1 })
    expect(items.value).toHaveLength(2)

    childItemController!.update({ rows: 2 })
    expect(items.value[0]).toMatchObject({ id: 'a', rows: 2 })

    childItemController!.bringToFront(1)
    expect(items.value[0]).toMatchObject({ id: 'a', layerIndex: 1 })

    childItemController!.remove()
    expect(items.value).toEqual([expect.objectContaining({ id: 'b' })])
    app.unmount()
  })

  it('stores collection mutations internally when Gridster is not controlled with v-model:items', async () => {
    let consumed: GridsterInstance | null = null
    const Parent = defineComponent({
      setup() {
        consumed = useGridster({
          ...GridsterConfigService,
          disableWarnings: true,
        })
        return () => h(GridsterComponent)
      },
    })
    const host = document.createElement('div')
    const app = createApp(Parent)

    app.mount(host)
    await nextTick()

    consumed!.addItem({ id: 'a', x: 0, y: 0, cols: 1, rows: 1 })
    expect(consumed!.getItems()).toEqual([expect.objectContaining({ id: 'a' })])
    expect(consumed!.items.value).toEqual([expect.objectContaining({ id: 'a' })])

    consumed!.updateItem(item => item.id === 'a', { x: 2 })
    expect(consumed!.getItems()).toEqual([expect.objectContaining({ id: 'a', x: 2 })])
    expect(consumed!.items.value).toEqual([expect.objectContaining({ id: 'a', x: 2 })])

    consumed!.setItems([{ id: 'b', x: 1, y: 0, cols: 1, rows: 1 }])
    expect(consumed!.removeItem(item => item.id === 'b')).toEqual([expect.objectContaining({ id: 'b' })])
    expect(consumed!.getItems()).toEqual([])
    expect(consumed!.items.value).toEqual([])
    app.unmount()
  })

  it('renders GridsterItem from the public api items ref without v-model:items', async () => {
    let consumed: GridsterInstance | null = null
    const Parent = defineComponent({
      setup() {
        consumed = useGridster({
          ...GridsterConfigService,
          disableWarnings: true,
        })
        consumed.setItems([
          { id: 'a', x: 0, y: 0, cols: 1, rows: 1 },
        ])
        return () => h(GridsterComponent, null, {
          default: () => consumed!.items.value.map(item => h(GridsterItemComponent, {
            key: item.id,
            item,
          }, {
            default: () => h('span', item.id),
          })),
        })
      },
    })
    const host = document.createElement('div')
    const app = createApp(Parent)

    app.mount(host)
    await nextTick()

    expect(host.querySelectorAll('.gridster-item')).toHaveLength(1)

    consumed!.addItem({ id: 'b', x: 1, y: 0, cols: 1, rows: 1 })
    await nextTick()
    expect(host.querySelectorAll('.gridster-item')).toHaveLength(2)

    consumed!.removeItem(item => item.id === 'a')
    await nextTick()
    expect(host.querySelectorAll('.gridster-item')).toHaveLength(1)
    expect(host.textContent).toContain('b')
    app.unmount()
  })

  it('commits GridsterItem changes to the store without requiring update:item listeners', async () => {
    let consumed: GridsterInstance | null = null
    const original = { id: 'a', x: 0, y: 0, cols: 1, rows: 1 }
    const Parent = defineComponent({
      setup() {
        consumed = useGridster({
          ...GridsterConfigService,
          gridType: GridType.Fixed,
          disableWarnings: true,
        })
        consumed.setItems([original])
        return () => h(GridsterComponent, null, {
          default: () => consumed!.items.value.map(item => h(GridsterItemComponent, {
            key: item.id,
            item,
          })),
        })
      },
    })
    const host = document.createElement('div')
    const app = createApp(Parent)

    app.mount(host)
    await nextTick()

    const itemComponent = consumed!.getItemComponents()[0]
    expect(itemComponent).toBeDefined()

    itemComponent.$item().x = 2
    itemComponent.checkItemChanges(itemComponent.$item(), itemComponent.item())
    await nextTick()

    expect(consumed!.items.value[0]).toBe(original)
    expect(consumed!.items.value[0]).toMatchObject({ id: 'a', x: 2, y: 0, cols: 1, rows: 1 })
    expect(itemComponent.item()).toBe(consumed!.items.value[0])

    itemComponent.$item().y = 1
    itemComponent.checkItemChanges(itemComponent.$item(), itemComponent.item())
    await nextTick()

    expect(consumed!.items.value[0]).toMatchObject({ id: 'a', x: 2, y: 1, cols: 1, rows: 1 })
    expect(itemComponent.$item()).toMatchObject({ x: 2, y: 1, cols: 1, rows: 1 })
    expect(itemComponent.item()).toBe(consumed!.items.value[0])
    app.unmount()
  })

  it('keeps controlled item commits matched after parent replaces item objects', async () => {
    const items = ref<GridsterItemConfig[]>([
      { id: 'a', x: 0, y: 0, cols: 1, rows: 1 },
    ])
    let consumed: GridsterInstance | null = null
    const Parent = defineComponent({
      setup() {
        consumed = useGridster({
          ...GridsterConfigService,
          gridType: GridType.Fixed,
          disableWarnings: true,
        })
        return () => h(GridsterComponent, {
          'items': items.value,
          'onUpdate:items': (nextItems: GridsterItemConfig[]) => {
            items.value = nextItems.map(item => ({ ...item }))
          },
        }, {
          default: () => items.value.map(item => h(GridsterItemComponent, {
            key: item.id,
            item,
          })),
        })
      },
    })
    const host = document.createElement('div')
    const app = createApp(Parent)

    app.mount(host)
    await nextTick()

    const itemComponent = consumed!.getItemComponents()[0]
    expect(itemComponent).toBeDefined()

    itemComponent.$item().x = 2
    itemComponent.checkItemChanges(itemComponent.$item(), itemComponent.item())
    await nextTick()

    expect(items.value[0]).toMatchObject({ id: 'a', x: 2, y: 0 })
    expect(itemComponent.item()).toBe(items.value[0])
    expect(consumed!.getItems()[0]).not.toBe(items.value[0])

    itemComponent.$item().y = 1
    itemComponent.checkItemChanges(itemComponent.$item(), itemComponent.item())
    await nextTick()

    expect(items.value[0]).toMatchObject({ id: 'a', x: 2, y: 1 })
    expect(consumed!.getItems()[0]).toMatchObject({ id: 'a', x: 2, y: 1 })
    expect(itemComponent.$item()).toMatchObject({ x: 2, y: 1, cols: 1, rows: 1 })
    app.unmount()
  })

  it('emits controlled item updates from the item composable without watch feedback loops', async () => {
    const el = document.createElement('div')
    const gridster = createGridster({
      ...GridsterConfigService,
      gridType: GridType.Fixed,
      minCols: 4,
      minRows: 4,
      disableWarnings: true,
    }, el)
    gridster.curColWidth = 100
    gridster.curRowHeight = 100
    gridster.columns = 4
    gridster.rows = 4
    const item = ref<GridsterItemConfig>({ x: 0, y: 0, cols: 1, rows: 1, id: 'a' })
    const original = item.value
    const emitted: GridsterItemConfig[] = []
    let itemComponent: Gridster['runtime']['grid'][number] | null = null
    let itemActions: ReturnType<typeof useGridsterItem> | null = null

    const Child = defineComponent({
      setup() {
        const rootRef = ref<HTMLElement | null>(null)
        const itemState = useGridsterItem(item, rootRef, (nextItem) => {
          emitted.push(nextItem)
          item.value = nextItem
        })
        itemActions = itemState
        itemComponent = itemState.itemComponent.value
        return () => h('div', { ref: rootRef })
      },
      updated() {
        itemComponent = gridster.runtime.grid[0] ?? null
      },
    })
    const Parent = defineComponent({
      setup() {
        provideGridsterStore(gridster)
        return () => h(Child)
      },
    })
    const host = document.createElement('div')
    const app = createApp(Parent)

    app.mount(host)
    await nextTick()
    itemComponent = gridster.runtime.grid[0] ?? null
    expect(itemComponent).not.toBeNull()

    itemComponent!.$item().x = 2
    itemComponent!.checkItemChanges(itemComponent!.$item(), itemComponent!.item())
    await nextTick()

    expect(emitted).toEqual([expect.objectContaining({ x: 2, y: 0, cols: 1, rows: 1, id: 'a' })])
    expect(item.value).toBe(original)
    expect(item.value).toMatchObject({ x: 2, y: 0 })
    expect(itemComponent!.item()).toBe(item.value)

    item.value = { ...item.value, x: 3 }
    await nextTick()

    expect(emitted).toHaveLength(1)
    expect(itemComponent!.item()).toBe(item.value)

    itemComponent!.$item().cols = 2
    itemComponent!.$item().rows = 2
    itemComponent!.checkItemChanges(itemComponent!.$item(), itemComponent!.item())
    await nextTick()

    expect(emitted).toHaveLength(2)
    expect(emitted[1]).toMatchObject({ x: 3, y: 0, cols: 2, rows: 2 })
    expect(item.value).toMatchObject({ x: 3, y: 0, cols: 2, rows: 2 })
    expect(itemComponent!.item()).toBe(item.value)

    itemComponent!.bringToFront(1)
    await nextTick()

    expect(emitted).toHaveLength(3)
    expect(emitted[2]).toMatchObject({ x: 3, y: 0, cols: 2, rows: 2, layerIndex: 1 })
    expect(item.value).toMatchObject({ x: 3, y: 0, cols: 2, rows: 2, layerIndex: 1 })
    expect(itemComponent!.item()).toBe(item.value)

    const startResize = vi.spyOn(itemComponent!.resize, 'dragStartDelay').mockImplementation(() => {})
    const resizeEvent = new MouseEvent('mousedown')
    itemActions!.startResize(resizeEvent)
    expect(startResize).toHaveBeenCalledWith(resizeEvent)

    itemActions!.bringToFront(2)
    await nextTick()
    expect(item.value.layerIndex).toBe(2)

    itemActions!.sendToBack(1)
    await nextTick()
    expect(item.value.layerIndex).toBe(1)

    app.unmount()
  })

  it('does not resync layout when unrelated item metadata changes', async () => {
    const el = document.createElement('div')
    const gridster = createGridster({
      ...GridsterConfigService,
      disableWarnings: true,
    }, el)
    const item = ref<GridsterItemConfig>({ x: 0, y: 0, cols: 1, rows: 1, title: 'before' })
    const syncItem = vi.spyOn(gridster, 'syncItem')
    const Child = defineComponent({
      setup() {
        const rootRef = ref<HTMLElement | null>(null)
        useGridsterItem(item, rootRef)
        return () => h('div', { ref: rootRef })
      },
    })
    const Parent = defineComponent({
      setup() {
        provideGridsterStore(gridster)
        return () => h(Child)
      },
    })
    const app = createApp(Parent)
    app.mount(document.createElement('div'))
    await nextTick()

    item.value.title = 'after'
    await nextTick()

    expect(syncItem).not.toHaveBeenCalled()

    item.value.x = 1
    await nextTick()

    expect(syncItem).toHaveBeenCalledOnce()
    app.unmount()
  })

  it('writes collision rollbacks back to the Vue store when keyed items are reset', async () => {
    let consumed: GridsterInstance | null = null
    const initialItems: GridsterItemConfig[] = [
      { id: 'wide', x: 0, y: 0, cols: 2, rows: 1 },
      { id: 'overlap', x: 1, y: 0, cols: 1, rows: 1 },
    ]
    const Parent = defineComponent({
      setup() {
        consumed = useGridster({
          ...GridsterConfigService,
          gridType: GridType.Fixed,
          minCols: 4,
          maxCols: 4,
          minRows: 1,
          maxRows: 2,
          disableWarnings: true,
        })
        consumed.setItems(structuredClone(initialItems))
        return () => h(GridsterComponent, null, {
          default: () => consumed!.items.value.map(item => h(GridsterItemComponent, {
            key: item.id,
            item,
          })),
        })
      },
    })
    const app = createApp(Parent)
    app.mount(document.createElement('div'))
    await nextTick()

    const autoPositionedX = consumed!.items.value[1].x
    expect(autoPositionedX).not.toBe(1)
    consumed!.getItemComponents().forEach((component) => {
      component.init = true
    })

    consumed!.setItems(structuredClone(initialItems))
    await nextTick()
    await nextTick()

    expect(consumed!.items.value[1].x).toBe(autoPositionedX)
    const components = consumed!.getItemComponents()
    expect(components.every(component => !components.some(
      other => other !== component && component.gridster.checkCollisionTwoItems(component.$item(), other.$item()),
    ))).toBe(true)
    app.unmount()
  })
})
