import { afterEach, describe, expect, it, vi } from 'vitest'
import { createGridsterRender } from '../adapters/vueRenderer'
import { useGridsterDraggable } from '../composables/interaction/useGridsterDraggable'
import { DirTypes } from '../config/gridsterConfig'

function targetName(target: unknown): string {
  return target === window ? 'window' : target === document ? 'document' : String(target)
}

function createInteractionHooksStub() {
  return {
    dragStart: { trigger: vi.fn() },
    dragStop: { trigger: vi.fn() },
    dropOverItems: { trigger: vi.fn() },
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
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function createDragHarness(options: {
  dropOverItems?: boolean
  collision?: unknown
  gridCollision?: boolean
  draggableStop?: unknown
  scale?: number
} = {}) {
  const renderer = {
    addClass: vi.fn(),
    removeClass: vi.fn(),
    setStyle: vi.fn(),
    listen: vi.fn(() => vi.fn()),
  }
  const dropOverItemsCallback = vi.fn()
  const item = { x: 1, y: 1, cols: 1, rows: 1 }
  const $item = { ...item }
  const gridster = {
    dragInProgress: false,
    movingItem: null as typeof $item | null,
    events: { hooks: createInteractionHooksStub() },
    el: {
      offsetLeft: 0,
      offsetTop: 0,
      offsetWidth: 500,
      offsetHeight: 500,
      scrollLeft: 0,
      scrollTop: 0,
      scrollWidth: 500,
      scrollHeight: 500,
      getBoundingClientRect: vi.fn(() => ({ left: 0, top: 0, right: 500, bottom: 500 })),
    },
    options: vi.fn(() => ({
      scale: options.scale,
      draggable: {
        enabled: true,
        dropOverItemsCallback,
        stop: options.draggableStop,
      },
    })),
    $options: vi.fn(() => ({
      margin: 0,
      outerMarginTop: null,
      outerMarginRight: null,
      outerMarginBottom: null,
      outerMarginLeft: null,
      dirType: DirTypes.LTR,
      scrollSensitivity: 10,
      scrollSpeed: 20,
      draggable: {
        delayStart: 0,
        dropOverItems: options.dropOverItems ?? false,
        ignoreContent: false,
        ignoreContentClass: 'gridster-item-content',
        dragHandleClass: 'drag-handler',
      },
      disableScrollHorizontal: false,
      disableScrollVertical: false,
      disablePushOnDrag: false,
      enableBoundaryControl: false,
      pushItems: true,
      pushDirections: { north: true, east: true, south: true, west: true },
      swap: false,
      swapWhileDragging: false,
    })),
    previewStyle: vi.fn(),
    updateGrid: vi.fn(),
    notifyGridChange: vi.fn(),
    checkGridCollision: vi.fn(() => options.gridCollision ?? false),
    checkCollision: vi.fn(() => options.collision ?? false),
    checkCollisionForSwaping: vi.fn(() => false),
    findItemsWithItem: vi.fn(() => []),
    pixelsToPositionX: vi.fn((value: number, round: (value: number) => number) => round(value / 100)),
    pixelsToPositionY: vi.fn((value: number, round: (value: number) => number) => round(value / 100)),
    gridRenderer: {
      getCellPositionStyle: vi.fn(() => ({ transform: 'translate3d(0px, 0px, 0)' })),
      setCellPosition: vi.fn(),
    },
    renderer,
  }
  ;(gridster as any).config = { options: gridster.options, $options: gridster.$options }
  ;(gridster as any).modules = { gridRenderer: gridster.gridRenderer }
  const el = document.createElement('div')
  el.getBoundingClientRect = vi.fn(() => ({ left: 100, top: 100, right: 200, bottom: 200 } as DOMRect))
  const gridsterItem = {
    gridster,
    renderer,
    render: createGridsterRender(),
    el,
    left: 100,
    top: 100,
    width: 100,
    height: 100,
    isMoving: false,
    item: vi.fn(() => item),
    $item: vi.fn(() => $item),
    setSize: vi.fn(),
    setCellPosition: vi.fn(),
    setStyle: vi.fn(),
    checkItemChanges: vi.fn(),
    events: { stateChange: { trigger: vi.fn() } },
    canBeDragged: vi.fn(() => true),
    setMoving(value: boolean) {
      this.isMoving = value
      this.events.stateChange.trigger()
    },
  }
  const draggable = useGridsterDraggable(gridsterItem as never)
  const push = {
    fromWest: 'fromWest',
    fromEast: 'fromEast',
    fromNorth: 'fromNorth',
    fromSouth: 'fromSouth',
    pushItems: vi.fn(),
    checkPushBack: vi.fn(),
    restoreItems: vi.fn(),
    setPushedItems: vi.fn(),
    destroy: vi.fn(),
  }
  const swap = {
    swapItems: vi.fn(),
    restoreSwapItem: vi.fn(),
    setSwapItem: vi.fn(),
    destroy: vi.fn(),
  }
  draggable.push = push as never
  draggable.swap = swap as never
  draggable.path = [{ x: item.x, y: item.y }]
  return { draggable, gridster, gridsterItem, item, $item, push, swap, renderer, dropOverItemsCallback }
}

describe('gridster draggable', () => {
  it('stops an active drag on contextmenu without suppressing the menu event', () => {
    const cleanupByEvent: Record<string, ReturnType<typeof vi.fn>> = {}
    let contextMenuCallback: ((event: MouseEvent) => void) | undefined
    vi.spyOn(document, 'addEventListener').mockImplementation((eventName: string, callback: EventListenerOrEventListenerObject) => {
      cleanupByEvent[eventName] = vi.fn()
      if (eventName === 'contextmenu') {
        contextMenuCallback = callback as (event: MouseEvent) => void
      }
    })
    vi.spyOn(document, 'removeEventListener').mockImplementation((eventName: string) => {
      cleanupByEvent[eventName]?.()
    })
    vi.spyOn(window, 'addEventListener').mockImplementation((eventName: string) => {
      cleanupByEvent[eventName] = vi.fn()
    })
    vi.spyOn(window, 'removeEventListener').mockImplementation((eventName: string) => {
      cleanupByEvent[eventName]?.()
    })

    const renderer = {
      addClass: vi.fn(),
      removeClass: vi.fn(),
      setStyle: vi.fn(),
      listen: vi.fn((target: unknown, eventName: string, callback: (event: MouseEvent) => void) => {
        if (target === document && eventName === 'contextmenu') {
          contextMenuCallback = callback
        }
        const cleanup = vi.fn()
        cleanupByEvent[eventName] = cleanup
        return cleanup
      }),
    }
    const item = { x: 0, y: 0, cols: 1, rows: 1 }
    const $item = { ...item }
    const gridster = {
      dragInProgress: false,
      movingItem: null,
      events: { hooks: createInteractionHooksStub() },
      notifyGridChange: vi.fn(),
      el: {
        offsetLeft: 0,
        offsetTop: 0,
        offsetWidth: 500,
        offsetHeight: 500,
        scrollLeft: 0,
        scrollTop: 0,
        scrollWidth: 500,
        scrollHeight: 500,
        addEventListener: vi.fn((eventName: string) => {
          cleanupByEvent[eventName] = vi.fn()
        }),
        removeEventListener: vi.fn((eventName: string) => {
          cleanupByEvent[eventName]?.()
        }),
      },
      options: vi.fn(() => ({
        draggable: {
          enabled: true,
        },
      })),
      $options: vi.fn(() => ({
        margin: 0,
        outerMarginTop: null,
        outerMarginRight: null,
        outerMarginBottom: null,
        outerMarginLeft: null,
        dirType: DirTypes.LTR,
        scrollSensitivity: 10,
        scrollSpeed: 20,
        draggable: {
          dropOverItems: false,
        },
        disableScrollHorizontal: false,
        disableScrollVertical: false,
        disablePushOnDrag: false,
        enableBoundaryControl: false,
        pushItems: false,
        pushDirections: { north: true, east: true, south: true, west: true },
        swap: false,
        swapWhileDragging: false,
      })),
      previewStyle: vi.fn(),
      updateGrid: vi.fn(),
      checkGridCollision: vi.fn(() => false),
      checkCollision: vi.fn(() => false),
      checkCollisionForSwaping: vi.fn(() => false),
      findItemsWithItem: vi.fn(() => []),
      gridRenderer: {
        setCellPosition: vi.fn(),
      },
      renderer,
    }
    ;(gridster as any).config = { options: gridster.options, $options: gridster.$options }
    ;(gridster as any).modules = { gridRenderer: gridster.gridRenderer }
    const gridsterItem = {
      gridster,
      renderer,
      render: createGridsterRender(),
      el: document.createElement('div'),
      left: 0,
      top: 0,
      width: 100,
      height: 100,
      isMoving: false,
      item: vi.fn(() => item),
      $item: vi.fn(() => $item),
      setSize: vi.fn(),
      checkItemChanges: vi.fn(),
      events: { stateChange: { trigger: vi.fn() } },
      setMoving(value: boolean) {
        this.isMoving = value
        this.events.stateChange.trigger()
      },
    }
    const draggable = useGridsterDraggable(gridsterItem as never)
    const dragStartEvent = {
      which: 1,
      clientX: 10,
      clientY: 10,
      stopPropagation: vi.fn(),
      preventDefault: vi.fn(),
    } as unknown as MouseEvent
    const contextMenuEvent = {
      stopPropagation: vi.fn(),
      preventDefault: vi.fn(),
    } as unknown as MouseEvent

    draggable.dragStart(dragStartEvent)
    contextMenuCallback?.(contextMenuEvent)

    expect(contextMenuCallback).toBeDefined()
    expect(contextMenuEvent.stopPropagation).not.toHaveBeenCalled()
    expect(contextMenuEvent.preventDefault).not.toHaveBeenCalled()
    expect(gridster.dragInProgress).toBe(false)
    expect(cleanupByEvent.contextmenu).toHaveBeenCalledOnce()
    expect(cleanupByEvent.mousemove).toHaveBeenCalledOnce()
    expect(cleanupByEvent.mouseup).toHaveBeenCalledOnce()
    expect(gridsterItem.isMoving).toBe(false)
    expect(gridsterItem.events.stateChange.trigger).toHaveBeenCalled()
    expect(gridsterItem.checkItemChanges).toHaveBeenCalledWith($item, item)
  })

  it('delays drag start until delayStart elapses and cancels when the pointer moves too far first', () => {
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
      $options: vi.fn(() => ({
        draggable: {
          delayStart: 200,
          ignoreContent: false,
          ignoreContentClass: 'gridster-item-content',
          dragHandleClass: 'drag-handler',
        },
      })),
      notifyGridChange: vi.fn(),
      el: document.createElement('div'),
      renderer,
    }
    ;(gridster as any).config = { options: gridster.options, $options: gridster.$options }
    const gridsterItem = {
      gridster,
      renderer,
      render: createGridsterRender(),
      el: document.createElement('div'),
    }
    const draggable = useGridsterDraggable(gridsterItem as never)
    const dragStart = vi.spyOn(draggable, 'dragStart').mockImplementation(() => {})
    const target = document.createElement('div')
    const start = new MouseEvent('mousedown', { clientX: 10, clientY: 10 })
    Object.defineProperty(start, 'target', { value: target })

    draggable.dragStartDelay(start)
    vi.advanceTimersByTime(199)

    expect(dragStart).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)

    expect(dragStart).toHaveBeenCalledOnce()
    expect(removeDocumentListener).toHaveBeenCalled()

    dragStart.mockClear()
    draggable.dragStartDelay(start)
    cancelMove?.(new MouseEvent('mousemove', { clientX: 40, clientY: 10 }))
    vi.advanceTimersByTime(200)

    expect(dragStart).not.toHaveBeenCalled()
  })

  it('cleans active drag listeners and moving state on destroy', () => {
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
    const item = { x: 0, y: 0, cols: 1, rows: 1 }
    const $item = { ...item }
    const gridster = {
      dragInProgress: false,
      movingItem: null as typeof $item | null,
      events: { hooks: createInteractionHooksStub() },
      notifyGridChange: vi.fn(),
      el: {
        offsetLeft: 0,
        offsetTop: 0,
        offsetWidth: 500,
        offsetHeight: 500,
        scrollLeft: 0,
        scrollTop: 0,
        scrollWidth: 500,
        scrollHeight: 500,
        addEventListener: vi.fn((eventName: string) => {
          cleanupByEvent[`${targetName(gridster.el)}:${eventName}`] = vi.fn()
        }),
        removeEventListener: vi.fn((eventName: string) => {
          cleanupByEvent[`${targetName(gridster.el)}:${eventName}`]?.()
        }),
      },
      options: vi.fn(() => ({ draggable: { enabled: true } })),
      $options: vi.fn(() => ({
        margin: 0,
        outerMarginTop: null,
        outerMarginRight: null,
        outerMarginBottom: null,
        outerMarginLeft: null,
        dirType: DirTypes.LTR,
        scrollSensitivity: 10,
        scrollSpeed: 20,
        draggable: { dropOverItems: false },
        disableScrollHorizontal: false,
        disableScrollVertical: false,
        disablePushOnDrag: false,
        enableBoundaryControl: false,
        pushItems: false,
        pushDirections: { north: true, east: true, south: true, west: true },
        swap: false,
        swapWhileDragging: false,
      })),
      previewStyle: vi.fn(),
      updateGrid: vi.fn(),
      checkGridCollision: vi.fn(() => false),
      checkCollision: vi.fn(() => false),
      checkCollisionForSwaping: vi.fn(() => false),
      findItemsWithItem: vi.fn(() => []),
      gridRenderer: {
        getCellPositionStyle: vi.fn(() => ({ transform: 'translate3d(0px, 0px, 0)' })),
        setCellPosition: vi.fn(),
      },
      renderer,
    }
    ;(gridster as any).config = { options: gridster.options, $options: gridster.$options }
    ;(gridster as any).modules = { gridRenderer: gridster.gridRenderer }
    const gridsterItem = {
      gridster,
      renderer,
      render: createGridsterRender(),
      el: document.createElement('div'),
      left: 0,
      top: 0,
      width: 100,
      height: 100,
      isMoving: false,
      item: vi.fn(() => item),
      $item: vi.fn(() => $item),
      setSize: vi.fn(),
      setCellPosition: vi.fn(),
      setStyle: vi.fn(),
      checkItemChanges: vi.fn(),
      events: { stateChange: { trigger: vi.fn() } },
      setMoving(value: boolean) {
        this.isMoving = value
        this.events.stateChange.trigger()
      },
    }
    const draggable = useGridsterDraggable(gridsterItem as never)
    const event = {
      which: 1,
      clientX: 10,
      clientY: 10,
      stopPropagation: vi.fn(),
      preventDefault: vi.fn(),
    } as unknown as MouseEvent

    draggable.dragStart(event)
    draggable.destroy()

    expect(cleanupByEvent['document:mousemove']).toHaveBeenCalledOnce()
    expect(cleanupByEvent['document:mouseup']).toHaveBeenCalledOnce()
    expect(cleanupByEvent['document:mouseleave']).toHaveBeenCalledOnce()
    expect(cleanupByEvent['document:contextmenu']).toHaveBeenCalledOnce()
    expect(cleanupByEvent['window:blur']).toHaveBeenCalledOnce()
    expect(cleanupByEvent['[object Object]:touchmove']).toHaveBeenCalledOnce()
    expect(cleanupByEvent['document:touchend']).toHaveBeenCalledOnce()
    expect(cleanupByEvent['document:touchcancel']).toHaveBeenCalledOnce()
    expect(gridsterItem.isMoving).toBe(false)
    expect(gridster.dragInProgress).toBe(false)
    expect(gridster.movingItem).toBeNull()
  })

  it('calculates pointer directions from the last mouse position', () => {
    const { draggable } = createDragHarness()
    const getDirections = (draggable as unknown as {
      getDirections: (event: MouseEvent) => string[]
    }).getDirections.bind(draggable)

    expect(getDirections(new MouseEvent('mousemove', { clientX: 10, clientY: 10 }))).toEqual([])
    expect(getDirections(new MouseEvent('mousemove', { clientX: 30, clientY: 40 }))).toEqual(['DOWN', 'RIGHT'])
    expect(getDirections(new MouseEvent('mousemove', { clientX: 5, clientY: 2 }))).toEqual(['UP', 'LEFT'])
  })

  it('maps unscaled mouse coordinates in LTR and RTL modes', () => {
    const ltr = createDragHarness()
    ltr.draggable.diffLeft = 10
    ltr.draggable.diffTop = 20
    ltr.draggable.calculateItemPositionWithoutScale(new MouseEvent('mousemove', { clientX: 130, clientY: 150 }))

    expect(ltr.draggable.left).toBe(120)
    expect(ltr.draggable.top).toBe(130)

    const rtl = createDragHarness()
    rtl.gridster.$options.mockReturnValue({
      ...(rtl.gridster as any).config.$options(),
      dirType: DirTypes.RTL,
    })
    rtl.draggable.diffLeft = 10
    rtl.draggable.diffTop = 20
    rtl.draggable.calculateItemPositionWithoutScale(new MouseEvent('mousemove', { clientX: 130, clientY: 150 }))

    expect(rtl.draggable.left).toBe(380)
    expect(rtl.draggable.top).toBe(130)
  })

  it('pushes in the direction implied by grid coordinate changes', () => {
    const cases: Array<[number, number, string]> = [
      [2, 1, 'fromWest'],
      [0, 1, 'fromEast'],
      [1, 2, 'fromNorth'],
      [1, 0, 'fromSouth'],
    ]

    cases.forEach(([x, y, direction]) => {
      const { draggable, gridster, push } = createDragHarness()
      gridster.pixelsToPositionX.mockReturnValue(x)
      gridster.pixelsToPositionY.mockReturnValue(y)

      draggable.calculateItemPosition()

      expect(push.pushItems).toHaveBeenCalledWith(direction, false)
      expect(push.checkPushBack).toHaveBeenCalledOnce()
    })
  })

  it('rolls back item coordinates on grid or item collision while preserving drop-over state', () => {
    const collided = {
      item: vi.fn(() => ({ x: 3, y: 3, cols: 1, rows: 1 })),
      $item: vi.fn(() => ({ x: 3, y: 3, cols: 1, rows: 1 })),
    }
    const { draggable, gridster, $item } = createDragHarness({ collision: collided, dropOverItems: true })
    gridster.pixelsToPositionX.mockReturnValue(2)
    gridster.pixelsToPositionY.mockReturnValue(1)

    draggable.calculateItemPosition()

    expect($item).toMatchObject({ x: 1, y: 1 })
    expect(draggable.collision).toBe(collided)
    expect(gridster.movingItem).toBeNull()

    const blocked = createDragHarness({ gridCollision: true })
    blocked.gridster.pixelsToPositionX.mockReturnValue(2)
    blocked.gridster.pixelsToPositionY.mockReturnValue(3)

    blocked.draggable.calculateItemPosition()

    expect(blocked.$item).toMatchObject({ x: 1, y: 1 })
    expect(blocked.draggable.collision).toBe(false)
  })

  it('calls dropOverItemsCallback on makeDrag and cleans push/swap services', () => {
    const collided = {
      item: vi.fn(() => ({ x: 3, y: 3, cols: 1, rows: 1 })),
      $item: vi.fn(() => ({ x: 3, y: 3, cols: 1, rows: 1 })),
    }
    const { draggable, gridster, gridsterItem, item, push, swap, dropOverItemsCallback } = createDragHarness({
      collision: collided,
      dropOverItems: true,
    })
    draggable.collision = collided as never

    draggable.makeDrag()

    expect(dropOverItemsCallback).toHaveBeenCalledWith(item, collided.item(), gridster)
    expect(gridsterItem.setSize).toHaveBeenCalledOnce()
    expect(gridsterItem.checkItemChanges).toHaveBeenCalledWith(gridsterItem.$item(), item)
    expect(push.setPushedItems).toHaveBeenCalledOnce()
    expect(swap.setSwapItem).toHaveBeenCalledOnce()
    expect(push.destroy).toHaveBeenCalledOnce()
    expect(swap.destroy).toHaveBeenCalledOnce()
    expect(draggable.collision).toBe(false)
  })

  it('restores source and pushed items when canceling a drag', () => {
    const { draggable, $item, item, gridsterItem, push, swap } = createDragHarness()
    $item.x = 4
    $item.y = 5

    draggable.cancelDrag()

    expect($item).toMatchObject({ x: item.x, y: item.y })
    expect(gridsterItem.setSize).toHaveBeenCalledOnce()
    expect(push.restoreItems).toHaveBeenCalledOnce()
    expect(swap.restoreSwapItem).toHaveBeenCalledOnce()
    expect(push.destroy).toHaveBeenCalledOnce()
    expect(swap.destroy).toHaveBeenCalledOnce()
  })

  it('toggles mouse/touch listeners as draggability changes', () => {
    const { draggable, gridsterItem } = createDragHarness()
    const addListener = vi.spyOn(gridsterItem.el, 'addEventListener')
    const removeListener = vi.spyOn(gridsterItem.el, 'removeEventListener')

    draggable.toggle()

    expect(draggable.enabled).toBe(true)
    expect(addListener).toHaveBeenCalledWith('mousedown', draggable.dragStartDelay)
    expect(addListener).toHaveBeenCalledWith('touchstart', draggable.dragStartDelay)

    gridsterItem.canBeDragged.mockReturnValue(false)
    draggable.toggle()

    expect(draggable.enabled).toBe(false)
    expect(removeListener).toHaveBeenCalledWith('mousedown', draggable.dragStartDelay)
    expect(removeListener).toHaveBeenCalledWith('touchstart', draggable.dragStartDelay)
  })

  it('short-circuits dragStartDelay for resize handles and starts immediately without delay', () => {
    const { draggable } = createDragHarness()
    const dragStart = vi.spyOn(draggable, 'dragStart').mockImplementation(() => {})
    const resizeHandle = document.createElement('div')
    resizeHandle.className = 'gridster-item-resizable-handler'
    const resizeEvent = new MouseEvent('mousedown', { clientX: 10, clientY: 10 })
    Object.defineProperty(resizeEvent, 'target', { value: resizeHandle })

    draggable.dragStartDelay(resizeEvent)

    expect(dragStart).not.toHaveBeenCalled()

    const target = document.createElement('div')
    const normalEvent = new MouseEvent('mousedown', { clientX: 10, clientY: 10 })
    Object.defineProperty(normalEvent, 'target', { value: target })

    draggable.dragStartDelay(normalEvent)

    expect(dragStart).toHaveBeenCalledWith(normalEvent)
  })
})
