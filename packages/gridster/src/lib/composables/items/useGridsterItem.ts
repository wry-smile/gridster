import type { Ref, ShallowRef } from 'vue'
import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { WatchPausableReturn } from '../shared/watchPausable'
import type { GridsterItem } from './createGridsterItem'
import { nextTick, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { watchPausable } from '../shared/watchPausable'
import { useGridsterStore } from '../store/useGridsterStore'
import { createGridsterItem } from './createGridsterItem'
import { createCurrentItemMatcher } from './gridsterItemMatcher'

export interface UseGridsterItemReturn {
  itemComponent: ShallowRef<GridsterItem | null>
  startResize: (event: MouseEvent | TouchEvent) => void
  bringToFront: (offset?: number) => void
  sendToBack: (offset?: number) => void
}

export function useGridsterItem(
  itemRef: Ref<GridsterItemConfig>,
  rootRef: Ref<HTMLElement | null>,
  onItemUpdate?: (item: GridsterItemConfig) => void,
): UseGridsterItemReturn {
  const gridster = useGridsterStore()
  const itemComponent = shallowRef<GridsterItem | null>(null)
  let lastItemSnapshot = createItemSnapshot(itemRef.value)
  let itemWatcher: WatchPausableReturn
  let stopItemChange: (() => void) | null = null
  let itemUpdatePaused = false

  function syncLatestItemReference(): void {
    const component = itemComponent.value
    if (!component) {
      lastItemSnapshot = createItemSnapshot(itemRef.value)
      return
    }
    component.setItem(itemRef.value)
    lastItemSnapshot = createItemSnapshot(itemRef.value)
  }

  function commitItemUpdate(payload: { item: GridsterItemConfig }): void {
    if (itemUpdatePaused) {
      return
    }

    commitItemToVue(payload.item)
  }

  function commitItemToVue(nextItem: GridsterItemConfig): void {
    itemWatcher.pause()
    const committedItem = gridster.updateItem(createCurrentItemMatcher(itemRef.value), () => nextItem) ?? nextItem
    itemComponent.value?.setItem(committedItem)
    lastItemSnapshot = createItemSnapshot(committedItem)
    onItemUpdate?.(committedItem)
    void nextTick(() => {
      if (hasSameGridPosition(itemRef.value, committedItem)) {
        syncLatestItemReference()
      }
      else {
        itemComponent.value?.refreshItem()
      }
      itemWatcher.resume()
    })
  }

  onMounted(() => {
    if (!rootRef.value) {
      return
    }
    const component = createGridsterItem({
      item: itemRef.value,
      gridster,
      el: rootRef.value,
    })
    stopItemChange = component.events.itemChange.on(commitItemUpdate)
    itemComponent.value = component
    gridster.addItemComponent(component)
  })

  onBeforeUnmount(() => {
    stopItemChange?.()
    stopItemChange = null
    if (itemComponent.value) {
      itemComponent.value.destroy()
      itemComponent.value = null
    }
  })

  itemWatcher = watchPausable(
    () => createItemSnapshot(itemRef.value),
    (newItemSnapshot) => {
      const component = itemComponent.value
      if (!component) {
        lastItemSnapshot = createItemSnapshot(newItemSnapshot)
        return
      }
      itemUpdatePaused = true
      gridster.syncItem(component, itemRef.value, newItemSnapshot, lastItemSnapshot)
      itemUpdatePaused = false
      const resolvedItem = component.$item()
      if (!hasSameGridPosition(newItemSnapshot, resolvedItem)) {
        commitItemToVue({
          ...itemRef.value,
          x: resolvedItem.x,
          y: resolvedItem.y,
          cols: resolvedItem.cols,
          rows: resolvedItem.rows,
        })
        return
      }
      lastItemSnapshot = createItemSnapshot(newItemSnapshot)
    },
    { deep: false },
  )

  function startResize(event: MouseEvent | TouchEvent): void {
    itemComponent.value?.resize.dragStartDelay(event)
  }

  function bringToFront(offset = 1): void {
    itemComponent.value?.bringToFront(offset)
  }

  function sendToBack(offset = 1): void {
    itemComponent.value?.sendToBack(offset)
  }

  return {
    itemComponent,
    startResize,
    bringToFront,
    sendToBack,
  }
}

function createItemSnapshot(item: GridsterItemConfig): GridsterItemConfig {
  return {
    x: item.x,
    y: item.y,
    rows: item.rows,
    cols: item.cols,
    layerIndex: item.layerIndex,
    dragEnabled: item.dragEnabled,
    resizeEnabled: item.resizeEnabled,
    resizableHandles: item.resizableHandles ? { ...item.resizableHandles } : undefined,
    compactEnabled: item.compactEnabled,
    itemAspectRatio: item.itemAspectRatio,
    maxItemRows: item.maxItemRows,
    minItemRows: item.minItemRows,
    maxItemCols: item.maxItemCols,
    minItemCols: item.minItemCols,
    minItemArea: item.minItemArea,
    maxItemArea: item.maxItemArea,
  }
}

function hasSameGridPosition(item: GridsterItemConfig, expected: GridsterItemConfig): boolean {
  return item.x === expected.x
    && item.y === expected.y
    && item.cols === expected.cols
    && item.rows === expected.rows
    && item.layerIndex === expected.layerIndex
}
