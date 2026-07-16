import type { GridsterItem } from '../composables/items/createGridsterItem'

export interface ResizableHandles {
  s?: boolean
  e?: boolean
  n?: boolean
  w?: boolean
  se?: boolean
  ne?: boolean
  sw?: boolean
  nw?: boolean
}

export interface GridsterItemConfig {
  x: number
  y: number
  rows: number
  cols: number
  layerIndex?: number
  initCallback?: (item: GridsterItemConfig, itemComponent: GridsterItem) => void
  dragEnabled?: boolean
  resizeEnabled?: boolean
  resizableHandles?: ResizableHandles
  compactEnabled?: boolean
  itemAspectRatio?: number
  maxItemRows?: number
  minItemRows?: number
  maxItemCols?: number
  minItemCols?: number
  minItemArea?: number
  maxItemArea?: number

  [propName: string]: any
}
