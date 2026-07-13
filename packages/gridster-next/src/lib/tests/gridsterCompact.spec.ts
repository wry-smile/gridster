import { afterEach, describe, expect, it, vi } from 'vitest'
import { domRenderer } from '../adapters/domRenderer'
import { Gridster } from '../core/gridster'
import { GridsterCompact } from '../core/gridsterCompact'
import { CompactType } from '../core/gridsterConfig'
import { GridsterItem } from '../core/gridsterItem'
import type { GridsterItemConfig } from '../core/gridsterItemConfig'

function createGridster(compactType = CompactType.None) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const gridster = new Gridster(
    {
      compactType,
      disableWarnings: true,
      maxCols: 10,
      maxRows: 10,
    },
    el,
    domRenderer,
  )
  gridster.columns = 10
  gridster.rows = 10
  return gridster
}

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

afterEach(() => {
  vi.restoreAllMocks()
})

describe('gridsterCompact service', () => {
  it('exposes GridsterCompact from the public core module', () => {
    expect(GridsterCompact).toBeTruthy()
  })

  it('compacts an item upward until it reaches a collision boundary', () => {
    const gridster = createGridster(CompactType.CompactUp)
    const top = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const bottom = createItem(gridster, { x: 0, y: 3, cols: 1, rows: 1 })
    gridster.grid = [top, bottom]

    gridster.compact.checkCompact()

    expect(bottom.item().y).toBe(1)
  })

  it('compacts an item left until it reaches the grid boundary', () => {
    const gridster = createGridster(CompactType.CompactLeft)
    const item = createItem(gridster, { x: 4, y: 0, cols: 1, rows: 1 })
    gridster.grid = [item]

    gridster.compact.checkCompact()

    expect(item.item().x).toBe(0)
  })

  it('keeps compactDisabled items in place', () => {
    const gridster = createGridster(CompactType.CompactLeft)
    const item = createItem(gridster, { x: 4, y: 0, cols: 1, rows: 1, compactEnabled: false })
    gridster.grid = [item]

    gridster.compact.checkCompact()

    expect(item.item().x).toBe(4)
  })

  it('packs items row by row with compactGrid and preserves disabled items', () => {
    const gridster = createGridster(CompactType.CompactGrid)
    gridster.columns = 4
    const fixed = createItem(gridster, { x: 3, y: 3, cols: 1, rows: 1, compactEnabled: false })
    const wide = createItem(gridster, { x: 2, y: 2, cols: 2, rows: 1 })
    const first = createItem(gridster, { x: 1, y: 4, cols: 1, rows: 1 })
    const second = createItem(gridster, { x: 0, y: 5, cols: 2, rows: 2 })
    gridster.grid = [fixed, wide, first, second]

    gridster.compact.checkCompact()

    expect(wide.item()).toMatchObject({ x: 0, y: 0 })
    expect(first.item()).toMatchObject({ x: 2, y: 0 })
    expect(second.item()).toMatchObject({ x: 0, y: 1 })
    expect(fixed.item()).toMatchObject({ x: 3, y: 3 })
  })

  it('compacts toward right and down boundaries', () => {
    const rightGridster = createGridster(CompactType.CompactRight)
    rightGridster.columns = 6
    const rightItem = createItem(rightGridster, { x: 1, y: 0, cols: 2, rows: 1 })
    rightGridster.grid = [rightItem]

    rightGridster.compact.checkCompact()

    expect(rightItem.item().x).toBe(8)

    const downGridster = createGridster(CompactType.CompactDown)
    downGridster.rows = 6
    const downItem = createItem(downGridster, { x: 0, y: 1, cols: 1, rows: 2 })
    downGridster.grid = [downItem]

    downGridster.compact.checkCompact()

    expect(downItem.item().y).toBe(8)
  })

  it('applies ordered two-axis compact variants differently', () => {
    const leftThenUp = createGridster(CompactType.CompactLeftAndUp)
    const blockerA = createItem(leftThenUp, { x: 0, y: 0, cols: 1, rows: 1 })
    const movedA = createItem(leftThenUp, { x: 1, y: 1, cols: 1, rows: 1 })
    leftThenUp.grid = [blockerA, movedA]

    leftThenUp.compact.checkCompact()

    expect(movedA.item()).toMatchObject({ x: 0, y: 1 })

    const upThenLeft = createGridster(CompactType.CompactUpAndLeft)
    const blockerB = createItem(upThenLeft, { x: 0, y: 0, cols: 1, rows: 1 })
    const movedB = createItem(upThenLeft, { x: 1, y: 1, cols: 1, rows: 1 })
    upThenLeft.grid = [blockerB, movedB]

    upThenLeft.compact.checkCompact()

    expect(movedB.item()).toMatchObject({ x: 1, y: 0 })
  })

  it('dispatches every full-grid compact direction in angular-gridster2 order', () => {
    const cases: Array<[CompactType, Array<['x' | 'y', number]>]> = [
      [CompactType.CompactUpAndRight, [['y', -1], ['x', 1]]],
      [CompactType.CompactRightAndUp, [['x', 1], ['y', -1]]],
      [CompactType.CompactDownAndLeft, [['y', 1], ['x', -1]]],
      [CompactType.CompactDownAndRight, [['y', 1], ['x', 1]]],
      [CompactType.CompactLeftAndDown, [['x', -1], ['y', 1]]],
      [CompactType.CompactRightAndDown, [['x', 1], ['y', 1]]],
    ]

    cases.forEach(([compactType, expectedCalls]) => {
      const gridster = createGridster(compactType)
      const compact = gridster.compact as unknown as {
        checkCompact: () => void
        checkCompactMovement: (direction: 'x' | 'y', delta: number) => void
      }
      const movement = vi.spyOn(compact, 'checkCompactMovement').mockImplementation(() => {})

      compact.checkCompact()

      expect(movement.mock.calls).toEqual(expectedCalls)
    })
  })

  it('dispatches single-item compact moves for every implemented compact variant', () => {
    const item: GridsterItemConfig = { x: 1, y: 1, cols: 1, rows: 1 }
    const cases: Array<[CompactType, Array<['x' | 'y', number]>]> = [
      [CompactType.CompactUp, [['y', -1]]],
      [CompactType.CompactLeft, [['x', -1]]],
      [CompactType.CompactUpAndLeft, [['y', -1], ['x', -1]]],
      [CompactType.CompactLeftAndUp, [['x', -1], ['y', -1]]],
      [CompactType.CompactUpAndRight, [['y', -1], ['x', 1]]],
      [CompactType.CompactDown, [['y', 1]]],
      [CompactType.CompactDownAndLeft, [['y', 1], ['x', -1]]],
      [CompactType.CompactLeftAndDown, [['x', -1], ['y', 1]]],
      [CompactType.CompactDownAndRight, [['y', 1], ['x', 1]]],
      [CompactType.CompactRightAndDown, [['x', 1], ['y', 1]]],
    ]

    cases.forEach(([compactType, expectedCalls]) => {
      const gridster = createGridster(compactType)
      const compact = gridster.compact as unknown as {
        checkCompactItem: (item: GridsterItemConfig) => void
        moveTillCollision: (item: GridsterItemConfig, direction: 'x' | 'y', delta: number) => boolean
      }
      const move = vi.spyOn(compact, 'moveTillCollision').mockImplementation(() => false)

      compact.checkCompactItem(item)

      expect(move.mock.calls.map(([, direction, delta]) => [direction, delta])).toEqual(expectedCalls)
    })
  })

  it('places a single item after occupied slots when compacting one item to grid order', () => {
    const gridster = createGridster(CompactType.CompactGrid)
    gridster.columns = 3
    const first = createItem(gridster, { x: 0, y: 0, cols: 2, rows: 1 })
    const second = createItem(gridster, { x: 2, y: 0, cols: 1, rows: 2 })
    const moving: GridsterItemConfig = { x: 5, y: 5, cols: 1, rows: 1 }
    gridster.grid = [first, second]

    gridster.compact.checkCompactItem(moving)

    expect(moving).toMatchObject({ x: 0, y: 2 })
  })
})
