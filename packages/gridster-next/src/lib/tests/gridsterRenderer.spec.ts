import { describe, expect, it, vi } from 'vitest'
import { Gridster } from '../core/gridster'
import { DirTypes, GridType } from '../core/gridsterConfig'
import { GridsterRenderer } from '../core/gridsterRenderer'

function createGridster(options = {}) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const renderer = {
    addClass: vi.fn(),
    removeClass: vi.fn(),
    setStyle: vi.fn(),
    listen: vi.fn(() => vi.fn()),
  }
  const gridster = new Gridster(
    {
      disableWarnings: true,
      margin: 10,
      minCols: 4,
      minRows: 3,
      maxCols: 10,
      maxRows: 10,
      ...options,
    },
    el,
    renderer,
  )
  gridster.curWidth = 400
  gridster.curHeight = 300
  gridster.curColWidth = 100
  gridster.curRowHeight = 50
  gridster.columns = 4
  gridster.rows = 3
  gridster.gridColumns.length = 4
  gridster.gridRows.length = 3
  return { gridster, renderer, el }
}

describe('gridsterRenderer service', () => {
  it('updates mobile item size with fixed dimensions and clears transform positioning', () => {
    const { gridster, renderer } = createGridster({
      keepFixedHeightInMobile: true,
      keepFixedWidthInMobile: true,
      fixedRowHeight: 30,
      fixedColWidth: 80,
      useTransformPositioning: true,
    })
    gridster.mobile = true
    const el = document.createElement('div')

    gridster.gridRenderer.updateItem(el, { x: 0, y: 0, cols: 2, rows: 3 }, renderer)

    expect(renderer.setStyle).toHaveBeenCalledWith(el, 'transform', '')
    expect(renderer.setStyle).toHaveBeenCalledWith(el, 'height', '110px')
    expect(renderer.setStyle).toHaveBeenCalledWith(el, 'width', '80px')
    expect(renderer.setStyle).toHaveBeenCalledWith(el, 'margin-bottom', '10px')
  })

  it('updates mobile item size proportionally when fixed mobile size is disabled', () => {
    const { gridster, renderer } = createGridster({
      keepFixedHeightInMobile: false,
      keepFixedWidthInMobile: false,
      useTransformPositioning: false,
    })
    gridster.mobile = true
    gridster.curWidth = 240
    const el = document.createElement('div')

    gridster.gridRenderer.updateItem(el, { x: 0, y: 0, cols: 2, rows: 1 }, renderer)

    expect(renderer.setStyle).toHaveBeenCalledWith(el, 'top', '')
    expect(renderer.setStyle).toHaveBeenCalledWith(el, 'left', '')
    expect(renderer.setStyle).toHaveBeenCalledWith(el, 'height', '120px')
    expect(renderer.setStyle).toHaveBeenCalledWith(el, 'width', '')
  })

  it('applies outer margins and RTL non-transform item positioning', () => {
    const { gridster, renderer } = createGridster({
      outerMargin: true,
      outerMarginLeft: 15,
      outerMarginTop: 20,
      outerMarginRight: 25,
      outerMarginBottom: 30,
      dirType: DirTypes.RTL,
      useTransformPositioning: false,
    })
    const el = document.createElement('div')

    gridster.gridRenderer.updateItem(el, { x: 2, y: 2, cols: 2, rows: 1 }, renderer)

    expect(renderer.setStyle).toHaveBeenCalledWith(el, 'left', '-185px')
    expect(renderer.setStyle).toHaveBeenCalledWith(el, 'top', '120px')
    expect(renderer.setStyle).toHaveBeenCalledWith(el, 'width', '190px')
    expect(renderer.setStyle).toHaveBeenCalledWith(el, 'height', '40px')
    expect(renderer.setStyle).toHaveBeenCalledWith(el, 'margin-bottom', '30px')
    expect(renderer.setStyle).toHaveBeenCalledWith(el, 'margin-left', '25px')
  })

  it('updates gridster classes and fixed dimensions for each grid type', () => {
    const cases: Array<[GridType, Partial<{ col: number, row: number, add: string, remove: string[] }>, object]> = [
      [GridType.ScrollVertical, { row: 150, add: GridType.ScrollVertical, remove: [GridType.Fit, GridType.ScrollHorizontal, GridType.Fixed] }, { rowHeightRatio: 1.5 }],
      [GridType.ScrollHorizontal, { col: 75, add: GridType.ScrollHorizontal, remove: [GridType.Fit, GridType.ScrollVertical, GridType.Fixed] }, { rowHeightRatio: 0.5 }],
      [GridType.Fixed, { col: 90, row: 50, add: GridType.Fixed, remove: [GridType.Fit, GridType.ScrollVertical, GridType.ScrollHorizontal] }, { fixedColWidth: 80, fixedRowHeight: 40 }],
      [GridType.VerticalFixed, { row: 50, add: GridType.ScrollVertical, remove: [GridType.Fit, GridType.ScrollHorizontal, GridType.Fixed] }, { fixedRowHeight: 40 }],
      [GridType.HorizontalFixed, { col: 90, add: GridType.ScrollHorizontal, remove: [GridType.Fit, GridType.ScrollVertical, GridType.Fixed] }, { fixedColWidth: 80 }],
    ]

    cases.forEach(([gridType, expected, extra]) => {
      const { gridster, renderer, el } = createGridster({ gridType, ...extra })

      gridster.gridRenderer.updateGridster()

      if (expected.col !== undefined) {
        expect(gridster.curColWidth).toBe(expected.col)
      }
      if (expected.row !== undefined) {
        expect(gridster.curRowHeight).toBe(expected.row)
      }
      expect(renderer.addClass).toHaveBeenCalledWith(el, expected.add)
      expected.remove?.forEach(className => expect(renderer.removeClass).toHaveBeenCalledWith(el, className))
    })
  })

  it('removes grid type class in mobile or explicit setGridSize mode', () => {
    const mobile = createGridster({ gridType: GridType.Fixed })
    mobile.gridster.mobile = true

    mobile.gridster.gridRenderer.updateGridster()

    expect(mobile.renderer.removeClass).toHaveBeenCalledWith(mobile.el, GridType.Fixed)

    const fixedSize = createGridster({ gridType: GridType.ScrollVertical, setGridSize: true })

    fixedSize.gridster.gridRenderer.updateGridster()

    expect(fixedSize.renderer.removeClass).toHaveBeenCalledWith(fixedSize.el, GridType.ScrollVertical)
  })

  it('caches grid row and column styles until inputs change', () => {
    const { gridster } = createGridster({
      outerMargin: true,
      outerMarginLeft: 15,
      outerMarginTop: 20,
      useTransformPositioning: false,
    })

    const firstColumn = gridster.gridRenderer.getGridColumnStyle(1)
    const secondColumn = gridster.gridRenderer.getGridColumnStyle(1)
    const firstRow = gridster.gridRenderer.getGridRowStyle(1)
    const secondRow = gridster.gridRenderer.getGridRowStyle(1)

    expect(secondColumn).toBe(firstColumn)
    expect(secondRow).toBe(firstRow)
    expect(firstColumn).toMatchObject({ left: '115px', width: '90px', height: '140px' })
    expect(firstRow).toMatchObject({ top: '70px', width: '410px', height: '40px' })

    gridster.curColWidth = 120

    expect(gridster.gridRenderer.getGridColumnStyle(1)).not.toBe(firstColumn)
  })

  it('sets and clears cell positions for transform and non-transform renderers', () => {
    const transformed = createGridster({ useTransformPositioning: true, dirType: DirTypes.RTL })
    const el = document.createElement('div')

    transformed.gridster.gridRenderer.setCellPosition(transformed.renderer, el, 30, 40)
    transformed.gridster.gridRenderer.clearCellPosition(transformed.renderer, el)

    expect(transformed.renderer.setStyle).toHaveBeenCalledWith(el, 'transform', 'translate3d(-30px, 40px, 0)')
    expect(transformed.renderer.setStyle).toHaveBeenCalledWith(el, 'transform', '')

    const plain = createGridster({ useTransformPositioning: false, outerMargin: false })
    const plainEl = document.createElement('div')

    plain.gridster.gridRenderer.setCellPosition(plain.renderer, plainEl, 30, 40)
    plain.gridster.gridRenderer.clearCellPosition(plain.renderer, plainEl)

    expect(plain.renderer.setStyle).toHaveBeenCalledWith(plainEl, 'left', '30px')
    expect(plain.renderer.setStyle).toHaveBeenCalledWith(plainEl, 'top', '40px')
    expect(plain.renderer.setStyle).toHaveBeenCalledWith(plainEl, 'left', '')
    expect(plain.renderer.setStyle).toHaveBeenCalledWith(plainEl, 'top', '')
  })

  it('returns zero margins when outer margins are disabled', () => {
    const renderer = new GridsterRenderer(createGridster({ outerMargin: false }).gridster)

    expect(renderer.getLeftMargin()).toBe(0)
    expect(renderer.getTopMargin()).toBe(0)
  })
})
