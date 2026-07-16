import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterItem } from '../items/createGridsterItem'
import type { Gridster } from '../store/createGridsterStore'
import { compareItems } from '../../utils/gridsterUtils'

export function useGridsterCoordinates(gridster: Gridster) {
  function getNextPossiblePosition(newItem: GridsterItemConfig, startingFrom: { y?: number, x?: number } = {}): boolean {
    const $options = gridster.config.$options()
    if (newItem.cols === -1) {
      newItem.cols = $options.defaultItemCols
    }
    if (newItem.rows === -1) {
      newItem.rows = $options.defaultItemRows
    }
    gridster.setGridDimensions()
    for (let y = startingFrom.y || 0; y < gridster.rows; y++) {
      newItem.y = y
      for (let x = startingFrom.x || 0; x < gridster.columns; x++) {
        newItem.x = x
        if (!gridster.checkCollision(newItem)) {
          return true
        }
      }
    }
    const canAddToRows = $options.maxRows >= gridster.rows + newItem.rows
    const canAddToColumns = $options.maxCols >= gridster.columns + newItem.cols
    const addToRows = gridster.rows <= gridster.columns && canAddToRows
    if (!addToRows && canAddToColumns) {
      newItem.x = gridster.columns
      newItem.y = 0
      return true
    }
    else if (canAddToRows) {
      newItem.y = gridster.rows
      newItem.x = 0
      return true
    }
    return false
  }

  function getFirstPossiblePosition(item: GridsterItemConfig): GridsterItemConfig {
    const tmpItem = Object.assign({}, item)
    getNextPossiblePosition(tmpItem)
    return tmpItem
  }

  function getLastPossiblePosition(item: GridsterItemConfig): GridsterItemConfig {
    let farthestItem: { y: number, x: number } = { y: 0, x: 0 }
    farthestItem = gridster.runtime.grid.reduce((prev: { y: number, x: number }, curr: GridsterItem) => {
      const $item = curr.$item()
      const currCoords = {
        y: $item.y + $item.rows - 1,
        x: $item.x + $item.cols - 1,
      }
      if (compareItems(prev, currCoords) === 1) {
        return currCoords
      }
      else {
        return prev
      }
    }, farthestItem)

    const tmpItem = Object.assign({}, item)
    getNextPossiblePosition(tmpItem, farthestItem)
    return tmpItem
  }

  function pixelsToPositionX(x: number, roundingMethod: (x: number) => number, noLimit?: boolean): number {
    const position = roundingMethod(x / gridster.curColWidth)
    if (noLimit) {
      return position
    }
    else {
      const maxPosition = Math.max(gridster.config.$options().maxCols - 1, 0)
      return Math.min(Math.max(position, 0), maxPosition)
    }
  }

  function pixelsToPositionY(y: number, roundingMethod: (x: number) => number, noLimit?: boolean): number {
    const position = roundingMethod(y / gridster.curRowHeight)
    if (noLimit) {
      return position
    }
    else {
      const maxPosition = Math.max(gridster.config.$options().maxRows - 1, 0)
      return Math.min(Math.max(position, 0), maxPosition)
    }
  }

  function positionXToPixels(x: number): number {
    return x * gridster.curColWidth
  }

  function positionYToPixels(y: number): number {
    return y * gridster.curRowHeight
  }

  function getItemComponent(item: GridsterItemConfig): GridsterItem | undefined {
    return gridster.runtime.grid.find(c => c.item() === item)
  }

  return {
    getNextPossiblePosition,
    getFirstPossiblePosition,
    getLastPossiblePosition,
    pixelsToPositionX,
    pixelsToPositionY,
    positionXToPixels,
    positionYToPixels,
    getItemComponent,
  }
}

export type GridsterCoordinates = ReturnType<typeof useGridsterCoordinates>
