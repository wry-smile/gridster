import type { Gridster } from '../composables/store/createGridster'
import type { GridsterConfig } from '../config/gridsterConfig'
import type { GridsterItemConfig } from '../types/gridsterItemConfig'
import { describe, expect, it, vi } from 'vitest'
import { createGridsterPush } from '../composables/interaction/createGridsterPush'
import { createGridsterPushResize } from '../composables/interaction/createGridsterPushResize'
import { createGridsterItem } from '../composables/items/createGridsterItem'
import { createGridster as createGridsterStore } from '../composables/store/createGridster'
import { DirTypes, GridType } from '../config/gridsterConfig'

function createGridster(options: GridsterConfig = {}) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  Object.defineProperties(el, {
    offsetLeft: { configurable: true, value: 0 },
    offsetTop: { configurable: true, value: 0 },
    offsetWidth: { configurable: true, value: 500 },
    offsetHeight: { configurable: true, value: 400 },
    clientWidth: { configurable: true, value: 500 },
    clientHeight: { configurable: true, value: 400 },
    scrollWidth: { configurable: true, value: 500 },
    scrollHeight: { configurable: true, value: 400 },
    scrollLeft: { configurable: true, writable: true, value: 0 },
    scrollTop: { configurable: true, writable: true, value: 0 },
  })
  el.getBoundingClientRect = () => ({
    x: 50,
    y: 20,
    left: 50,
    top: 20,
    right: 550,
    bottom: 420,
    width: 500,
    height: 400,
    toJSON: () => ({}),
  })
  const gridster = createGridsterStore(
    {
      disableWarnings: true,
      maxCols: 10,
      maxRows: 10,
      minCols: 5,
      minRows: 4,
      margin: 10,
      ...options,
    },
    el,
  )
  gridster.curColWidth = 100
  gridster.curRowHeight = 80
  gridster.columns = 5
  gridster.rows = 4
  gridster.gridColumns = Array.from({ length: 5 })
  gridster.gridRows = Array.from({ length: 4 })
  return gridster
}

function createItem(gridster: Gridster, item: GridsterItemConfig) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  el.getBoundingClientRect = () => ({
    x: 50,
    y: 20,
    left: 50,
    top: 20,
    right: 150,
    bottom: 100,
    width: 100,
    height: 80,
    toJSON: () => ({}),
  })
  return createGridsterItem({
    item,
    gridster,
    el,
  })
}

function mouseEvent(type: string, clientX: number, clientY: number): MouseEvent {
  return {
    type,
    clientX,
    clientY,
    which: 1,
    buttons: 1,
    stopPropagation: vi.fn(),
    preventDefault: vi.fn(),
  } as unknown as MouseEvent
}

