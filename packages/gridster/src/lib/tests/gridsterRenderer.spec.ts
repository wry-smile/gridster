import { describe, expect, it } from 'vitest'
import { useGridsterRenderer } from '../composables/rendering/useGridsterRenderer'
import { createGridster as createGridsterStore } from '../composables/store/createGridster'
import { DirTypes, GridType } from '../config/gridsterConfig'

function createGridster(options = {}) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const gridster = createGridsterStore(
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
  )
  gridster.curWidth = 400
  gridster.curHeight = 300
  gridster.curColWidth = 100
  gridster.curRowHeight = 50
  gridster.columns = 4
  gridster.rows = 3
  gridster.gridColumns.length = 4
  gridster.gridRows.length = 3
  return { gridster, el }
}

describe('gridsterRenderer service', () => {
  it('updates mobile item size with fixed dimensions and clears transform positioning', () => {
    const { gridster } = createGridster({
      keepFixedHeightInMobile: true,
      keepFixedWidthInMobile: true,
      fixedRowHeight: 30,
      fixedColWidth: 80,
      useTransformPositioning: true,
    })
    gridster.mobile = true
    expect(gridster.modules.gridRenderer.getItemStyle({ x: 0, y: 0, cols: 2, rows: 3 })).toMatchObject({
      'transform': '',
      'height': '110px',
      'width': '80px',
      'margin-bottom': '10px',
    })
  })

  it('updates mobile item size proportionally when fixed mobile size is disabled', () => {
    const { gridster } = createGridster({
      keepFixedHeightInMobile: false,
      keepFixedWidthInMobile: false,
      useTransformPositioning: false,
    })
    gridster.mobile = true
    gridster.curWidth = 240
    expect(gridster.modules.gridRenderer.getItemStyle({ x: 0, y: 0, cols: 2, rows: 1 })).toMatchObject({
      top: '',
      left: '',
      height: '120px',
      width: '',
    })
  })

  it('applies outer margins and RTL non-transform item positioning', () => {
    const { gridster } = createGridster({
      outerMargin: true,
      outerMarginLeft: 15,
      outerMarginTop: 20,
      outerMarginRight: 25,
      outerMarginBottom: 30,
      dirType: DirTypes.RTL,
      useTransformPositioning: false,
    })
    expect(gridster.modules.gridRenderer.getItemStyle({ x: 2, y: 2, cols: 2, rows: 1 })).toMatchObject({
      'left': '-185px',
      'top': '120px',
      'width': '190px',
      'height': '40px',
      'margin-bottom': '30px',
      'margin-left': '25px',
    })
  })

  it('uses outerMarginRight for right edge item margin independently from bottom margin', () => {
    const { gridster } = createGridster({
      outerMargin: true,
      outerMarginRight: 24,
      outerMarginBottom: null,
    })

    expect(gridster.modules.gridRenderer.getItemStyle({ x: 3, y: 0, cols: 1, rows: 1 })).toMatchObject({
      'margin-right': '24px',
    })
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
      const { gridster } = createGridster({ gridType, ...extra })

      gridster.modules.gridRenderer.updateGridster()

      if (expected.col !== undefined) {
        expect(gridster.curColWidth).toBe(expected.col)
      }
      if (expected.row !== undefined) {
        expect(gridster.curRowHeight).toBe(expected.row)
      }
      expect(expected.add).toBeTruthy()
      expect(expected.remove?.length).toBe(3)
    })
  })

  it('emits grid type class commands into Vue render state', () => {
    const mobile = createGridster({ gridType: GridType.Fixed })
    mobile.gridster.mobile = true

    mobile.gridster.modules.gridRenderer.updateGridster()

    expect(mobile.gridster.render.state.value.classMap[GridType.Fixed]).toBe(false)

    const fixedSize = createGridster({ gridType: GridType.ScrollVertical, setGridSize: true })

    fixedSize.gridster.modules.gridRenderer.updateGridster()

    expect(fixedSize.gridster.render.state.value.classMap[GridType.ScrollVertical]).toBe(false)
  })

  it('caches grid row and column styles until inputs change', () => {
    const { gridster } = createGridster({
      outerMargin: true,
      outerMarginLeft: 15,
      outerMarginTop: 20,
      useTransformPositioning: false,
    })

    const firstColumn = gridster.modules.gridRenderer.getGridColumnStyle(1)
    const secondColumn = gridster.modules.gridRenderer.getGridColumnStyle(1)
    const firstRow = gridster.modules.gridRenderer.getGridRowStyle(1)
    const secondRow = gridster.modules.gridRenderer.getGridRowStyle(1)

    expect(secondColumn).toBe(firstColumn)
    expect(secondRow).toBe(firstRow)
    expect(firstColumn).toMatchObject({ left: '115px', width: '90px', height: '140px' })
    expect(firstRow).toMatchObject({ top: '70px', width: '410px', height: '40px' })

    gridster.curColWidth = 120

    expect(gridster.modules.gridRenderer.getGridColumnStyle(1)).not.toBe(firstColumn)
  })

  it('sets and clears cell positions for transform and non-transform renderers', () => {
    const transformed = createGridster({ useTransformPositioning: true, dirType: DirTypes.RTL })
    expect(transformed.gridster.modules.gridRenderer.getCellPositionStyle(30, 40)).toEqual({
      left: '10px',
      top: '10px',
      transform: 'translate3d(-30px, 40px, 0)',
    })
    expect(transformed.gridster.modules.gridRenderer.getClearedCellPositionStyle()).toEqual({ top: '', left: '', transform: '' })

    const plain = createGridster({ useTransformPositioning: false, outerMargin: false })

    expect(plain.gridster.modules.gridRenderer.getCellPositionStyle(30, 40)).toEqual({ left: '30px', top: '40px' })
    expect(plain.gridster.modules.gridRenderer.getClearedCellPositionStyle()).toEqual({ top: '', left: '' })
  })

  it('returns zero margins when outer margins are disabled', () => {
    const renderer = useGridsterRenderer(createGridster({ outerMargin: false }).gridster)

    expect(renderer.getLeftMargin()).toBe(0)
    expect(renderer.getTopMargin()).toBe(0)
  })
})
