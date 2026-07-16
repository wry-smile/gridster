import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterItem } from '../items/createGridsterItem'
import type { Gridster } from '../store/createGridsterStore'

export function checkCollisionTwoItemsForSwaping(item: GridsterItemConfig, item2: GridsterItemConfig): boolean {
  const horizontalBoundaryItem1 = item.cols === 1 ? 0 : 1
  const horizontalBoundaryItem2 = item2.cols === 1 ? 0 : 1
  const verticalBoundaryItem1 = item.rows === 1 ? 0 : 1
  const verticalBoundaryItem2 = item2.rows === 1 ? 0 : 1
  return (
    item.x + horizontalBoundaryItem1 < item2.x + item2.cols
    && item.x + item.cols > item2.x + horizontalBoundaryItem2
    && item.y + verticalBoundaryItem1 < item2.y + item2.rows
    && item.y + item.rows > item2.y + verticalBoundaryItem2
  )
}

export function useGridsterCollision(gridster: Gridster) {
  function checkCollision(item: GridsterItemConfig, checkRatio?: boolean): GridsterItem | boolean {
    let collision: GridsterItem | boolean = false
    const options = gridster.config.options()
    if (options.itemValidateCallback) {
      const valid = options.itemValidateCallback(item)
      gridster.events.hooks.itemValidate.trigger({ item, valid })
      collision = !valid
    }
    if (!collision && checkGridCollision(item, checkRatio)) {
      collision = true
    }
    if (!collision) {
      const c = findItemWithItem(item)
      if (c) {
        collision = c
      }
    }
    return collision
  }

  function checkGridCollision(item: GridsterItemConfig, checkRatio = false): boolean {
    const $options = gridster.config.$options()
    const noNegativePosition = item.y > -1 && item.x > -1
    const maxGridCols = item.cols + item.x <= $options.maxCols
    const maxGridRows = item.rows + item.y <= $options.maxRows
    const maxItemCols = item.maxItemCols === undefined ? $options.maxItemCols : item.maxItemCols
    const minItemCols = item.minItemCols === undefined ? $options.minItemCols : item.minItemCols
    const maxItemRows = item.maxItemRows === undefined ? $options.maxItemRows : item.maxItemRows
    const minItemRows = item.minItemRows === undefined ? $options.minItemRows : item.minItemRows
    const inColsLimits = item.cols <= maxItemCols && item.cols >= minItemCols
    const inRowsLimits = item.rows <= maxItemRows && item.rows >= minItemRows
    let inRatio = true
    if (checkRatio) {
      const itemAspectRatio = item.itemAspectRatio || $options.itemAspectRatio
      if (itemAspectRatio) {
        inRatio = item.cols / item.rows === itemAspectRatio
      }
    }
    const minAreaLimit = item.minItemArea === undefined ? $options.minItemArea : item.minItemArea
    const maxAreaLimit = item.maxItemArea === undefined ? $options.maxItemArea : item.maxItemArea
    const area = item.cols * item.rows
    const inMinArea = minAreaLimit <= area
    const inMaxArea = maxAreaLimit >= area
    return !(noNegativePosition && maxGridCols && maxGridRows && inRatio && inColsLimits && inRowsLimits && inMinArea && inMaxArea)
  }

  function checkCollisionTwoItems(item: GridsterItemConfig, item2: GridsterItemConfig): boolean {
    const collision = item.x < item2.x + item2.cols && item.x + item.cols > item2.x && item.y < item2.y + item2.rows && item.y + item.rows > item2.y
    if (!collision) {
      return false
    }
    if (!gridster.config.$options().allowMultiLayer) {
      return true
    }
    const defaultLayerIndex = gridster.config.$options().defaultLayerIndex
    const layerIndex = item.layerIndex === undefined ? defaultLayerIndex : item.layerIndex
    const layerIndex2 = item2.layerIndex === undefined ? defaultLayerIndex : item2.layerIndex
    return layerIndex === layerIndex2
  }

  function findItemWithItem(item: GridsterItemConfig): GridsterItem | boolean {
    for (let i = 0; i < gridster.runtime.grid.length; i++) {
      const widget = gridster.runtime.grid[i]
      if (widget.$item() !== item && checkCollisionTwoItems(widget.$item(), item)) {
        return widget
      }
    }
    return false
  }

  function findItemsWithItem(item: GridsterItemConfig): GridsterItem[] {
    const items: GridsterItem[] = []
    for (let i = 0; i < gridster.runtime.grid.length; i++) {
      const widget = gridster.runtime.grid[i]
      if (widget.$item() !== item && checkCollisionTwoItems(widget.$item(), item)) {
        items.push(widget)
      }
    }
    return items
  }

  function autoPositionItem(itemComponent: GridsterItem): void {
    if (gridster.getNextPossiblePosition(itemComponent.$item())) {
      itemComponent.notPlaced = false
      itemComponent.item().x = itemComponent.$item().x
      itemComponent.item().y = itemComponent.$item().y
      itemComponent.itemChanged()
    }
    else {
      itemComponent.notPlaced = true
      if (!gridster.config.$options().disableWarnings) {
        console.warn(`Can't be placed in the bounds of the dashboard!/n${JSON.stringify(itemComponent.item(), ['cols', 'rows', 'x', 'y'])}`)
      }
    }
  }

  function checkCollisionForSwaping(item: GridsterItemConfig): GridsterItem | boolean {
    let collision: GridsterItem | boolean = false
    const options = gridster.config.options()
    if (options.itemValidateCallback) {
      const valid = options.itemValidateCallback(item)
      gridster.events.hooks.itemValidate.trigger({ item, valid })
      collision = !valid
    }
    if (!collision && checkGridCollision(item)) {
      collision = true
    }
    if (!collision) {
      const c = findItemWithItemForSwapping(item)
      if (c) {
        collision = c
      }
    }
    return collision
  }

  function findItemWithItemForSwapping(item: GridsterItemConfig): GridsterItem | boolean {
    for (let i = gridster.runtime.grid.length - 1; i > -1; i--) {
      const widget = gridster.runtime.grid[i]
      if (widget.$item() !== item && checkCollisionTwoItemsForSwaping(widget.$item(), item)) {
        return widget
      }
    }
    return false
  }

  return {
    checkCollision,
    checkGridCollision,
    checkCollisionTwoItems,
    findItemWithItem,
    findItemsWithItem,
    autoPositionItem,
    checkCollisionForSwaping,
    findItemWithItemForSwapping,
  }
}

export type GridsterCollision = ReturnType<typeof useGridsterCollision>
