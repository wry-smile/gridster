import type { GridsterApi } from '../../config/gridsterConfig'
import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { Gridster } from './createGridsterStore'

export function useGridsterApi(gridster: Gridster): GridsterApi {
  return {
    calculateLayout: () => gridster.calculateLayout(),
    resize: () => gridster.onResize(),
    getNextPossiblePosition: (newItem: GridsterItemConfig, startingFrom?: { y?: number, x?: number }) =>
      gridster.getNextPossiblePosition(newItem, startingFrom),
    getFirstPossiblePosition: (item: GridsterItemConfig) => gridster.getFirstPossiblePosition(item),
    getLastPossiblePosition: (item: GridsterItemConfig) => gridster.getLastPossiblePosition(item),
    getItemComponent: (item: GridsterItemConfig) => gridster.getItemComponent(item),
  }
}
