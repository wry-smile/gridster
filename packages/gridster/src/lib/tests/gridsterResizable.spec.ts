import type { GridsterItem } from '../composables/items/createGridsterItem'
import type { Gridster } from '../composables/store/createGridster'
import type { GridsterItemConfig } from '../types/gridsterItemConfig'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createGridsterPush } from '../composables/interaction/createGridsterPush'
import { createGridsterPushResize } from '../composables/interaction/createGridsterPushResize'
import { createGridsterItem } from '../composables/items/createGridsterItem'
import { createGridster as createGridsterStore } from '../composables/store/createGridster'
import { DirTypes } from '../config/gridsterConfig'

function targetName(target: unknown): string {
  return target === window ? 'window' : target === document ? 'document' : String(target)
}

function createInteractionHooksStub() {
  return {
    resizeStart: { trigger: vi.fn() },
    resizeStop: { trigger: vi.fn() },
  }
}

function watchListenerCleanups(cleanupByEvent: Record<string, ReturnType<typeof vi.fn>>): void {
  vi.spyOn(document, 'addEventListener').mockImplementation((eventName: string) => {
    cleanupByEvent[`document:${eventName}`] = vi.fn()
  })
  vi.spyOn(document, 'removeEventListener').mockImplementation((eventName: string) => {
    cleanupByEvent[`document:${eventName}`]?.()
  })
  vi.spyOn(window, 'addEventListener').mockImplementation((eventName: string) => {
    cleanupByEvent[`window:${eventName}`] = vi.fn()
  })
  vi.spyOn(window, 'removeEventListener').mockImplementation((eventName: string) => {
    cleanupByEvent[`window:${eventName}`]?.()
  })
  vi.spyOn(HTMLElement.prototype, 'addEventListener').mockImplementation(function (eventName: string) {
    cleanupByEvent[`${targetName(this)}:${eventName}`] = vi.fn()
  })
  vi.spyOn(HTMLElement.prototype, 'removeEventListener').mockImplementation(function (eventName: string) {
    cleanupByEvent[`${targetName(this)}:${eventName}`]?.()
  })
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function createGridster(options = {}) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  el.getBoundingClientRect = () => ({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 1000,
    bottom: 1000,
    width: 1000,
    height: 1000,
    toJSON: () => ({}),
  })
  const gridster = createGridsterStore(
    {
      margin: 0,
      resizable: { enabled: true },
      disableWarnings: true,
      maxCols: 10,
      maxRows: 10,
      ...options,
    },
    el,
  )
  gridster.curColWidth = 100
  gridster.curRowHeight = 100
  gridster.columns = 10
  gridster.rows = 10
  return gridster
}

function createItem(gridster: Gridster, item: GridsterItemConfig) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  return createGridsterItem({
    item,
    gridster,
    el,
  })
}

function prepareResize(item: GridsterItem) {
  item.left = 0
  item.top = 0
  item.width = 100
  item.height = 100
  item.resize.left = 0
  item.resize.top = 0
  item.resize.right = 100
  item.resize.bottom = 100
  item.resize.width = 100
  item.resize.height = 100
  item.resize.margin = 0
  item.resize.minWidth = 100
  item.resize.minHeight = 100
  item.resize.offsetLeft = 0
  item.resize.offsetTop = 0
  item.resize.diffRight = 0
  item.resize.diffBottom = 0
  item.resize.push = createGridsterPush(item)
  item.resize.pushResize = createGridsterPushResize(item)
}

function handleEvent(handle: string, clientX = 0, clientY = 0) {
  const el = document.createElement('div')
  el.className = handle
  const event = new MouseEvent('mousedown', { clientX, clientY })
  Object.defineProperty(event, 'target', { value: el })
  return event
}

