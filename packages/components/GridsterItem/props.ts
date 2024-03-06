import type { GridsterItemComponentInterface } from './types/gridsterItem'
import type { GridsterItemType } from './types/props'

export function getDefaultGridsterItemProps() {
  return {
    cols: undefined,
    rows: undefined,
    x: undefined,
    y: undefined,
    layerIndex: undefined,
    dragEnabled: undefined,
    resizeEnabled: undefined,
    compactEnabled: undefined,
    maxItemRows: undefined,
    minItemRows: undefined,
    maxItemCols: undefined,
    minItemCols: undefined,
    maxItemArea: undefined,
    minItemArea: undefined,
    resizableHandles: {
      s: undefined,
      e: undefined,
      n: undefined,
      w: undefined,
      se: undefined,
      ne: undefined,
      sw: undefined,
      nw: undefined,
    },
  }
}

export interface GirdsterItemEmits {
  (eventName: 'update:item', item: GridsterItemType): void
  (eventName: 'itemInit', item: GridsterItemType, itemComponent: GridsterItemComponentInterface): void
  (eventName: 'itemChange', item: GridsterItemType, itemComponent: GridsterItemComponentInterface): void
  (eventName: 'itemResize', item: GridsterItemType, itemComponent: GridsterItemComponentInterface): void
}
