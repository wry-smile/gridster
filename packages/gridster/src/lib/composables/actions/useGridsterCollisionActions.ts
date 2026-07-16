import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterItem } from '../items/createGridsterItem'
import type { GridsterStore } from '../store/createGridsterStore'

export interface GridsterCollisionActions {
  checkCollision: (item: GridsterItemConfig, checkRatio?: boolean) => GridsterItem | boolean
  checkGridCollision: (item: GridsterItemConfig, checkRatio?: boolean) => boolean
  checkCollisionTwoItems: (item: GridsterItemConfig, item2: GridsterItemConfig) => boolean
  findItemWithItem: (item: GridsterItemConfig) => GridsterItem | boolean
  findItemsWithItem: (item: GridsterItemConfig) => GridsterItem[]
  autoPositionItem: (itemComponent: GridsterItem) => void
  checkCollisionForSwaping: (item: GridsterItemConfig) => GridsterItem | boolean
  findItemWithItemForSwapping: (item: GridsterItemConfig) => GridsterItem | boolean
}

export function useGridsterCollisionActions(getStore: () => GridsterStore): GridsterCollisionActions {
  function store(): GridsterStore {
    return getStore()
  }

  function checkCollision(item: GridsterItemConfig, checkRatio?: boolean): GridsterItem | boolean {
    return store().modules.collision.checkCollision(item, checkRatio)
  }

  function checkGridCollision(item: GridsterItemConfig, checkRatio = false): boolean {
    return store().modules.collision.checkGridCollision(item, checkRatio)
  }

  function checkCollisionTwoItems(item: GridsterItemConfig, item2: GridsterItemConfig): boolean {
    return store().modules.collision.checkCollisionTwoItems(item, item2)
  }

  function findItemWithItem(item: GridsterItemConfig): GridsterItem | boolean {
    return store().modules.collision.findItemWithItem(item)
  }

  function findItemsWithItem(item: GridsterItemConfig): GridsterItem[] {
    return store().modules.collision.findItemsWithItem(item)
  }

  function autoPositionItem(itemComponent: GridsterItem): void {
    store().modules.collision.autoPositionItem(itemComponent)
  }

  function checkCollisionForSwaping(item: GridsterItemConfig): GridsterItem | boolean {
    return store().modules.collision.checkCollisionForSwaping(item)
  }

  function findItemWithItemForSwapping(item: GridsterItemConfig): GridsterItem | boolean {
    return store().modules.collision.findItemWithItemForSwapping(item)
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
