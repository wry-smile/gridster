import type { InjectionKey, Ref } from 'vue'
import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterItemController } from './createGridsterItemController'
import { inject, provide, watch } from 'vue'
import { useGridster } from '../store/useGridster'

export interface GridsterItemContext {
  item: Ref<GridsterItemConfig>
}

const GridsterItemContextKey = Symbol('GridsterItemContext') as InjectionKey<GridsterItemContext>

export function provideGridsterItemContext(context: GridsterItemContext): void {
  provide(GridsterItemContextKey, context)
}

export function useGridsterItem(): GridsterItemController {
  const context = inject(GridsterItemContextKey, null)
  if (!context) {
    throw new Error('Gridster item context was not found. Make sure useGridsterItem() is called inside <GridsterItem>.')
  }

  const gridster = useGridster()
  let currentItem = context.item.value

  watch(context.item, (item) => {
    currentItem = item
  })

  function getController(): GridsterItemController {
    const controller = gridster.getItemController(currentItem)
    if (!controller) {
      throw new Error('Gridster item controller was not found. Make sure the item is rendered inside <Gridster>.')
    }
    return controller
  }

  return {
    getItem: () => currentItem,
    update: (updater) => {
      const updatedItem = getController().update(updater)
      if (updatedItem) {
        currentItem = updatedItem
      }
      return updatedItem
    },
    remove: () => getController().remove(),
    bringToFront: offset => getController().bringToFront(offset),
    sendToBack: offset => getController().sendToBack(offset),
    getLayerIndex: () => getController().getLayerIndex(),
    getZIndex: () => getController().getZIndex(),
    canBeDragged: () => getController().canBeDragged(),
    canBeResized: () => getController().canBeResized(),
  }
}
