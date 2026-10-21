import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterItem } from '../items/createGridsterItem'
import type { GridsterStore } from '../store/createGridsterStore'
import { toRaw, triggerRef } from 'vue'

export type GridsterItemMatcher = GridsterItemConfig | ((item: GridsterItemConfig, index: number) => boolean)
export type GridsterItemUpdater = Partial<GridsterItemConfig> | ((item: GridsterItemConfig) => GridsterItemConfig)

export interface GridsterItemActions {
  addItem: <T extends GridsterItemConfig>(item: T) => T
  removeItem: (matcher: GridsterItemMatcher) => GridsterItemConfig[]
  updateItem: (matcher: GridsterItemMatcher, updater: GridsterItemUpdater) => GridsterItemConfig | null
  setItems: (items: GridsterItemConfig[]) => void
  addItemComponent: (itemComponent: GridsterItem) => void
  removeItemComponent: (itemComponent: GridsterItem) => void
  syncItem: (itemComponent: GridsterItem, item: GridsterItemConfig, newItemSnapshot: GridsterItemConfig, oldItemSnapshot: GridsterItemConfig) => void
}

export function useGridsterItemActions(getStore: () => GridsterStore): GridsterItemActions {
  function store(): GridsterStore {
    return getStore()
  }

  function addItem<T extends GridsterItemConfig>(item: T): T {
    store().runtime.items.value = [...store().runtime.items.value, item]
    return item
  }

  function removeItem(matcher: GridsterItemMatcher): GridsterItemConfig[] {
    const removed: GridsterItemConfig[] = []
    store().runtime.items.value = store().runtime.items.value.filter((item, index) => {
      const shouldRemove = matchesItem(matcher, item, index)
      if (shouldRemove) {
        removed.push(item)
      }
      return !shouldRemove
    })
    return removed
  }

  function updateItem(matcher: GridsterItemMatcher, updater: GridsterItemUpdater): GridsterItemConfig | null {
    const items = store().runtime.items.value
    const index = items.findIndex((item, itemIndex) => matchesItem(matcher, item, itemIndex))
    if (index === -1) {
      return null
    }
    const currentItem = items[index]
    const updatedItem = typeof updater === 'function'
      ? updater(currentItem)
      : { ...currentItem, ...updater }
    items[index] = updatedItem
    triggerRef(store().runtime.items)
    return updatedItem
  }

  function setItems(items: GridsterItemConfig[]): void {
    store().runtime.items.value = items
  }

  function addItemComponent(itemComponent: GridsterItem): void {
    store().modules.items.addItem(itemComponent)
  }

  function removeItemComponent(itemComponent: GridsterItem): void {
    store().modules.items.removeItem(itemComponent)
  }

  function syncItem(
    itemComponent: GridsterItem,
    item: GridsterItemConfig,
    newItemSnapshot: GridsterItemConfig,
    oldItemSnapshot: GridsterItemConfig,
  ): void {
    itemComponent.setItem(item)
    if (itemComponent.init) {
      itemComponent.checkItemChanges(newItemSnapshot, oldItemSnapshot)
      itemComponent.setSize()
      itemComponent.drag?.toggle()
      itemComponent.resize?.toggle()
    }
    else {
      store().runtime.calculateLayout$.next()
    }
  }

  return {
    addItem,
    removeItem,
    updateItem,
    setItems,
    addItemComponent,
    removeItemComponent,
    syncItem,
  }
}

function matchesItem(matcher: GridsterItemMatcher, item: GridsterItemConfig, index: number): boolean {
  return typeof matcher === 'function' ? matcher(item, index) : toRaw(item) === toRaw(matcher)
}