describe('gridsterResizable service', () => {
  it('ignores non-primary buttons and concurrent drag starts', () => {
    const gridster = createGridster()
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })

    item.resize.dragStart(handleEvent('handle-e', 0, 0) as MouseEvent & { which: number })

    const rightClick = new MouseEvent('mousedown', { clientX: 0, clientY: 0 })
    Object.defineProperty(rightClick, 'which', { value: 2 })
    Object.defineProperty(rightClick, 'target', { value: document.createElement('div') })
    item.resize.dragStart(rightClick)

    expect(item.isResizing).toBe(true)

    const second = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    second.resize.dragStart(handleEvent('handle-e'))

    expect(second.isResizing).toBe(false)
  })

  it('toggles resize state and handles from grid options', () => {
    const gridster = createGridster()
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })

    item.resize.toggle()

    expect(item.resize.resizeEnabled).toBe(true)
    expect(item.resize.resizableHandles).toMatchObject({ s: true, e: true, se: true })
  })

  it('maps every handle to the expected resize scroll direction in LTR and RTL', () => {
    const cases = [
      ['handle-n', DirTypes.LTR, { north: true }],
      ['handle-w', DirTypes.LTR, { west: true }],
      ['handle-e', DirTypes.LTR, { east: true }],
      ['handle-s', DirTypes.LTR, { south: true }],
      ['handle-nw', DirTypes.LTR, { north: true, west: true }],
      ['handle-ne', DirTypes.LTR, { north: true, east: true }],
      ['handle-sw', DirTypes.LTR, { south: true, west: true }],
      ['handle-se', DirTypes.LTR, { south: true, east: true }],
      ['handle-w', DirTypes.RTL, { east: true }],
      ['handle-e', DirTypes.RTL, { west: true }],
      ['handle-nw', DirTypes.RTL, { north: true, east: true }],
      ['handle-ne', DirTypes.RTL, { north: true, west: true }],
      ['handle-sw', DirTypes.RTL, { south: true, east: true }],
      ['handle-se', DirTypes.RTL, { south: true, west: true }],
    ] as const

    for (const [handle, dirType, expected] of cases) {
      const gridster = createGridster({ dirType })
      const item = createItem(gridster, { x: 1, y: 1, cols: 2, rows: 2 })
      item.left = 100
      item.top = 100
      item.width = 200
      item.height = 200

      item.resize.dragStart(handleEvent(handle, 150, 150))

      expect(item.resize.resizeEventScrollType).toMatchObject({
        north: false,
        east: false,
        south: false,
        west: false,
        ...expected,
      })
    }
  })

  it('delays resize start and cancels when pointer moves before the delay expires', () => {
    vi.useFakeTimers()
    let cancelMove: ((event: MouseEvent) => void) | undefined
    const removeDocumentListener = vi.spyOn(document, 'removeEventListener')
    vi.spyOn(document, 'addEventListener').mockImplementation((eventName: string, callback: EventListenerOrEventListenerObject) => {
      if (eventName === 'touchmove') {
        cancelMove = callback as (event: MouseEvent) => void
      }
    })
    vi.spyOn(window, 'addEventListener').mockImplementation(() => {})
    const renderer = {
      addClass: vi.fn(),
      removeClass: vi.fn(),
      setStyle: vi.fn(),
    }
    const gridster = {
      options: vi.fn(() => ({})),
      $options: vi.fn(() => ({ resizable: { delayStart: 200 } })),
      el: document.createElement('div'),
      events: { hooks: createInteractionHooksStub() },
      renderer,
    }
    ;(gridster as any).config = { options: gridster.options, $options: gridster.$options }
    const item = { gridster, renderer, el: document.createElement('div') }
    const resizable = createGridsterItem({
      item: { x: 0, y: 0, cols: 1, rows: 1 },
      gridster: gridster as never,
      el: document.createElement('div'),
    }).resize
    ;(resizable as any).gridsterItem = item
    const dragStart = vi.spyOn(resizable, 'dragStart').mockImplementation(() => {})
    const start = new MouseEvent('mousedown', { clientX: 10, clientY: 10 })

    resizable.dragStartDelay(start)
    vi.advanceTimersByTime(199)

    expect(dragStart).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)

    expect(dragStart).toHaveBeenCalledOnce()
    expect(removeDocumentListener).toHaveBeenCalled()

    dragStart.mockClear()
    removeDocumentListener.mockClear()
    resizable.dragStartDelay(start)
    cancelMove?.(new MouseEvent('mousemove', { clientX: 30, clientY: 10 }))
    vi.advanceTimersByTime(200)

    expect(dragStart).not.toHaveBeenCalled()
    expect(removeDocumentListener).toHaveBeenCalled()
  })

  it('updates item cols when resizing east', () => {
    const gridster = createGridster()
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [item]
    prepareResize(item)

    ;(item.resize as any).handleEast(new MouseEvent('mousemove', { clientX: 250, clientY: 0 }))

    expect(item.$item().cols).toBe(3)
  })

  it('updates item rows when resizing south', () => {
    const gridster = createGridster()
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [item]
    prepareResize(item)

    ;(item.resize as any).handleSouth(new MouseEvent('mousemove', { clientX: 0, clientY: 250 }))

    expect(item.$item().rows).toBe(3)
  })

  it('updates north and west edges including item position and dimensions', () => {
    const gridster = createGridster()
    const item = createItem(gridster, { x: 2, y: 2, cols: 2, rows: 2 })
    gridster.runtime.grid = [item]
    prepareResize(item)
    item.resize.left = 200
    item.resize.top = 200
    item.resize.right = 400
    item.resize.bottom = 400
    item.resize.width = 200
    item.resize.height = 200
    item.resize.diffLeft = 0
    item.resize.diffTop = 0

    ;(item.resize as any).handleNorth(new MouseEvent('mousemove', { clientX: 0, clientY: 100 }))

    expect(item.$item()).toMatchObject({ y: 1, rows: 3 })

    ;(item.resize as any).handleWest(new MouseEvent('mousemove', { clientX: 100, clientY: 0 }))

    expect(item.$item()).toMatchObject({ x: 1, cols: 3 })
  })

  it('updates diagonal handles across north-east and south-west paths', () => {
    const gridster = createGridster()
    const northEast = createItem(gridster, { x: 1, y: 2, cols: 2, rows: 2 })
    gridster.runtime.grid = [northEast]
    prepareResize(northEast)
    northEast.resize.top = 200
    northEast.resize.bottom = 400
    northEast.resize.left = 100
    northEast.resize.right = 300
    northEast.resize.width = 200
    northEast.resize.height = 200
    northEast.resize.diffTop = 0
    northEast.resize.diffRight = 0

    const gridster2 = createGridster()
    const southWest = createItem(gridster2, { x: 2, y: 1, cols: 2, rows: 2 })
    gridster2.runtime.grid = [southWest]
    prepareResize(southWest)
    southWest.resize.top = 100
    southWest.resize.bottom = 300
    southWest.resize.left = 200
    southWest.resize.right = 400
    southWest.resize.width = 200
    southWest.resize.height = 200
    southWest.resize.diffBottom = 0
    southWest.resize.diffLeft = 0

    ;(northEast.resize as any).handleNorthEast(new MouseEvent('mousemove', { clientX: 400, clientY: 100 }))
    ;(southWest.resize as any).handleSouthWest(new MouseEvent('mousemove', { clientX: 100, clientY: 400 }))

    expect(northEast.$item()).toMatchObject({ x: 1, y: 1, cols: 3, rows: 3 })
    expect(southWest.$item()).toMatchObject({ x: 1, y: 1, cols: 3, rows: 3 })
  })

  it('clamps resize to grid boundaries when boundary control is enabled', () => {
    const gridster = createGridster({ enableBoundaryControl: true, margin: 10, outerMarginRight: 20, outerMarginBottom: 30 })
    const item = createItem(gridster, { x: 7, y: 7, cols: 2, rows: 2 })
    gridster.runtime.grid = [item]
    prepareResize(item)
    item.resize.margin = 10
    item.resize.outerMarginRight = 20
    item.resize.outerMarginBottom = 30
    item.resize.left = 700
    item.resize.top = 700
    item.resize.right = 900
    item.resize.bottom = 900
    item.resize.width = 200
    item.resize.height = 200
    item.resize.diffRight = 0
    item.resize.diffBottom = 0

    ;(item.resize as any).handleSouthEast(new MouseEvent('mousemove', { clientX: 1400, clientY: 1400 }))

    expect(item.resize.right).toBe(960)
    expect(item.resize.bottom).toBe(940)
    expect(item.resize.width).toBe(260)
    expect(item.resize.height).toBe(240)
  })

  it('preserves aspect ratio while respecting min and max item limits', () => {
    const gridster = createGridster({
      itemAspectRatio: 1,
      maxItemCols: 3,
      maxItemRows: 3,
      minItemCols: 1,
      minItemRows: 1,
    })
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [item]
    prepareResize(item)
    item.resize.width = 100
    item.resize.height = 100
    item.resize.right = 100
    item.resize.bottom = 100
    item.resize.diffRight = 0
    item.resize.resizeEventScrollType.east = true
    item.resize.hasRatio = true

    ;(item.resize as any).handleEast(new MouseEvent('mousemove', { clientX: 500, clientY: 0 }))

    expect(item.resize.width).toBe(300)
    expect(item.resize.height).toBe(300)
    expect(item.$item()).toMatchObject({ cols: 3, rows: 3 })
  })

  it('pushes collided items during resize unless disablePushOnResize is enabled', () => {
    const gridster = createGridster({
      draggable: { enabled: true },
      pushItems: true,
      disablePushOnResize: false,
    })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [source, target]
    prepareResize(source)

    ;(source.resize as any).handleEast(new MouseEvent('mousemove', { clientX: 150, clientY: 0 }))

    expect(source.$item().cols).toBe(2)
    expect(target.$item().x).toBe(2)
  })

  it('rolls back resize collisions when disablePushOnResize blocks ordinary push', () => {
    const gridster = createGridster({ pushItems: true, disablePushOnResize: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [source, target]
    prepareResize(source)

    ;(source.resize as any).handleEast(new MouseEvent('mousemove', { clientX: 150, clientY: 0 }))

    expect(source.$item().cols).toBe(1)
    expect(target.$item().x).toBe(1)
  })

  it('still allows pushResizeItems to shrink collided items when ordinary push is disabled', () => {
    const gridster = createGridster({
      pushItems: true,
      pushResizeItems: true,
      disablePushOnResize: true,
    })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 2, rows: 1 })
    gridster.runtime.grid = [source, target]
    prepareResize(source)

    ;(source.resize as any).handleEast(new MouseEvent('mousemove', { clientX: 150, clientY: 0 }))

    expect(source.$item().cols).toBe(2)
    expect(target.$item()).toMatchObject({ x: 2, cols: 1 })
  })

  it('shrinks collided items horizontally with pushResizeItems while aspect ratio and boundary control are enabled', () => {
    const gridster = createGridster({
      enableBoundaryControl: true,
      itemAspectRatio: 1,
      pushItems: true,
      pushResizeItems: true,
      disablePushOnResize: true,
    })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 3, rows: 3 })
    gridster.runtime.grid = [source, target]
    prepareResize(source)
    source.resize.resizeEventScrollType.east = true
    source.resize.hasRatio = true

    ;(source.resize as any).handleEast(new MouseEvent('mousemove', { clientX: 250, clientY: 0 }))

    expect(source.$item()).toMatchObject({ x: 0, y: 0, cols: 3, rows: 3 })
    expect(target.$item()).toMatchObject({ x: 3, y: 0, cols: 1, rows: 3 })
  })

  it('shrinks collided items vertically with pushResizeItems while aspect ratio and boundary control are enabled', () => {
    const gridster = createGridster({
      enableBoundaryControl: true,
      itemAspectRatio: 1,
      pushItems: true,
      pushResizeItems: true,
      disablePushOnResize: true,
    })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 0, y: 1, cols: 3, rows: 3 })
    gridster.runtime.grid = [source, target]
    prepareResize(source)
    source.resize.resizeEventScrollType.south = true
    source.resize.hasRatio = true

    ;(source.resize as any).handleSouth(new MouseEvent('mousemove', { clientX: 0, clientY: 250 }))

    expect(source.$item()).toMatchObject({ x: 0, y: 0, cols: 3, rows: 3 })
    expect(target.$item()).toMatchObject({ x: 0, y: 3, cols: 3, rows: 1 })
  })

  it('rolls back when pushResizeItems cannot shrink a collided item after aspect-ratio growth', () => {
    const gridster = createGridster({
      enableBoundaryControl: true,
      itemAspectRatio: 1,
      pushItems: true,
      pushResizeItems: true,
      disablePushOnResize: true,
    })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [source, target]
    prepareResize(source)
    source.resize.resizeEventScrollType.east = true
    source.resize.hasRatio = true

    ;(source.resize as any).handleEast(new MouseEvent('mousemove', { clientX: 250, clientY: 0 }))

    expect(source.$item()).toMatchObject({ x: 0, y: 0, cols: 1, rows: 1 })
    expect(target.$item()).toMatchObject({ x: 1, y: 0, cols: 1, rows: 1 })
  })

  it('maps RTL east handle movement through the west resize path', () => {
    const gridster = createGridster({ dirType: DirTypes.RTL })
    const item = createItem(gridster, { x: 2, y: 0, cols: 2, rows: 1 })
    gridster.runtime.grid = [item]
    prepareResize(item)
    item.resize.left = 200
    item.resize.right = 400
    item.resize.width = 200
    item.resize.diffLeft = 0
    item.resize.originalClientX = 200

    ;(item.resize as any).handleWest(new MouseEvent('mousemove', { clientX: 250, clientY: 0 }))

    expect(item.$item()).toMatchObject({ x: 1, cols: 3 })
  })

  it('maps RTL west handle movement through the east resize path', () => {
    const gridster = createGridster({ dirType: DirTypes.RTL })
    const item = createItem(gridster, { x: 2, y: 0, cols: 2, rows: 1 })
    gridster.runtime.grid = [item]
    prepareResize(item)
    item.resize.left = 200
    item.resize.right = 400
    item.resize.width = 200
    item.resize.diffRight = 0
    item.resize.originalClientX = 400

    ;(item.resize as any).handleEast(new MouseEvent('mousemove', { clientX: 350, clientY: 0 }))

    expect(item.$item()).toMatchObject({ x: 2, cols: 3 })
  })

  it('notifies Vue adapter when resize state changes', () => {
    const gridster = createGridster()
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const handle = document.createElement('div')
    handle.className = 'handle-e'
    const event = new MouseEvent('mousedown', { clientX: 0, clientY: 0 })
    Object.defineProperty(event, 'target', { value: handle })
    let stateChanges = 0
    item.events.stateChange.on(() => {
      stateChanges++
    })

    item.resize.dragStart(event)

    expect(item.isResizing).toBe(true)
    expect(stateChanges).toBe(1)
    item.resize.dragStop(new MouseEvent('mouseup', { clientX: 0, clientY: 0 }))
  })

  it('calls resize start callback and hook with the source item and component', () => {
    const start = vi.fn()
    const gridster = createGridster({ resizable: { enabled: true, start } })
    const itemConfig = { x: 0, y: 0, cols: 1, rows: 1 }
    const item = createItem(gridster, itemConfig)
    const event = handleEvent('handle-e', 100, 50)
    const resizeStart = vi.fn()
    gridster.onResizeStart(resizeStart)

    item.resize.dragStart(event)

    expect(start).toHaveBeenCalledWith(itemConfig, item, event)
    expect(resizeStart).toHaveBeenCalledWith({
      item: itemConfig,
      itemComponent: item,
      event,
    })

    item.resize.dragStop(new MouseEvent('mouseup', { clientX: 100, clientY: 50 }))
  })

  it('applies configured scale while resizing from pointer movement', () => {
    const gridster = createGridster({ scale: 2 })
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [item]
    item.left = 0
    item.top = 0
    item.width = 100
    item.height = 100

    item.resize.dragStart(handleEvent('handle-e', 100, 50))
    item.resize.dragMove(new MouseEvent('mousemove', { clientX: 300, clientY: 50 }))

    expect(item.$item().cols).toBe(2)
    expect(item.resize.lastMouse).toMatchObject({ clientX: 300, clientY: 50 })

    item.resize.dragStop(new MouseEvent('mouseup', { clientX: 300, clientY: 50 }))
  })

  it('throws when dragMove is called without a selected resize direction', () => {
    const gridster = createGridster()
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    prepareResize(item)
    gridster.dragInProgress = true

    expect(() => item.resize.dragMove(new MouseEvent('mousemove', { clientX: 10, clientY: 10 }))).toThrow(
      'The `directionFunction` has not been set before calling `dragMove`.',
    )
  })

  it('ignores drag move and stop when no resize interaction is active', () => {
    const gridster = createGridster()
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const moveEvent = new MouseEvent('mousemove')
    const stopEvent = new MouseEvent('mouseup')
    const moveStopPropagation = vi.spyOn(moveEvent, 'stopPropagation')
    const stopStopPropagation = vi.spyOn(stopEvent, 'stopPropagation')

    item.resize.dragMove(moveEvent)
    item.resize.dragStop(stopEvent)

    expect(moveStopPropagation).not.toHaveBeenCalled()
    expect(stopStopPropagation).not.toHaveBeenCalled()
    expect(gridster.dragInProgress).toBe(false)
  })

  it('starts immediately when resize delay is disabled', () => {
    const gridster = createGridster({ resizable: { enabled: true, delayStart: 0 } })
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const dragStart = vi.spyOn(item.resize, 'dragStart').mockImplementation(() => {})
    const event = handleEvent('handle-e', 10, 10)

    item.resize.dragStartDelay(event)

    expect(dragStart).toHaveBeenCalledWith(event)
  })

  it('clamps north and west resize edges at the grid boundary', () => {
    const gridster = createGridster({ enableBoundaryControl: true })
    const item = createItem(gridster, { x: 1, y: 1, cols: 2, rows: 2 })
    gridster.runtime.grid = [item]
    prepareResize(item)
    item.resize.left = 100
    item.resize.top = 100
    item.resize.right = 300
    item.resize.bottom = 300
    item.resize.width = 200
    item.resize.height = 200
    item.resize.diffLeft = 0
    item.resize.diffTop = 0

    ;(item.resize as any).handleNorth(new MouseEvent('mousemove', { clientX: 0, clientY: -500 }))
    ;(item.resize as any).handleWest(new MouseEvent('mousemove', { clientX: -500, clientY: 0 }))

    expect(item.resize.top).toBe(0)
    expect(item.resize.left).toBe(0)
    expect(item.$item()).toMatchObject({ x: 0, y: 0, cols: 3, rows: 3 })
  })

  it('rolls back item and render size when resize collision remains', () => {
    const gridster = createGridster()
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [item]
    vi.spyOn(gridster, 'checkCollision').mockReturnValue(true)
    prepareResize(item)

    ;(item.resize as any).handleEast(new MouseEvent('mousemove', { clientX: 250, clientY: 0 }))

    expect(item.$item()).toMatchObject({ x: 0, y: 0, cols: 1, rows: 1 })
    expect(item.render.state.value.style.width).toBe('100px')
  })

  it('preserves aspect ratio from vertical resize handles', () => {
    const gridster = createGridster({
      itemAspectRatio: 1,
      maxItemCols: 3,
      maxItemRows: 3,
      minItemCols: 1,
      minItemRows: 1,
    })
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [item]
    prepareResize(item)
    item.resize.width = 100
    item.resize.height = 100
    item.resize.right = 100
    item.resize.bottom = 100
    item.resize.diffBottom = 0
    item.resize.resizeEventScrollType.south = true
    item.resize.hasRatio = true

    ;(item.resize as any).handleSouth(new MouseEvent('mousemove', { clientX: 0, clientY: 500 }))

    expect(item.resize.width).toBe(300)
    expect(item.resize.height).toBe(300)
    expect(item.$item()).toMatchObject({ cols: 3, rows: 3 })
  })

  it('adjusts north and west edges when aspect ratio is bounded by the grid', () => {
    const gridster = createGridster({
      enableBoundaryControl: true,
      itemAspectRatio: 1,
      maxItemCols: 10,
      maxItemRows: 10,
    })
    const item = createItem(gridster, { x: 1, y: 1, cols: 2, rows: 2 })
    gridster.runtime.grid = [item]
    prepareResize(item)
    item.resize.left = 100
    item.resize.top = 100
    item.resize.right = 300
    item.resize.bottom = 300
    item.resize.width = 200
    item.resize.height = 200
    item.resize.diffLeft = 0
    item.resize.diffTop = 0
    item.resize.resizeEventScrollType.north = true
    item.resize.resizeEventScrollType.west = true
    item.resize.hasRatio = true

    ;(item.resize as any).handleNorthWest(new MouseEvent('mousemove', { clientX: -500, clientY: -500 }))

    expect(item.resize.left).toBe(0)
    expect(item.resize.top).toBe(0)
    expect(item.resize.width).toBe(300)
    expect(item.resize.height).toBe(300)
    expect(item.$item()).toMatchObject({ x: 0, y: 0, cols: 3, rows: 3 })
  })

  it('clamps south aspect-ratio growth to the grid boundary', () => {
    const gridster = createGridster({
      enableBoundaryControl: true,
      itemAspectRatio: 1,
      maxItemCols: 10,
      maxItemRows: 10,
    })
    const item = createItem(gridster, { x: 0, y: 7, cols: 1, rows: 1 })
    gridster.runtime.grid = [item]
    prepareResize(item)
    item.resize.top = 700
    item.resize.left = 0
    item.resize.right = 100
    item.resize.bottom = 800
    item.resize.width = 100
    item.resize.height = 100
    item.resize.diffBottom = 0
    item.resize.resizeEventScrollType.south = true
    item.resize.hasRatio = true

    ;(item.resize as any).handleSouth(new MouseEvent('mousemove', { clientX: 0, clientY: 1200 }))

    expect(item.resize.height).toBe(300)
    expect(item.resize.width).toBe(300)
    expect(item.$item()).toMatchObject({ x: 0, y: 7, cols: 3, rows: 3 })
  })

  it('uses item aspect ratio and clamps horizontal resize to max rows', () => {
    const gridster = createGridster({
      maxItemCols: 10,
      maxItemRows: 2,
    })
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1, itemAspectRatio: 1 })
    gridster.runtime.grid = [item]
    prepareResize(item)
    item.resize.width = 100
    item.resize.height = 100
    item.resize.right = 100
    item.resize.bottom = 100
    item.resize.diffRight = 0
    item.resize.resizeEventScrollType.east = true
    item.resize.hasRatio = true

    ;(item.resize as any).handleEast(new MouseEvent('mousemove', { clientX: 500, clientY: 0 }))

    expect(item.resize.width).toBe(200)
    expect(item.resize.height).toBe(200)
    expect(item.$item()).toMatchObject({ cols: 2, rows: 2 })
  })

  it('uses item min rows to clamp horizontal aspect-ratio resize', () => {
    const gridster = createGridster({
      itemAspectRatio: 1,
      minItemRows: 1,
    })
    const item = createItem(gridster, { x: 0, y: 0, cols: 4, rows: 4, minItemRows: 3 })
    gridster.runtime.grid = [item]
    prepareResize(item)
    item.resize.width = 400
    item.resize.height = 400
    item.resize.right = 400
    item.resize.bottom = 400
    item.resize.diffRight = 0
    item.resize.resizeEventScrollType.east = true
    item.resize.hasRatio = true

    ;(item.resize as any).handleEast(new MouseEvent('mousemove', { clientX: 50, clientY: 0 }))

    expect(item.resize.width).toBe(300)
    expect(item.resize.height).toBe(300)
    expect(item.$item()).toMatchObject({ cols: 3, rows: 3 })
  })

  it('returns safely from resize commit/cancel helpers when push helpers are missing', () => {
    const gridster = createGridster()
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })

    item.resize.push = null!
    item.resize.pushResize = null!

    expect(() => item.resize.makeResize()).not.toThrow()
    expect(() => item.resize.cancelResize()).not.toThrow()
    expect(item.$item()).toMatchObject({ x: 0, y: 0, cols: 1, rows: 1 })
  })

  it('clears pending resize completion timers on destroy', () => {
    vi.useFakeTimers()
    const gridster = createGridster()
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const setResizing = vi.spyOn(item, 'setResizing')

    item.resize.dragStart(handleEvent('handle-e', 100, 50))
    item.resize.dragStop(new MouseEvent('mouseup', { clientX: 100, clientY: 50 }))
    item.resize.destroy()
    vi.runOnlyPendingTimers()

    expect(setResizing).toHaveBeenCalledTimes(2)
    expect(setResizing).toHaveBeenNthCalledWith(1, true)
    expect(setResizing).toHaveBeenNthCalledWith(2, false)
  })

  it('commits or cancels resize through async stop callback resolution', async () => {
    vi.useFakeTimers()
    const stop = vi.fn()
    const gridster = createGridster({ resizable: { enabled: true, stop } })
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [item]
    item.left = 0
    item.top = 0
    item.width = 100
    item.height = 100
    const handle = handleEvent('handle-e', 100, 50)

    stop.mockResolvedValueOnce(undefined)
    item.resize.dragStart(handle)
    item.resize.dragMove(new MouseEvent('mousemove', { clientX: 250, clientY: 50 }))
    item.resize.dragStop(new MouseEvent('mouseup', { clientX: 250, clientY: 50 }))
    await Promise.resolve()
    vi.runOnlyPendingTimers()

    expect(item.item()).toMatchObject({ cols: 3 })
    expect(item.isResizing).toBe(false)

    stop.mockRejectedValueOnce(new Error('cancel'))
    item.setItem({ x: 0, y: 0, cols: 1, rows: 1 })
    item.refreshItem()
    item.resize.dragStart(handle)
    item.resize.dragMove(new MouseEvent('mousemove', { clientX: 250, clientY: 50 }))
    item.resize.dragStop(new MouseEvent('mouseup', { clientX: 250, clientY: 50 }))
    await Promise.resolve()
    vi.runOnlyPendingTimers()

    expect(item.$item()).toMatchObject({ x: 0, y: 0, cols: 1, rows: 1 })
    expect(item.item()).toMatchObject({ x: 0, y: 0, cols: 1, rows: 1 })
  })

  it('cleans active resize listeners and resizing state on destroy', () => {
    const cleanupByEvent: Record<string, ReturnType<typeof vi.fn>> = {}
    watchListenerCleanups(cleanupByEvent)
    const renderer = {
      addClass: vi.fn(),
      removeClass: vi.fn(),
      setStyle: vi.fn(),
      listen: vi.fn((target: unknown, eventName: string) => {
        const cleanup = vi.fn()
        cleanupByEvent[`${targetName(target)}:${eventName}`] = cleanup
        return cleanup
      }),
    }
    const itemConfig = { x: 0, y: 0, cols: 1, rows: 1 }
    const gridsterEl = document.createElement('div')
    const gridster = {
      dragInProgress: false,
      movingItem: null as GridsterItemConfig | null,
      el: gridsterEl,
      events: { hooks: createInteractionHooksStub() },
      renderer,
      options: vi.fn(() => ({ resizable: { enabled: true } })),
      $options: vi.fn(() => ({
        margin: 0,
        outerMarginTop: null,
        outerMarginRight: null,
        outerMarginBottom: null,
        outerMarginLeft: null,
        dirType: DirTypes.LTR,
        scale: 1,
        scrollSensitivity: 10,
        scrollSpeed: 20,
        minItemRows: 1,
        minItemCols: 1,
        maxItemRows: 10,
        maxItemCols: 10,
        itemAspectRatio: null,
        pushItems: false,
        pushResizeItems: false,
        disablePushOnResize: false,
        enableBoundaryControl: false,
        disableScrollHorizontal: false,
        disableScrollVertical: false,
        resizable: { delayStart: 0 },
      })),
      previewStyle: vi.fn(),
      updateGrid: vi.fn(),
      positionYToPixels: vi.fn((value: number) => value * 100),
      positionXToPixels: vi.fn((value: number) => value * 100),
      pixelsToPositionY: vi.fn((value: number, method: (value: number) => number) => method(value / 100)),
      pixelsToPositionX: vi.fn((value: number, method: (value: number) => number) => method(value / 100)),
      checkCollision: vi.fn(() => false),
      gridRenderer: { getCellPositionStyle: vi.fn(() => ({ transform: 'translate3d(0px, 0px, 0)' })) },
    }
    ;(gridster as any).config = { options: gridster.options, $options: gridster.$options }
    Object.defineProperties(gridsterEl, {
      offsetLeft: { configurable: true, value: 0 },
      offsetTop: { configurable: true, value: 0 },
      scrollLeft: { configurable: true, value: 0 },
      scrollTop: { configurable: true, value: 0 },
    })
    const gridsterItem = createGridsterItem({
      item: itemConfig,
      gridster: gridster as never,
      el: document.createElement('div'),
    })
    gridsterItem.left = 0
    gridsterItem.top = 0
    gridsterItem.width = 100
    gridsterItem.height = 100
    const handle = document.createElement('div')
    handle.className = 'handle-e'
    const event = new MouseEvent('mousedown', { clientX: 100, clientY: 50 })
    Object.defineProperty(event, 'target', { value: handle })

    gridsterItem.resize.dragStart(event)
    gridsterItem.resize.destroy()

    expect(cleanupByEvent['document:mousemove']).toHaveBeenCalledOnce()
    expect(cleanupByEvent['document:mouseup']).toHaveBeenCalledOnce()
    expect(cleanupByEvent['document:mouseleave']).toHaveBeenCalledOnce()
    expect(cleanupByEvent['window:blur']).toHaveBeenCalledOnce()
    expect(cleanupByEvent['[object HTMLDivElement]:touchmove']).toHaveBeenCalledOnce()
    expect(cleanupByEvent['document:touchend']).toHaveBeenCalledOnce()
    expect(cleanupByEvent['document:touchcancel']).toHaveBeenCalledOnce()
    expect(gridsterItem.isResizing).toBe(false)
    expect(gridster.dragInProgress).toBe(false)
    expect(gridster.movingItem).toBeNull()
  })
})
