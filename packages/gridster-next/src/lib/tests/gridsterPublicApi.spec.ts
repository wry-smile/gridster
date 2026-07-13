import { describe, expect, it, vi } from 'vitest'
import { domRenderer } from '../adapters/domRenderer'
import { Gridster } from '../core/gridster'
import { GridsterItem } from '../core/gridsterItem'
import { GridType } from '../core/gridsterConfig'
import { GridsterConfigService } from '../core/gridsterConfig.constant'
import type { GridsterItemConfig } from '../core/gridsterItemConfig'

function createItem(gridster: Gridster, item: GridsterItemConfig) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  return new GridsterItem({
    item,
    gridster,
    el,
    renderer: domRenderer,
  })
}

describe('Gridster public API', () => {
  it('exposes calculateLayout for component-ref consumers', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const gridster = new Gridster({
      ...GridsterConfigService,
      gridType: GridType.Fixed,
      disableWarnings: true,
    }, el)

    expect(() => gridster.calculateLayout()).not.toThrow()
  })

  it('exposes calculateLayout through the api facade', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const gridster = new Gridster({
      ...GridsterConfigService,
      gridType: GridType.Fixed,
      disableWarnings: true,
    }, el)
    const calculateLayout = vi.spyOn(gridster, 'calculateLayout')

    gridster.api.calculateLayout()

    expect(calculateLayout).toHaveBeenCalledOnce()
  })

  it('exposes position lookup and item component helpers through the api facade', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const gridster = new Gridster({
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
    const source = { x: 0, y: 0, cols: 2, rows: 1, id: 1 }
    const target = { x: 2, y: 0, cols: 1, rows: 1, id: 2 }
    const sourceComponent = createItem(gridster, source)
    const targetComponent = createItem(gridster, target)
    gridster.grid = [sourceComponent, targetComponent]

    const first = gridster.api.getFirstPossiblePosition({ x: 0, y: 0, cols: 1, rows: 1 })
    const next = { x: 0, y: 0, cols: 1, rows: 1 }

    expect(first).toMatchObject({ x: 3, y: 0, cols: 1, rows: 1 })
    expect(gridster.api.getNextPossiblePosition(next, { x: 1, y: 0 })).toBe(true)
    expect(next).toMatchObject({ x: 3, y: 0 })
    expect(gridster.api.getLastPossiblePosition({ x: 0, y: 0, cols: 1, rows: 1 })).toMatchObject({ x: 3, y: 0 })
    expect(gridster.api.getItemComponent(source)).toBe(sourceComponent)
    expect(gridster.api.getItemComponent({ x: 0, y: 0, cols: 1, rows: 1 })).toBeUndefined()
    expect(gridster.api.getItemComponent(target)).toBe(targetComponent)
  })
})
