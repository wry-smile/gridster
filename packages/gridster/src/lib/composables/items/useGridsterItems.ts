import type { Gridster } from '../store/createGridsterStore'
import type { GridsterItem } from './createGridsterItem'

export function useGridsterItems(gridster: Gridster) {
  function addItem(itemComponent: GridsterItem): void {
    const $item = itemComponent.$item()
    const item = itemComponent.item()
    const $options = gridster.config.$options()
    if ($item.cols === undefined) {
      $item.cols = $options.defaultItemCols
      item.cols = $item.cols
      itemComponent.itemChanged()
    }
    if ($item.rows === undefined) {
      $item.rows = $options.defaultItemRows
      item.rows = $item.rows
      itemComponent.itemChanged()
    }
    if ($item.x === -1 || $item.y === -1) {
      gridster.autoPositionItem(itemComponent)
    }
    else if (gridster.checkCollision($item)) {
      if (!$options.disableWarnings) {
        itemComponent.notPlaced = true
        console.warn(`Can't be placed in the bounds of the dashboard, trying to auto position!/n${JSON.stringify(itemComponent.item(), ['cols', 'rows', 'x', 'y'])}`)
      }
      if (!$options.disableAutoPositionOnConflict) {
        gridster.autoPositionItem(itemComponent)
      }
      else {
        itemComponent.notPlaced = true
      }
    }
    gridster.runtime.grid.push(itemComponent)
    gridster.runtime.calculateLayout$.next()
  }

  function removeItem(itemComponent: GridsterItem): void {
    gridster.runtime.grid.splice(gridster.runtime.grid.indexOf(itemComponent), 1)
    gridster.runtime.calculateLayout$.next()
    gridster.config.options().itemRemovedCallback?.(itemComponent.item(), itemComponent)
    gridster.events.hooks.itemRemoved.trigger({ item: itemComponent.item(), itemComponent })
    if (gridster.movingItem && gridster.movingItem === itemComponent.$item()) {
      gridster.movingItem = null
      gridster.previewStyle()
    }
  }

  return {
    addItem,
    removeItem,
  }
}

export type GridsterItems = ReturnType<typeof useGridsterItems>
