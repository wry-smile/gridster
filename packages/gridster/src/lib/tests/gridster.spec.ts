import type { Gridster } from '../composables/store/createGridster'
import type { GridsterConfig } from '../config/gridsterConfig'
import type { GridsterItemConfig } from '../types/gridsterItemConfig'
import { describe, expect, it, vi } from 'vitest'
import { createGridsterItem } from '../composables/items/createGridsterItem'
import { createGridster as createGridsterStore } from '../composables/store/createGridster'
import { DirTypes, GridType } from '../config/gridsterConfig'

function createGridster(options = {}) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  return createGridsterStore(
    {
      maxCols: 3,
      maxRows: 2,
      ...options,
    },
    el,
  )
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

function sizeElement(el: HTMLElement, width: number, height: number) {
  Object.defineProperties(el, {
    offsetWidth: { configurable: true, value: width },
    offsetHeight: { configurable: true, value: height },
    clientWidth: { configurable: true, value: width },
    clientHeight: { configurable: true, value: height },
    scrollWidth: { configurable: true, value: width },
    scrollHeight: { configurable: true, value: height },
  })
}

describe('gridster position helpers', () => {
  it('clamps pixel positions to the configured grid bounds', () => {
    const gridster = createGridster()
    gridster.curColWidth = 100
    gridster.curRowHeight = 100

    expect(gridster.pixelsToPositionX(260, Math.round)).toBe(2)
    expect(gridster.pixelsToPositionY(160, Math.round)).toBe(1)
  })

  it('allows unlimited pixel positions when noLimit is true', () => {
    const gridster = createGridster()
    gridster.curColWidth = 100
    gridster.curRowHeight = 100

    expect(gridster.pixelsToPositionX(260, Math.round, true)).toBe(3)
    expect(gridster.pixelsToPositionY(160, Math.round, true)).toBe(2)
  })

  it('re-applies dynamic options like angular effect()', () => {
    let options: GridsterConfig = {
      minCols: 2,
      minRows: 3,
      addEmptyRowsCount: 1,
      disableWarnings: true,
    }
    const el = document.createElement('div')
    document.body.appendChild(el)
    const gridster = createGridsterStore(() => options, el)
    const layoutSpy = vi.spyOn(gridster, 'calculateLayout')

    gridster.applyOptionsEffect()

    expect(gridster.columns).toBe(2)
    expect(gridster.rows).toBe(4)

    options = {
      minCols: 5,
      minRows: 6,
      addEmptyRowsCount: 2,
      disableWarnings: true,
    }
    gridster.applyOptionsEffect()

    expect(gridster.columns).toBe(5)
    expect(gridster.rows).toBe(8)
    expect(layoutSpy).toHaveBeenCalledTimes(2)
  })

  it('reuses merged options until the option source is refreshed', () => {
    const gridster = createGridster({ margin: 12 })
    const first = gridster.config.$options()

    expect(gridster.config.$options()).toBe(first)

    gridster.config.setOptionsSource({ ...gridster.config.options(), margin: 13 })

    expect(gridster.config.$options()).not.toBe(first)
    expect(gridster.config.$options().margin).toBe(13)
  })

  it('notifies Vue adapter when grid arrays are marked for check', () => {
    const gridster = createGridster({ displayGrid: 'always', minCols: 3, minRows: 2 })
    gridster.curWidth = 300
    gridster.curHeight = 200
    gridster.curColWidth = 100
    gridster.curRowHeight = 100
    gridster.columns = 3
    gridster.rows = 2
    let changes = 0
    gridster.runtime.onGridChange = () => {
      changes++
    }

    gridster.updateGrid()

    expect(gridster.gridColumns.length).toBe(3)
    expect(gridster.gridRows.length).toBe(2)
    expect(changes).toBe(1)
  })

  it('rolls back the rendered item instead of pushing collisions from external data changes', () => {
    const gridster = createGridster({
      draggable: { enabled: true },
      pushItems: true,
      maxCols: 6,
      maxRows: 3,
    })
    const source = { x: 0, y: 0, cols: 1, rows: 1, id: 'source' }
    const target = { x: 1, y: 0, cols: 1, rows: 1, id: 'target' }
    const sourceComponent = createItem(gridster, source)
    const targetComponent = createItem(gridster, target)
    gridster.runtime.grid = [sourceComponent, targetComponent]
    sourceComponent.init = true
    targetComponent.init = true

    const resizedSource = { ...source, cols: 2 }
    sourceComponent.setItem(resizedSource)
    sourceComponent.checkItemChanges(resizedSource, source)

    expect(resizedSource).toMatchObject({ x: 0, y: 0, cols: 2, rows: 1 })
    expect(sourceComponent.$item()).toMatchObject({ x: 0, y: 0, cols: 1, rows: 1 })
    expect(target).toMatchObject({ x: 1, y: 0 })
    expect(gridster.checkCollision(sourceComponent.$item())).toBe(false)
  })

  it('rolls back external item changes that collide when push is disabled', () => {
    const gridster = createGridster({
      pushItems: false,
      maxCols: 6,
      maxRows: 3,
    })
    const source = { x: 0, y: 0, cols: 1, rows: 1, id: 'source' }
    const target = { x: 1, y: 0, cols: 1, rows: 1, id: 'target' }
    const sourceComponent = createItem(gridster, source)
    const targetComponent = createItem(gridster, target)
    gridster.runtime.grid = [sourceComponent, targetComponent]
    sourceComponent.init = true
    targetComponent.init = true

    const resizedSource = { ...source, cols: 2 }
    sourceComponent.setItem(resizedSource)
    sourceComponent.checkItemChanges(resizedSource, source)

    expect(resizedSource).toMatchObject({ x: 0, y: 0, cols: 2, rows: 1 })
    expect(sourceComponent.$item()).toMatchObject({ x: 0, y: 0, cols: 1, rows: 1 })
    expect(target).toMatchObject({ x: 1, y: 0 })
    expect(gridster.checkCollision(sourceComponent.$item())).toBe(false)
  })

  it('keeps outer padding in render state when updateGrid grows columns', () => {
    const gridster = createGridster({
      displayGrid: 'always',
      margin: 10,
      outerMargin: true,
      minCols: 6,
      maxCols: 12,
      minRows: 4,
      maxRows: 4,
    })
    sizeElement(gridster.el, 800, 400)
    gridster.curWidth = 800
    gridster.curHeight = 400
    gridster.curColWidth = 100
    gridster.curRowHeight = 100
    gridster.columns = 6
    gridster.rows = 4
    const item = createItem(gridster, { x: 7, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [item]
    gridster.render.setStyles({
      'padding-left': '',
      'padding-right': '',
      'padding-top': '',
      'padding-bottom': '',
    })

    gridster.updateGrid()

    expect(gridster.columns).toBe(8)
    expect(gridster.render.state.value.style).toMatchObject({
      'padding-left': '10px',
      'padding-right': '10px',
      'padding-top': '10px',
      'padding-bottom': '10px',
    })
  })

  it('resets hidden fit scroll offsets after drag-driven column growth settles', () => {
    const gridster = createGridster({
      gridType: GridType.Fit,
      displayGrid: 'always',
      margin: 10,
      outerMargin: true,
      minCols: 6,
      maxCols: 12,
      minRows: 4,
      maxRows: 4,
    })
    sizeElement(gridster.el, 800, 400)
    gridster.curWidth = 800
    gridster.curHeight = 400
    gridster.curColWidth = 100
    gridster.curRowHeight = 100
    gridster.columns = 12
    gridster.rows = 4
    Object.defineProperties(gridster.el, {
      scrollLeft: { configurable: true, writable: true, value: 10 },
      scrollTop: { configurable: true, writable: true, value: 10 },
    })
    gridster.el.scrollLeft = 10
    gridster.el.scrollTop = 10
    gridster.dragInProgress = false

    gridster.updateGrid()

    expect(gridster.el.scrollLeft).toBe(0)
    expect(gridster.el.scrollTop).toBe(0)
  })

  it('does not replace unchanged Vue layout state', () => {
    const gridster = createGridster()
    const initialState = gridster.layoutState.value

    gridster.syncLayoutState()

    expect(gridster.layoutState.value).toBe(initialState)

    gridster.gridColumns.length = 1
    gridster.syncLayoutState()

    expect(gridster.layoutState.value).not.toBe(initialState)
    expect(gridster.layoutState.value.columnsLength).toBe(1)
  })

  it('does not replace unchanged Vue item UI state', () => {
    const gridster = createGridster()
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const initialState = item.uiState.value

    item.syncUiState()

    expect(item.uiState.value).toBe(initialState)

    item.setMoving(true)

    expect(item.uiState.value).not.toBe(initialState)
    expect(item.uiState.value.isMoving).toBe(true)
  })

  it('refreshes merged item config when the Vue prop item changes', () => {
    const gridster = createGridster({ itemChangeCallback: vi.fn(), maxCols: 5, maxRows: 5 })
    gridster.curColWidth = 100
    gridster.curRowHeight = 100
    const original = { x: 0, y: 0, cols: 1, rows: 1 }
    const item = createItem(gridster, original)
    let layoutRequests = 0
    gridster.runtime.calculateLayout$ = {
      next: () => {
        layoutRequests++
      },
    }

    const next = { x: 2, y: 1, cols: 2, rows: 1 }
    item.setItem(next)
    item.checkItemChanges(item.$item(), original)

    expect(item.item()).toBe(next)
    expect(item.$item()).toMatchObject(next)
    expect(next).toMatchObject({ x: 2, y: 1, cols: 2, rows: 1 })
    expect(layoutRequests).toBe(1)
  })

  it('logs Vue item config details when a colliding item cannot be placed directly', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const gridster = createGridster({ disableAutoPositionOnConflict: true })
    const itemA = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const itemB = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })

    gridster.addItemComponent(itemA)
    gridster.addItemComponent(itemB)

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('{"cols":1,"rows":1,"x":0,"y":0}'),
    )

    warn.mockRestore()
  })

  it('handles colliding addItem paths when warnings or auto-position are disabled', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const warningGridster = createGridster({
      disableWarnings: true,
      disableAutoPositionOnConflict: true,
    })
    const warningFirst = createItem(warningGridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const warningSecond = createItem(warningGridster, { x: 0, y: 0, cols: 1, rows: 1 })

    warningGridster.addItemComponent(warningFirst)
    warningGridster.addItemComponent(warningSecond)

    expect(warn).not.toHaveBeenCalled()
    expect(warningSecond.notPlaced).toBe(true)

    const autoGridster = createGridster({
      disableWarnings: true,
      disableAutoPositionOnConflict: false,
      minCols: 3,
      minRows: 1,
      maxCols: 3,
      maxRows: 1,
    })
    const autoFirst = createItem(autoGridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const autoSecond = createItem(autoGridster, { x: 0, y: 0, cols: 1, rows: 1 })

    autoGridster.addItemComponent(autoFirst)
    autoGridster.addItemComponent(autoSecond)

    expect(autoSecond.notPlaced).toBe(false)
    expect(autoSecond.$item()).toMatchObject({ x: 1, y: 0 })

    warn.mockRestore()
  })

  it('clears preview state and emits callbacks when removing the moving item', () => {
    const itemRemovedCallback = vi.fn()
    const gridster = createGridster({ itemRemovedCallback })
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const itemRemoved = vi.fn()
    const previewStyle = vi.spyOn(gridster, 'previewStyle')
    gridster.runtime.grid = [item]
    gridster.movingItem = item.$item()
    gridster.onItemRemoved(itemRemoved)

    gridster.removeItemComponent(item)

    expect(gridster.runtime.grid).toEqual([])
    expect(gridster.movingItem).toBeNull()
    expect(previewStyle).toHaveBeenCalled()
    expect(itemRemovedCallback).toHaveBeenCalledWith(item.item(), item)
    expect(itemRemoved).toHaveBeenCalledWith({ item: item.item(), itemComponent: item })
  })

  it('recomputes grid column style when direction changes', () => {
    let options: GridsterConfig = {
      dirType: DirTypes.RTL,
      useTransformPositioning: true,
    }
    const el = document.createElement('div')
    document.body.appendChild(el)
    const gridster = createGridsterStore(() => options, el)
    gridster.curColWidth = 100
    gridster.curRowHeight = 100
    gridster.gridRows.length = 1

    expect(gridster.modules.gridRenderer.getGridColumnStyle(1)).toMatchObject({
      transform: 'translateX(-100px)',
    })

    options = {
      ...options,
      dirType: DirTypes.LTR,
    }
    gridster.config.refreshOptions()

    expect(gridster.modules.gridRenderer.getGridColumnStyle(1)).toMatchObject({
      transform: 'translateX(100px)',
    })
  })

  it('calls grid lifecycle callbacks with the gridster instance and API in order', () => {
    const events: string[] = []
    const initCallback = vi.fn((gridster: Gridster, api: unknown) => {
      events.push(`init:${api === gridster.runtime.api}`)
    })
    const gridSizeChangedCallback = vi.fn((gridster: Gridster) => {
      events.push(`gridSize:${gridster.columns}x${gridster.rows}`)
    })
    const destroyCallback = vi.fn((gridster: Gridster) => {
      events.push(`destroy:${(gridster as any).destroyed}`)
    })
    const el = document.createElement('div')
    document.body.appendChild(el)
    sizeElement(el, 300, 200)
    const options: GridsterConfig = {
      minCols: 1,
      minRows: 1,
      initCallback,
      gridSizeChangedCallback,
      destroyCallback,
    }
    const gridster = createGridsterStore(() => options, el)

    gridster.init()
    gridster.runtime.grid = [
      createItem(gridster, { x: 2, y: 1, cols: 1, rows: 2 }),
    ]
    gridster.calculateLayout()
    gridster.destroy()

    expect(initCallback).toHaveBeenCalledWith(gridster, gridster.runtime.api)
    expect(gridSizeChangedCallback).toHaveBeenCalledWith(gridster)
    expect(destroyCallback).toHaveBeenCalledWith(gridster)
    expect(events).toEqual([
      'init:true',
      'gridSize:3x3',
      'destroy:true',
    ])
  })

  it('calls item callbacks with the original item and item component', async () => {
    const itemInitCallback = vi.fn()
    const itemResizeCallback = vi.fn()
    const itemChangeCallback = vi.fn()
    const itemRemovedCallback = vi.fn()
    const itemLevelInitCallback = vi.fn()
    const gridster = createGridster({
      margin: 0,
      minCols: 4,
      minRows: 4,
      mobileBreakpoint: 0,
      itemInitCallback,
      itemResizeCallback,
      itemChangeCallback,
      itemRemovedCallback,
    })
    sizeElement(gridster.el, 400, 400)
    const itemConfig = { x: 0, y: 0, cols: 1, rows: 1, id: 1, initCallback: itemLevelInitCallback }
    const item = createItem(gridster, itemConfig)

    gridster.addItemComponent(item)
    await Promise.resolve()

    expect(itemLevelInitCallback).toHaveBeenCalledWith(itemConfig, item)
    expect(itemInitCallback).toHaveBeenCalledWith(itemConfig, item)
    expect(itemResizeCallback).toHaveBeenCalledWith(itemConfig, item)

    item.setItem({ ...itemConfig, x: 1, y: 1, cols: 2, rows: 1 })
    item.checkItemChanges(item.$item(), itemConfig)

    expect(itemChangeCallback).toHaveBeenCalledWith(item.item(), item)

    gridster.removeItemComponent(item)

    expect(itemRemovedCallback).toHaveBeenCalledWith(item.item(), item)
  })

  it('checks grid, item size, area, and aspect-ratio constraints', () => {
    const gridster = createGridster({
      maxCols: 4,
      maxRows: 4,
      minItemCols: 2,
      maxItemCols: 3,
      minItemRows: 2,
      maxItemRows: 3,
      minItemArea: 4,
      maxItemArea: 6,
      itemAspectRatio: 1,
    })

    expect(gridster.checkGridCollision({ x: 0, y: 0, cols: 2, rows: 2 }, true)).toBe(false)
    expect(gridster.checkGridCollision({ x: -1, y: 0, cols: 2, rows: 2 }, true)).toBe(true)
    expect(gridster.checkGridCollision({ x: 3, y: 0, cols: 2, rows: 2 }, true)).toBe(true)
    expect(gridster.checkGridCollision({ x: 0, y: 3, cols: 2, rows: 2 }, true)).toBe(true)
    expect(gridster.checkGridCollision({ x: 0, y: 0, cols: 1, rows: 2 }, true)).toBe(true)
    expect(gridster.checkGridCollision({ x: 0, y: 0, cols: 4, rows: 2 }, true)).toBe(true)
    expect(gridster.checkGridCollision({ x: 0, y: 0, cols: 2, rows: 1 }, true)).toBe(true)
    expect(gridster.checkGridCollision({ x: 0, y: 0, cols: 2, rows: 4 }, true)).toBe(true)
    expect(gridster.checkGridCollision({ x: 0, y: 0, cols: 2, rows: 3 }, true)).toBe(true)
    expect(gridster.checkGridCollision({ x: 0, y: 0, cols: 3, rows: 3 }, true)).toBe(true)
  })

  it('lets item-level constraints override grid-level limits', () => {
    const gridster = createGridster({
      maxCols: 6,
      maxRows: 6,
      minItemCols: 2,
      maxItemCols: 2,
      minItemRows: 2,
      maxItemRows: 2,
      minItemArea: 4,
      maxItemArea: 4,
    })

    expect(gridster.checkGridCollision({
      x: 0,
      y: 0,
      cols: 3,
      rows: 1,
      minItemCols: 3,
      maxItemCols: 3,
      minItemRows: 1,
      maxItemRows: 1,
      minItemArea: 3,
      maxItemArea: 3,
    })).toBe(false)
  })

  it('allows overlapping items on different layers only when multi-layer is enabled', () => {
    const gridster = createGridster({ allowMultiLayer: true, defaultLayerIndex: 0 })
    const bottom = createItem(gridster, { x: 0, y: 0, cols: 2, rows: 2, layerIndex: 0 })
    const top = createItem(gridster, { x: 0, y: 0, cols: 2, rows: 2, layerIndex: 1 })
    const sameLayer = createItem(gridster, { x: 0, y: 0, cols: 2, rows: 2, layerIndex: 0 })
    gridster.runtime.grid = [bottom]

    expect(gridster.checkCollision(top.$item())).toBe(false)
    expect(gridster.checkCollision(sameLayer.$item())).toBe(bottom)

    const singleLayerGridster = createGridster({ allowMultiLayer: false })
    const first = createItem(singleLayerGridster, { x: 0, y: 0, cols: 2, rows: 2, layerIndex: 0 })
    const second = createItem(singleLayerGridster, { x: 0, y: 0, cols: 2, rows: 2, layerIndex: 1 })
    singleLayerGridster.runtime.grid = [first]

    expect(singleLayerGridster.checkCollision(second.$item())).toBe(first)
  })

  it('uses defaultLayerIndex when comparing multi-layer collisions', () => {
    const gridster = createGridster({ allowMultiLayer: true, defaultLayerIndex: 2 })
    const defaultLayer = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const sameAsDefault = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1, layerIndex: 2 })
    const differentLayer = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1, layerIndex: 1 })
    gridster.runtime.grid = [defaultLayer]

    expect(gridster.checkCollision(sameAsDefault.$item())).toBe(defaultLayer)
    expect(gridster.checkCollision(differentLayer.$item())).toBe(false)
  })

  it('finds only same-layer overlapping items in multi-layer mode', () => {
    const gridster = createGridster({ allowMultiLayer: true, defaultLayerIndex: 0 })
    const sameLayerA = createItem(gridster, { x: 0, y: 0, cols: 2, rows: 2, layerIndex: 1 })
    const sameLayerB = createItem(gridster, { x: 1, y: 1, cols: 2, rows: 2, layerIndex: 1 })
    const otherLayer = createItem(gridster, { x: 1, y: 1, cols: 2, rows: 2, layerIndex: 2 })
    const probe = createItem(gridster, { x: 1, y: 1, cols: 1, rows: 1, layerIndex: 1 })
    gridster.runtime.grid = [sameLayerA, sameLayerB, otherLayer]

    expect(gridster.findItemsWithItem(probe.$item())).toEqual([sameLayerA, sameLayerB])
  })

  it('clamps layer imperative APIs and reflects temporary moving z-index', () => {
    const gridster = createGridster({
      allowMultiLayer: true,
      defaultLayerIndex: 1,
      maxLayerIndex: 3,
      baseLayerIndex: 10,
    })
    const stateChange = vi.fn()
    const defaultItem = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const layered = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1, layerIndex: 1 })
    layered.events.stateChange.on(stateChange)

    expect(defaultItem.getLayerIndex()).toBe(1)
    expect(defaultItem.getZIndex()).toBe(11)

    layered.bringToFront(5)
    expect(layered.item().layerIndex).toBe(3)
    expect(layered.$item().layerIndex).toBe(3)
    expect(layered.getZIndex()).toBe(13)

    layered.bringToFront(-1)
    expect(layered.item().layerIndex).toBe(3)

    layered.sendToBack(2)
    expect(layered.item().layerIndex).toBe(1)
    layered.sendToBack(5)
    expect(layered.item().layerIndex).toBe(0)

    layered.sendToBack(-1)
    expect(layered.item().layerIndex).toBe(0)

    layered.isMoving = true
    expect(layered.getZIndex()).toBe(11)
    expect(stateChange).toHaveBeenCalledTimes(3)
  })

  it('sets the host element and toggles window resize listener from options', () => {
    const addListener = vi.spyOn(window, 'addEventListener')
    const removeListener = vi.spyOn(window, 'removeEventListener')
    let options: GridsterConfig = {
      disableWarnings: true,
      disableWindowResize: false,
    }
    const el = document.createElement('div')
    const gridster = createGridsterStore(() => options, el)
    const nextEl = document.createElement('section')

    gridster.setEl(nextEl)
    gridster.applyOptionsEffect()

    expect(gridster.el).toBe(nextEl)
    expect(addListener).toHaveBeenCalledWith('resize', gridster.onResize)

    options = {
      ...options,
      disableWindowResize: true,
    }
    gridster.applyOptionsEffect()

    expect(removeListener).toHaveBeenCalledWith('resize', gridster.onResize)
  })

  it('skips option effects and scheduled layouts after destroy', async () => {
    const gridster = createGridster()
    const calculateLayout = vi.spyOn(gridster, 'calculateLayout')

    ;(gridster as unknown as { destroyed: boolean }).destroyed = true
    gridster.applyOptionsEffect()
    gridster.scheduleLayout()
    await Promise.resolve()

    expect(calculateLayout).not.toHaveBeenCalled()
  })

  it('coalesces scheduled layouts and honors preview bridge updates', async () => {
    const gridster = createGridster()
    const calculateLayout = vi.spyOn(gridster, 'calculateLayout')
    const preview = { previewStyle: vi.fn() }
    const item = { x: 2, y: 2, cols: 1, rows: 1 }
    gridster.movingItem = item
    gridster.setPreviewBridge(preview)
    const compactItem = vi.spyOn(gridster.modules.compact, 'checkCompactItem').mockImplementation(() => {})

    gridster.previewStyle(true)
    gridster.scheduleLayout()
    gridster.scheduleLayout()
    await Promise.resolve()

    expect(compactItem).toHaveBeenCalledWith(item)
    expect(preview.previewStyle).toHaveBeenCalledWith(item)
    expect(calculateLayout).toHaveBeenCalledTimes(1)

    gridster.movingItem = null
    gridster.previewStyle()

    expect(preview.previewStyle).toHaveBeenCalledWith(null)
  })

  it('resizes only when the host has width and clears explicit grid size styles', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    sizeElement(el, 300, 200)
    const gridster = createGridsterStore({ setGridSize: true, gridType: GridType.Fit, disableWarnings: true }, el)
    const calculateLayout = vi.spyOn(gridster, 'calculateLayout')
    const setGridSize = vi.spyOn(gridster, 'setGridSize')

    gridster.onResize()

    expect(gridster.render.state.value.style.width).toBe('')
    expect(gridster.render.state.value.style.height).toBe('')
    expect(setGridSize).toHaveBeenCalled()
    expect(calculateLayout).toHaveBeenCalled()

    Object.defineProperty(el, 'clientWidth', { configurable: true, value: 0 })
    calculateLayout.mockClear()
    gridster.onResize()

    expect(calculateLayout).not.toHaveBeenCalled()
  })

  it('updates display-grid classes for drag, mobile, and none modes', () => {
    const gridster = createGridster({ displayGrid: 'onDrag&Resize', minCols: 2, minRows: 2 })
    gridster.curWidth = 200
    gridster.curHeight = 200
    gridster.curColWidth = 100
    gridster.curRowHeight = 100
    gridster.columns = 2
    gridster.rows = 2

    gridster.dragInProgress = true
    gridster.updateGrid()
    expect(gridster.render.state.value.classMap['display-grid']).toBe(true)

    gridster.dragInProgress = false
    gridster.updateGrid()
    expect(gridster.render.state.value.classMap['display-grid']).toBe(false)

    gridster.config.setOptionsSource({ ...gridster.config.options(), displayGrid: 'always' })
    gridster.mobile = true
    gridster.updateGrid()
    expect(gridster.render.state.value.classMap['display-grid']).toBe(false)

    gridster.mobile = false
    gridster.config.setOptionsSource({ ...gridster.config.options(), displayGrid: 'none' })
    gridster.updateGrid()
    expect(gridster.render.state.value.classMap['display-grid']).toBe(false)
  })

  it('calculates layout with mobile grid size and without outer margins', () => {
    const gridster = createGridster({
      setGridSize: true,
      outerMargin: false,
      margin: 10,
      minCols: 2,
      minRows: 2,
    })
    sizeElement(gridster.el, 200, 200)
    gridster.curWidth = 200
    gridster.curHeight = 200
    gridster.columns = 2
    gridster.rows = 2
    gridster.mobile = true

    gridster.calculateLayout()

    expect(gridster.render.state.value.classMap.gridSize).toBe(true)
    expect(gridster.render.state.value.style).toMatchObject({
      'padding-left': '0px',
      'padding-right': '0px',
      'padding-top': '0px',
      'padding-bottom': '0px',
    })
    expect(gridster.render.state.value.style.width).toBeUndefined()
    expect(gridster.render.state.value.style.height).toBeUndefined()
  })

  it('detects mobile breakpoints and toggles the mobile class in both directions', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    sizeElement(el, 300, 200)
    const gridster = createGridsterStore({ mobileBreakpoint: 400, useBodyForBreakpoint: false, disableWarnings: true }, el)
    gridster.curWidth = 300

    gridster.setGridDimensions()

    expect(gridster.mobile).toBe(true)
    expect(gridster.render.state.value.classMap.mobile).toBe(true)

    gridster.curWidth = 500
    Object.defineProperty(el, 'clientWidth', { configurable: true, value: 500 })
    gridster.setGridDimensions()

    expect(gridster.mobile).toBe(false)
    expect(gridster.render.state.value.classMap.mobile).toBe(false)

    Object.defineProperty(document.body, 'clientWidth', { configurable: true, value: 350 })
    const bodyGridster = createGridster({ mobileBreakpoint: 400, useBodyForBreakpoint: true })

    expect(bodyGridster.checkIfMobile()).toBe(true)
  })

  it('adds default dimensions and auto-positions items with missing coordinates', () => {
    const itemChangeCallback = vi.fn()
    const gridster = createGridster({
      defaultItemCols: 2,
      defaultItemRows: 2,
      itemChangeCallback,
      minCols: 4,
      minRows: 4,
      maxCols: 4,
      maxRows: 4,
    })
    const item = createItem(gridster, { x: -1, y: -1, cols: undefined as never, rows: undefined as never })

    gridster.addItemComponent(item)

    expect(item.item()).toMatchObject({ x: 0, y: 0, cols: 2, rows: 2 })
    expect(item.notPlaced).toBe(false)
    expect(itemChangeCallback).toHaveBeenCalled()
  })

  it('marks an item as not placed when auto-position cannot find room', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const gridster = createGridster({
      minCols: 1,
      minRows: 1,
      maxCols: 1,
      maxRows: 1,
      disableWarnings: false,
    })
    gridster.columns = 1
    gridster.rows = 1
    gridster.runtime.grid = [createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })]
    const item = createItem(gridster, { x: -1, y: -1, cols: 1, rows: 1 })

    gridster.autoPositionItem(item)

    expect(item.notPlaced).toBe(true)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Can\'t be placed in the bounds'))
    warn.mockRestore()
  })

  it('uses validation callbacks and swapping collision helpers', () => {
    const itemValidateCallback = vi.fn((item: GridsterItemConfig) => item.x !== 2)
    const gridster = createGridster({ itemValidateCallback, maxCols: 4, maxRows: 4 })
    const first = createItem(gridster, { x: 0, y: 0, cols: 2, rows: 2 })
    const second = createItem(gridster, { x: 2, y: 0, cols: 2, rows: 2 })
    gridster.runtime.grid = [first, second]

    expect(gridster.checkCollision({ x: 2, y: 2, cols: 1, rows: 1 })).toBe(true)
    expect(gridster.checkCollisionForSwaping({ x: 2, y: 2, cols: 1, rows: 1 })).toBe(true)
    expect(gridster.checkCollisionForSwaping({ x: 2, y: 0, cols: 2, rows: 2 })).toBe(true)
    expect(gridster.getItemComponent(first.item())).toBe(first)
    expect(gridster.findItemWithItemForSwapping({ x: 5, y: 5, cols: 1, rows: 1 })).toBe(false)
  })

  it('finds first and last possible positions across current grid bounds', () => {
    const gridster = createGridster({ minCols: 2, minRows: 2, maxCols: 4, maxRows: 4 })
    gridster.columns = 2
    gridster.rows = 2
    gridster.runtime.grid = [
      createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 }),
      createItem(gridster, { x: 1, y: 1, cols: 1, rows: 1 }),
    ]

    expect(gridster.getFirstPossiblePosition({ x: -1, y: -1, cols: -1, rows: -1 })).toMatchObject({ x: 1, y: 0, cols: 1, rows: 1 })
    expect(gridster.getLastPossiblePosition({ x: 0, y: 0, cols: 1, rows: 1 })).toMatchObject({ x: 0, y: 2 })
  })
})
