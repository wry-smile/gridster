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
  let lastItemSnapshot: GridsterItemConfig = { ...itemRef.value }
  let itemWatcher: WatchPausableReturn
  let stopItemChange: (() => void) | null = null
  let itemUpdatePaused = false

  function syncLatestItemReference(): void {
    const component = itemComponent.value
    if (!component) {
      lastItemSnapshot = { ...itemRef.value }
      return
    }
    component.setItem(itemRef.value)
    lastItemSnapshot = { ...itemRef.value }
  }

  function commitItemUpdate(payload: { item: GridsterItemConfig }): void {
    if (itemUpdatePaused) {
      return
    }

    const nextItem = { ...payload.item }
    itemWatcher.pause()
    const committedItem = gridster.updateItem(createCurrentItemMatcher(itemRef.value), nextItem) ?? nextItem
    itemComponent.value?.refreshItem()
    lastItemSnapshot = { ...committedItem }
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
    () => ({ ...itemRef.value }),
    (newItemSnapshot) => {
      const component = itemComponent.value
      if (!component) {
        lastItemSnapshot = { ...newItemSnapshot }
        return
      }
      itemUpdatePaused = true
      gridster.syncItem(component, itemRef.value, newItemSnapshot, lastItemSnapshot)
      itemUpdatePaused = false
      lastItemSnapshot = { ...newItemSnapshot }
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

function hasSameGridPosition(item: GridsterItemConfig, expected: GridsterItemConfig): boolean {
  return item.x === expected.x
    && item.y === expected.y
    && item.cols === expected.cols
    && item.rows === expected.rows
    && item.layerIndex === expected.layerIndex
}
