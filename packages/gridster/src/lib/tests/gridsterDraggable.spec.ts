import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { Gridster } from '../gridster'
import { DirTypes } from '../gridsterConfig'
import { GridsterDraggable } from '../gridsterDraggable'

describe('gridsterDraggable', () => {
  it('stops an active drag on contextmenu without suppressing the menu event', () => {
    const cleanupByEvent: Record<string, ReturnType<typeof vi.fn>> = {}
    let contextMenuCallback: ((event: MouseEvent) => void) | undefined

    const renderer = {
      addClass: vi.fn(),
      removeClass: vi.fn(),
      setStyle: vi.fn(),
      listen: vi.fn((target: unknown, eventName: string, callback: (event: MouseEvent) => void) => {
        if (target === 'document' && eventName === 'contextmenu') {
          contextMenuCallback = callback
        }
        const cleanup = vi.fn()
        cleanupByEvent[eventName] = cleanup
        return cleanup
      }),
    }
    const item = { x: 0, y: 0, cols: 1, rows: 1 }
    const $itemValue = { ...item }
    const gridsterOptions = ref({
      draggable: {
        enabled: true,
        start: undefined,
        stop: undefined,
        ignoreContent: false,
        ignoreContentClass: 'gridster-item-content',
        dragHandleClass: 'drag-handler',
        delayStart: 0,
        dropOverItems: false,
      },
      resizable: { enabled: false },
      compactType: 'none',
      margin: 0,
      outerMarginTop: null,
      outerMarginRight: null,
      outerMarginBottom: null,
      outerMarginLeft: null,
      dirType: DirTypes.LTR,
      disablePushOnDrag: false,
      pushItems: false,
      pushDirections: { north: true, east: true, south: true, west: true },
      swap: false,
      enableBoundaryControl: false,
      disableWarnings: false,
      maxCols: 100,
      maxRows: 100,
      scrollSensitivity: 10,
      scrollSpeed: 20,
      scale: 1,
      displayGrid: 'onDrag&Resize',
      mobileBreakpoint: 640,
      minCols: 1,
      minRows: 1,
      itemValidateCallback: undefined,
      baseLayerIndex: 1,
      maxLayerIndex: 2,
      defaultLayerIndex: 0,
      pushResizeItems: false,
      itemInitCallback: undefined,
      itemResizeCallback: undefined,
      itemChangeCallback: undefined,
      itemRemovedCallback: undefined,
      disableScrollVertical: false,
      disableScrollHorizontal: false,
      gridSizeChangedCallback: undefined,
      destroyCallback: undefined,
      initCallback: undefined,
    })

    const stubEl = document.createElement('div')
    Object.defineProperty(stubEl, 'offsetLeft', { configurable: true, value: 0 })
    Object.defineProperty(stubEl, 'offsetTop', { configurable: true, value: 0 })

    const gridster = new Gridster(gridsterOptions as any, stubEl, renderer) as any
    gridster.dragInProgress = false
    gridster.movingItem = null
    gridster.previewStyle = vi.fn()
    gridster.updateGrid = vi.fn()
    gridster.checkGridCollision = vi.fn(() => false)
    gridster.checkCollision = vi.fn(() => false)
    gridster.findItemsWithItem = vi.fn(() => [])
    gridster.push = { pushItems: vi.fn(() => true), restoreItems: vi.fn(), setPushedItems: vi.fn(), destroy: vi.fn(), fromWest: 'fromWest', fromEast: 'fromEast', fromNorth: 'fromNorth', fromSouth: 'fromSouth', checkPushBack: vi.fn() } as any
    gridster.swap = { swapItems: vi.fn(), restoreSwapItem: vi.fn(), setSwapItem: vi.fn(), destroy: vi.fn() } as any
    gridster.compact = { checkCompact: vi.fn(), checkCompactItem: vi.fn() } as any
    gridster.emptyCell = { updateOptions: vi.fn(), destroy: vi.fn() } as any

    const gridsterItem = {
      gridster,
      renderer,
      el: document.createElement('div'),
      left: 0,
      top: 0,
      width: 100,
      height: 100,
      item: { value: item },
      $item: { value: $itemValue } as any,
      setSize: vi.fn(),
      checkItemChanges: vi.fn(),
      canBeDragged: () => true,
      canBeResized: () => false,
      getResizableHandles: () => ({ s: false, e: false, n: false, w: false, se: false, ne: false, sw: false, nw: false }),
      resize: { resizableHandles: { s: false, e: false, n: false, w: false, se: false, ne: false, sw: false, nw: false }, resizeEnabled: false, toggle: () => {} },
      drag: undefined as any,
      notPlaced: false,
      init: false,
      isMoving: { value: false },
      isResizing: { value: false },
      zIndex: { value: 0 },
    } as any
    const draggable = new GridsterDraggable(gridsterItem)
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
    expect(renderer.removeClass).toHaveBeenCalledWith(gridsterItem.el, 'gridster-item-moving')
    expect(gridsterItem.checkItemChanges).toHaveBeenCalledWith($itemValue, item)
  })

  it('destroy() before dragStop\'s deferred setTimeout fires does not throw NPE', async () => {
    // Regression: dragStop schedules a zero-delay setTimeout that touches
    // `this.gridster` (via the gridsterItem.gridster getter). If the
    // <GridsterItem> is destroyed before the timer fires (e.g. user cuts
    // to another route mid-drag), the getter dereferences a null
    // gridsterItem and throws "Cannot read properties of null (reading
    // 'gridster')". The fix stores timer handles in `pendingTimers` and
    // clears them in destroy().
    //
    // We replay the bug by:
    //   1. driving dragStart so listeners are attached
    //   2. finding the mouseup callback registered on document
    //   3. calling dragStop (which schedules the pending timer)
    //   4. immediately calling draggable.destroy() (sets gridsterItem=null)
    //   5. draining the microtask queue so the timer would have fired
    const cleanupByEvent: Record<string, ReturnType<typeof vi.fn>> = {}
    let mouseupCallback: ((event: MouseEvent) => void) | undefined
    const renderer = {
      addClass: vi.fn(),
      removeClass: vi.fn(),
      setStyle: vi.fn(),
      listen: vi.fn((target: unknown, eventName: string, callback: (event: MouseEvent) => void) => {
        if (target === 'document' && eventName === 'mouseup') {
          mouseupCallback = callback
        }
        const cleanup = vi.fn()
        cleanupByEvent[eventName] = cleanup
        return cleanup
      }),
    }
    const item = { x: 0, y: 0, cols: 1, rows: 1 }
    const gridsterOptions = ref({
      draggable: { enabled: true, delayStart: 0, ignoreContent: false, ignoreContentClass: 'gridster-item-content', dragHandleClass: 'drag-handler', dropOverItems: false },
      resizable: { enabled: false },
      compactType: 'none',
      margin: 0,
      dirType: DirTypes.LTR,
      pushItems: false,
      pushDirections: { north: true, east: true, south: true, west: true },
      swap: false,
      enableBoundaryControl: false,
      maxCols: 100,
      maxRows: 100,
      scale: 1,
      displayGrid: 'onDrag&Resize',
      mobileBreakpoint: 640,
      minCols: 1,
      minRows: 1,
      baseLayerIndex: 1,
      maxLayerIndex: 2,
      defaultLayerIndex: 0,
      pushResizeItems: false,
      disableScrollVertical: false,
      disableScrollHorizontal: false,
    })
    const stubEl = document.createElement('div')
    Object.defineProperty(stubEl, 'offsetLeft', { configurable: true, value: 0 })
    Object.defineProperty(stubEl, 'offsetTop', { configurable: true, value: 0 })
    const gridster = new Gridster(gridsterOptions as any, stubEl, renderer) as any
    gridster.dragInProgress = false
    gridster.movingItem = null
    gridster.previewStyle = vi.fn()
    gridster.updateGrid = vi.fn()
    gridster.checkGridCollision = vi.fn(() => false)
    gridster.checkCollision = vi.fn(() => false)
    gridster.findItemsWithItem = vi.fn(() => [])
    gridster.push = { pushItems: vi.fn(() => true), restoreItems: vi.fn(), setPushedItems: vi.fn(), destroy: vi.fn(), fromWest: '', fromEast: '', fromNorth: '', fromSouth: '', checkPushBack: vi.fn() } as any
    gridster.swap = { swapItems: vi.fn(), restoreSwapItem: vi.fn(), setSwapItem: vi.fn(), destroy: vi.fn() } as any
    gridster.compact = { checkCompact: vi.fn(), checkCompactItem: vi.fn() } as any
    gridster.emptyCell = { updateOptions: vi.fn(), destroy: vi.fn() } as any
    const gridsterItem = {
      gridster,
      renderer,
      el: document.createElement('div'),
      left: 0,
      top: 0,
      width: 100,
      height: 100,
      item: { value: item },
      $item: { value: { ...item } } as any,
      setSize: vi.fn(),
      checkItemChanges: vi.fn(),
      canBeDragged: () => true,
      canBeResized: () => false,
      getResizableHandles: () => ({ s: false, e: false, n: false, w: false, se: false, ne: false, sw: false, nw: false }),
      resize: { resizableHandles: { s: false, e: false, n: false, w: false, se: false, ne: false, sw: false, nw: false }, resizeEnabled: false, toggle: () => {} },
      drag: undefined as any,
      notPlaced: false,
      init: false,
      isMoving: { value: false },
      isResizing: { value: false },
      zIndex: { value: 0 },
    } as any
    const draggable = new GridsterDraggable(gridsterItem)
    draggable.dragStart({ which: 1, clientX: 10, clientY: 10, stopPropagation: vi.fn(), preventDefault: vi.fn() } as unknown as MouseEvent)
    expect(mouseupCallback).toBeDefined()

    // mouseup → dragStop → schedules the zero-delay setTimeout.
    mouseupCallback!({ stopPropagation: vi.fn(), preventDefault: vi.fn() } as unknown as MouseEvent)
    // Now destroy BEFORE the timer fires. Original bug: getter throws.
    expect(() => draggable.destroy()).not.toThrow()
    // Drain the timer queue. Pre-fix: NPE. Post-fix: silent no-op.
    await new Promise(resolve => setTimeout(resolve, 10))
    expect(true).toBe(true)
  })
})
