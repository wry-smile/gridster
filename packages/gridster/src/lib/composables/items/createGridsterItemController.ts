import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterItemMatcher, GridsterItemUpdater } from '../actions/useGridsterItemActions'
import type { GridsterItem } from './createGridsterItem'
import { createCurrentItemMatcher } from './gridsterItemMatcher'

export interface GridsterItemController {
  getItem: () => GridsterItemConfig
  update: (updater: GridsterItemUpdater) => GridsterItemConfig | null
  remove: () => GridsterItemConfig[]
  bringToFront: (offset?: number) => GridsterItemConfig
  sendToBack: (offset?: number) => GridsterItemConfig
  getLayerIndex: () => number
  getZIndex: () => number
  canBeDragged: () => boolean
  canBeResized: () => boolean
}

export interface GridsterItemControllerOptions {
  itemComponent: GridsterItem
  updateItem: (matcher: GridsterItemMatcher, updater: GridsterItemUpdater) => GridsterItemConfig | null
  removeItem: (matcher: GridsterItemMatcher) => GridsterItemConfig[]
}

const itemControllerCache = new WeakMap<GridsterItem, GridsterItemController>()

export function createGridsterItemController(options: GridsterItemControllerOptions): GridsterItemController {
  const cached = itemControllerCache.get(options.itemComponent)
  if (cached) {
    return cached
  }

  const { itemComponent } = options
  const controller: GridsterItemController = {
    getItem: () => itemComponent.item(),
    update: (updater) => {
      const updatedItem = options.updateItem(createCurrentItemMatcher(itemComponent.item()), updater)
      if (updatedItem) {
        itemComponent.setItem(updatedItem)
      }
      return updatedItem
    },
    remove: () => options.removeItem(createCurrentItemMatcher(itemComponent.item())),
    bringToFront: (offset = 1) => {
      itemComponent.bringToFront(offset)
      return itemComponent.item()
    },
    sendToBack: (offset = 1) => {
      itemComponent.sendToBack(offset)
      return itemComponent.item()
    },
    getLayerIndex: () => itemComponent.getLayerIndex(),
    getZIndex: () => itemComponent.getZIndex(),
    canBeDragged: () => itemComponent.canBeDragged(),
    canBeResized: () => itemComponent.canBeResized(),
  }

  itemControllerCache.set(itemComponent, controller)
  return controller
}
