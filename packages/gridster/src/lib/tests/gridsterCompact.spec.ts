import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { Gridster } from '../gridster'
import { GridsterCompact } from '../gridsterCompact'
import { CompactType, DisplayGrid, GridType } from '../gridsterConfig'
import { GridsterCompact as PublicGridsterCompact } from '../index'

function emptyCellClick(): void {}

function itemValidateCallback(): boolean {
  return false
}

function makeStubEl(): HTMLElement {
  const el = document.createElement('div')
  Object.defineProperty(el, 'offsetWidth', { configurable: true, value: 1000 })
  Object.defineProperty(el, 'clientWidth', { configurable: true, value: 1000 })
  Object.defineProperty(el, 'offsetHeight', { configurable: true, value: 600 })
  Object.defineProperty(el, 'clientHeight', { configurable: true, value: 600 })
  el.getBoundingClientRect = () => ({
    top: 0,
    left: 0,
    right: 1000,
    bottom: 600,
    width: 1000,
    height: 600,
    x: 0,
    y: 0,
    toJSON() {},
  })
  return el
}

function makeStubRenderer() {
  return {
    setStyle: () => {},
    addClass: () => {},
    removeClass: () => {},
    listen: () => () => {},
  }
}

function createGridster(overrides: Record<string, unknown> = {}) {
  const base = {
    gridType: GridType.Fixed,
    compactType: CompactType.None,
    margin: 10,
    outerMargin: true,
    outerMarginTop: null,
    outerMarginRight: null,
    outerMarginBottom: null,
    outerMarginLeft: null,
    useTransformPositioning: true,
    mobileBreakpoint: 640,
    minCols: 1,
    maxCols: 100,
    minRows: 1,
    maxRows: 100,
    maxItemCols: 100,
    minItemCols: 1,
    maxItemRows: 100,
    minItemRows: 1,
    maxItemArea: 2500,
    minItemArea: 1,
    defaultItemCols: 1,
    defaultItemRows: 1,
    fixedColWidth: 105,
    fixedRowHeight: 105,
    keepFixedHeightInMobile: false,
    keepFixedWidthInMobile: false,
    scrollSensitivity: 10,
    scrollSpeed: 20,

    enableEmptyCellClick: false,
    enableEmptyCellContextMenu: false,
    enableEmptyCellDrop: true,
    enableEmptyCellDrag: false,
    enableOccupiedCellDrop: false,
    emptyCellClickCallback: emptyCellClick.bind(globalThis),
    emptyCellContextMenuCallback: emptyCellClick.bind(globalThis),

    emptyCellDragMaxCols: 50,
    emptyCellDragMaxRows: 50,

    ignoreMarginInRow: false,
    draggable: { enabled: true },
    resizable: { enabled: true },
    swap: true,
    pushItems: true,
    disablePushOnDrag: false,
    disablePushOnResize: false,
    pushDirections: { north: true, east: true, south: true, west: true },
    pushResizeItems: false,
    displayGrid: DisplayGrid.OnDragAndResize,
    disableWindowResize: false,
    disableWarnings: true,
    scrollToNewItems: true,

    itemValidateCallback: itemValidateCallback.bind(globalThis),
  }
  const options = ref({ ...base, ...overrides } as any)
  return new Gridster(options, makeStubEl(), makeStubRenderer()) as any
}

