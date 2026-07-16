import type { GridsterApi } from '../../config/gridsterConfig'
import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { Gridster } from './createGridsterStore'
import { createGridsterItemController } from '../items/createGridsterItemController'

export function useGridsterApi(gridster: Gridster): GridsterApi {
  return {
    calculateLayout: () => gridster.calculateLayout(),
    resize: () => gridster.onResize(),
    getNextPossiblePosition: (newItem: GridsterItemConfig, startingFrom?: { y?: number, x?: number }) =>
      gridster.getNextPossiblePosition(newItem, startingFrom),
    getFirstPossiblePosition: (item: GridsterItemConfig) => gridster.getFirstPossiblePosition(item),
    getLastPossiblePosition: (item: GridsterItemConfig) => gridster.getLastPossiblePosition(item),
    getItemController: (item: GridsterItemConfig) => {
      const itemComponent = gridster.getItemComponent(item)
      if (!itemComponent) {
        return null
      }
      return createGridsterItemController({
        itemComponent,
        updateItem: (matcher, updater) => gridster.updateItem(matcher, updater),
        removeItem: matcher => gridster.removeItem(matcher),
      })
    },
    getItemComponent: (item: GridsterItemConfig) => gridster.getItemComponent(item),
  }
}