describe('coordinate conversion matrix', () => {
  it('applies outer margins to non-transform grid and item positions', () => {
    const gridster = createGridster({
      useTransformPositioning: false,
      outerMargin: true,
      outerMarginLeft: 24,
      outerMarginTop: 18,
      margin: 10,
    })
    const item = createItem(gridster, { x: 2, y: 1, cols: 2, rows: 1 })

    item.setSize()

    expect(gridster.modules.gridRenderer.getGridColumnStyle(2)).toMatchObject({ left: '224px', width: '90px' })
    expect(gridster.modules.gridRenderer.getGridRowStyle(1)).toMatchObject({ top: '98px', height: '70px' })
    expect(item.style).toMatchObject({
      left: '224px',
      top: '98px',
      width: '190px',
      height: '70px',
    })
  })

  it('removes outer-margin offsets from empty-cell pointer coordinates', () => {
    const gridster = createGridster({
      outerMargin: true,
      outerMarginLeft: 20,
      outerMarginTop: 12,
      margin: 10,
      defaultItemCols: 1,
      defaultItemRows: 1,
    })

    const item = gridster.modules.emptyCell.getValidItemFromEvent(mouseEvent('click', 50 + 20 + 2 * 100 + 40, 20 + 12 + 1 * 80 + 30))

    expect(item).toMatchObject({ x: 2, y: 1, cols: 1, rows: 1 })
  })

  it('uses scale when converting empty-cell client coordinates', () => {
    const gridster = createGridster({
      scale: 2,
      outerMargin: false,
      defaultItemCols: 1,
      defaultItemRows: 1,
    })

    const item = gridster.modules.emptyCell.getValidItemFromEvent(mouseEvent('click', 50 + 2 * 2 * 100 + 20, 20 + 2 * 1 * 80 + 20))

    expect(item).toMatchObject({ x: 2, y: 1, cols: 1, rows: 1 })
  })

  it('mirrors horizontal transforms in RTL while keeping vertical coordinates unchanged', () => {
    const gridster = createGridster({ dirType: DirTypes.RTL, useTransformPositioning: true })
    const item = createItem(gridster, { x: 2, y: 1, cols: 1, rows: 1 })

    item.setSize()

    expect(gridster.modules.gridRenderer.getGridColumnStyle(2)).toMatchObject({ transform: 'translateX(-200px)' })
    expect(gridster.modules.gridRenderer.getGridRowStyle(1)).toMatchObject({ transform: 'translateY(80px)' })
    expect(item.style.transform).toBe('translate3d(-200px, 80px, 0)')
  })

  it('uses scale for draggable movement in LTR and RTL coordinate paths', () => {
    const ltr = createGridster({ scale: 2, dirType: DirTypes.LTR, draggable: { enabled: true } })
    const ltrItem = createItem(ltr, { x: 0, y: 0, cols: 1, rows: 1 })
    ltrItem.left = 0
    ltrItem.top = 0
    ltrItem.width = 90
    ltrItem.height = 70
    ltrItem.drag.margin = 0
    ltrItem.drag.offsetLeft = 0
    ltrItem.drag.offsetTop = 0
    ltrItem.drag.diffLeft = 10
    ltrItem.drag.diffTop = 10
    ltrItem.drag.originalClientX = 10
    ltrItem.drag.originalClientY = 10

    ltrItem.drag.calculateItemPositionWithScale(mouseEvent('mousemove', 210, 170), 2)

    expect(ltrItem.drag.left).toBe(100)
    expect(ltrItem.drag.top).toBe(80)

    const rtl = createGridster({ scale: 2, dirType: DirTypes.RTL, draggable: { enabled: true } })
    const rtlItem = createItem(rtl, { x: 0, y: 0, cols: 1, rows: 1 })
    rtlItem.drag.diffLeft = 10
    rtlItem.drag.diffTop = 10
    rtlItem.drag.originalClientX = 10
    rtlItem.drag.originalClientY = 10

    rtlItem.drag.calculateItemPositionWithScale(mouseEvent('mousemove', 210, 170), 2)

    expect(rtlItem.drag.left).toBe(600)
    expect(rtlItem.drag.top).toBe(80)
  })

  it('uses scale when resize drag events are mapped to handle coordinates', () => {
    const gridster = createGridster({
      scale: 2,
      margin: 0,
      resizable: { enabled: true },
      maxCols: 10,
      maxRows: 10,
    })
    const item = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [item]
    gridster.dragInProgress = true
    item.resize.push = createGridsterPush(item)
    item.resize.pushResize = createGridsterPushResize(item)
    ;(item.resize as any).directionFunction = (event: MouseEvent) => {
      item.resize.right = event.clientX
      item.$item().cols = gridster.pixelsToPositionX(event.clientX, Math.ceil)
    }
    item.resize.originalClientX = 100
    item.resize.originalClientY = 40

    item.resize.dragMove(mouseEvent('mousemove', 300, 40))

    expect(item.resize.right).toBe(200)
    expect(item.$item().cols).toBe(2)
  })

  it('derives fixed grid cell size with and without ignoreMarginInRow', () => {
    const withMargin = createGridster({
      gridType: GridType.Fixed,
      fixedColWidth: 70,
      fixedRowHeight: 30,
      margin: 8,
      ignoreMarginInRow: false,
    })
    withMargin.modules.gridRenderer.updateGridster()

    expect(withMargin.curColWidth).toBe(78)
    expect(withMargin.curRowHeight).toBe(38)

    const ignoredMargin = createGridster({
      gridType: GridType.Fixed,
      fixedColWidth: 70,
      fixedRowHeight: 30,
      margin: 8,
      ignoreMarginInRow: true,
    })
    ignoredMargin.modules.gridRenderer.updateGridster()

    expect(ignoredMargin.curColWidth).toBe(70)
    expect(ignoredMargin.curRowHeight).toBe(30)
  })
})