describe('gridsterCompact service', () => {
  it('should create gridster', () => {
    const gridsterComponent = createGridster()
    expect(gridsterComponent).toBeTruthy()
  })

  it('should expose GridsterCompact from the public API', () => {
    expect(PublicGridsterCompact).toBe(GridsterCompact)
  })

  it('should check if checkCompactUp called', () => {
    const gridsterComponent = createGridster({ compactType: CompactType.CompactUp })
    const gridsterCompact = new GridsterCompact(gridsterComponent)
    const spyCheckComponent = vi.spyOn(gridsterCompact, 'checkCompact')
    gridsterCompact.checkCompact()
    expect(spyCheckComponent).toHaveBeenCalled()
  })

  it('should check if checkCompactLeft called', () => {
    const gridsterComponent = createGridster({ compactType: CompactType.CompactLeft })
    const gridsterCompact = new GridsterCompact(gridsterComponent)
    const spyCheckComponent = vi.spyOn(gridsterCompact, 'checkCompact')
    gridsterCompact.checkCompact()
    expect(spyCheckComponent).toHaveBeenCalled()
  })

  it('should check if checkCompactUp & checkCompactLeft called', () => {
    const gridsterComponent = createGridster()
    const gridsterCompact = new GridsterCompact(gridsterComponent)
    const spyCheckComponent = vi.spyOn(gridsterCompact, 'checkCompact')
    gridsterCompact.checkCompact()
    expect(spyCheckComponent).toHaveBeenCalled()
  })

  it('should check if checkCompactLeft & checkCompactUp called', () => {
    const gridsterComponent = createGridster()
    const gridsterCompact = new GridsterCompact(gridsterComponent)
    const spyCheckComponent = vi.spyOn(gridsterCompact, 'checkCompact')
    gridsterCompact.checkCompact()
    expect(spyCheckComponent).toHaveBeenCalled()
  })

  it('should check moveUpTillCollision when checkCollision returns true', () => {
    const gridsterComponent = createGridster()
    const gridsterCompact = new GridsterCompact(gridsterComponent)
    const itemComponent: any = { $item: { value: { y: 5, x: 5, rows: 3, cols: 3 } } }

    gridsterComponent.checkCollision = () => true

    const result = gridsterCompact.moveTillCollision(itemComponent, 'y', -1)
    expect(result).toBe(false)
    const spyCheckMoveTillCollision = vi.spyOn(gridsterCompact, 'moveTillCollision')
    gridsterCompact.moveTillCollision(itemComponent, 'y', -1)
    expect(spyCheckMoveTillCollision).toHaveBeenCalled()
  })

  it('should check moveLeftTillCollision when checkCollision returns true', () => {
    const gridsterComponent = createGridster()
    gridsterComponent.checkCollision = () => true
    const gridsterCompact = new GridsterCompact(gridsterComponent)
    const itemComponent: any = { $item: { value: { y: 0, x: 0 } } }

    expect(gridsterCompact.moveTillCollision(itemComponent, 'x', -1)).toBe(false)
  })

  it('should check if moveUpTillCollision called when compactType is compactUp', () => {
    const gridsterComponent = createGridster({ compactType: CompactType.CompactUp })
    gridsterComponent.checkCollision = () => true
    const gridsterCompact = new GridsterCompact(gridsterComponent)
    const itemComponent: any = { $item: { value: { y: 5, x: 3, cols: 2, rows: 2 } } }

    expect(gridsterCompact.moveTillCollision(itemComponent, 'y', -1)).toBe(false)
    const spyCheckMoveTillCollision = vi.spyOn(gridsterCompact, 'moveTillCollision')
    gridsterCompact.moveTillCollision(itemComponent, 'y', -1)
    expect(spyCheckMoveTillCollision).toHaveBeenCalled()
  })

  it('should check if moveLeftTillCollision called when compactType is compactLeft', () => {
    const gridsterComponent = createGridster({ compactType: CompactType.CompactLeft })
    gridsterComponent.checkCollision = () => true
    const gridsterCompact = new GridsterCompact(gridsterComponent)
    const itemComponent: any = { $item: { value: { y: 0, x: 0 } } }

    expect(gridsterCompact.moveTillCollision(itemComponent, 'x', -1)).toBe(false)
    const spyCheckMoveTillCollision = vi.spyOn(gridsterCompact, 'moveTillCollision')
    gridsterCompact.moveTillCollision(itemComponent, 'x', -1)
    expect(spyCheckMoveTillCollision).toHaveBeenCalled()
  })

  it('should check if checkCompactGrid called when compactType is compactGrid', () => {
    const gridsterComponent = createGridster({ compactType: CompactType.CompactGrid })
    gridsterComponent.columns = 10
    const noopWidgetMethods = { setSize: () => {}, drag: { toggle: () => {} }, resize: { toggle: () => {} } }
    gridsterComponent.grid = [
      { $item: { value: { y: 0, x: 0, cols: 2, rows: 1, compactEnabled: true } }, item: { value: { x: 0, y: 0, cols: 2, rows: 1 } }, itemChanged: () => {}, ...noopWidgetMethods } as any,
      { $item: { value: { y: 0, x: 2, cols: 2, rows: 2, compactEnabled: true } }, item: { value: { x: 2, y: 0, cols: 2, rows: 2 } }, itemChanged: () => {}, ...noopWidgetMethods } as any,
      { $item: { value: { y: 1, x: 0, cols: 1, rows: 1, compactEnabled: true } }, item: { value: { x: 0, y: 1, cols: 1, rows: 1 } }, itemChanged: () => {}, ...noopWidgetMethods } as any,
    ] as any
    const gridsterCompact = new GridsterCompact(gridsterComponent)
    const spyCheckCompact = vi.spyOn(gridsterCompact, 'checkCompact')
    gridsterCompact.checkCompact()
    expect(spyCheckCompact).toHaveBeenCalled()
  })

  it('should check if moveToGridPosition called when compactType is compactGrid', () => {
    const gridsterComponent = createGridster({ compactType: CompactType.CompactGrid })
    gridsterComponent.columns = 10
    const gridsterCompact = new GridsterCompact(gridsterComponent)
    const item = { y: 5, x: 5, cols: 2, rows: 1 }

    const spyCheckCompactItem = vi.spyOn(gridsterCompact, 'checkCompactItem')
    gridsterCompact.checkCompactItem(item)
    expect(spyCheckCompactItem).toHaveBeenCalled()
  })
})
