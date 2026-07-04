// forward-compatible type aliases — keep structural shape compatible with angular-gridster2
// we use `unknown` / `any` minimally and let TS infer where possible

import type { Gridster } from './gridster'
import type { GridsterItem } from './gridsterItem'

export type gridTypes = 'fit' | 'scrollVertical' | 'scrollHorizontal' | 'fixed' | 'verticalFixed' | 'horizontalFixed'
export type displayGrids = 'always' | 'onDrag&Resize' | 'none'
export type compactTypes
  = | 'none'
    | 'compactUp'
    | 'compactLeft'
    | 'compactUp&Left'
    | 'compactLeft&Up'
    | 'compactRight'
    | 'compactUp&Right'
    | 'compactRight&Up'
    | 'compactDown'
    | 'compactDown&Left'
    | 'compactLeft&Down'
    | 'compactDown&Right'
    | 'compactRight&Down'
    | 'compactGrid'

export enum GridType {
  Fit = 'fit',
  ScrollVertical = 'scrollVertical',
  ScrollHorizontal = 'scrollHorizontal',
  Fixed = 'fixed',
  VerticalFixed = 'verticalFixed',
  HorizontalFixed = 'horizontalFixed',
}

export enum DisplayGrid {
  Always = 'always',
  OnDragAndResize = 'onDrag&Resize',
  None = 'none',
}

export enum CompactType {
  None = 'none',
  CompactUp = 'compactUp',
  CompactLeft = 'compactLeft',
  CompactUpAndLeft = 'compactUp&Left',
  CompactLeftAndUp = 'compactLeft&Up',
  CompactRight = 'compactRight',
  CompactUpAndRight = 'compactUp&Right',
  CompactRightAndUp = 'compactRight&Up',
  CompactDown = 'compactDown',
  CompactDownAndLeft = 'compactDown&Left',
  CompactLeftAndDown = 'compactLeft&Down',
  CompactDownAndRight = 'compactDown&Right',
  CompactRightAndDown = 'compactRight&Down',
  CompactGrid = 'compactGrid',
}

export enum DirTypes {
  LTR = 'ltr',
  RTL = 'rtl',
}

export type dirTypes = 'ltr' | 'rtl'

// Lazy type forward-declarations: import the real class types via `import
// type` so this file remains free of runtime circular imports with
// gridster / gridsterItem (which import their config types from here).
// At runtime callers get full types via the concrete classes.
type GridsterRef = Gridster
type GridsterItemRef = GridsterItem

export interface GridsterApi {
  calculateLayout: () => void
  resize: () => void
  getNextPossiblePosition: (newItem: any, startingFrom?: { y?: number, x?: number }) => boolean
  getFirstPossiblePosition: (item: any) => any
  getLastPossiblePosition: (item: any) => any
  getItemComponent: (item: any) => any
}

export interface GridsterConfig {
  gridType?: gridTypes
  scale?: number
  fixedColWidth?: number
  fixedRowHeight?: number
  keepFixedHeightInMobile?: boolean
  keepFixedWidthInMobile?: boolean
  setGridSize?: boolean
  compactType?: compactTypes
  mobileBreakpoint?: number
  useBodyForBreakpoint?: boolean
  allowMultiLayer?: boolean
  defaultLayerIndex?: number
  maxLayerIndex?: number
  baseLayerIndex?: number
  minCols?: number
  maxCols?: number
  minRows?: number
  maxRows?: number
  defaultItemCols?: number
  defaultItemRows?: number
  itemAspectRatio?: number | null
  maxItemCols?: number
  maxItemRows?: number
  minItemCols?: number
  minItemRows?: number
  minItemArea?: number
  maxItemArea?: number
  addEmptyRowsCount?: number
  rowHeightRatio?: number
  margin?: number
  outerMargin?: boolean
  outerMarginTop?: number | null
  outerMarginRight?: number | null
  outerMarginBottom?: number | null
  outerMarginLeft?: number | null
  useTransformPositioning?: boolean
  scrollSensitivity?: number
  scrollSpeed?: number
  initCallback?: (gridster: GridsterRef, gridsterApi: GridsterApi) => void
  destroyCallback?: (gridster: GridsterRef) => void
  gridSizeChangedCallback?: (gridster: GridsterRef) => void
  itemChangeCallback?: (item: any, itemComponent: GridsterItemRef) => void
  itemResizeCallback?: (item: any, itemComponent: GridsterItemRef) => void
  itemInitCallback?: (item: any, itemComponent: GridsterItemRef) => void
  itemRemovedCallback?: (item: any, itemComponent: GridsterItemRef) => void
  itemValidateCallback?: (item: any) => boolean
  draggable?: Draggable
  resizable?: Resizable
  swap?: boolean
  swapWhileDragging?: boolean
  pushItems?: boolean
  disablePushOnDrag?: boolean
  disablePushOnResize?: boolean
  disableAutoPositionOnConflict?: boolean
  pushDirections?: PushDirections
  pushResizeItems?: boolean
  displayGrid?: displayGrids
  disableWindowResize?: boolean
  disableWarnings?: boolean
  scrollToNewItems?: boolean
  disableScrollHorizontal?: boolean
  disableScrollVertical?: boolean
  enableBoundaryControl?: boolean
  enableEmptyCellClick?: boolean
  enableEmptyCellContextMenu?: boolean
  enableEmptyCellDrop?: boolean
  enableEmptyCellDrag?: boolean
  enableOccupiedCellDrop?: boolean
  emptyCellClickCallback?: (event: MouseEvent, item: any) => void
  emptyCellContextMenuCallback?: (event: MouseEvent, item: any) => void
  emptyCellDropCallback?: (event: DragEvent, item: any) => void
  emptyCellDragCallback?: (event: MouseEvent, item: any) => void
  emptyCellDragMaxCols?: number
  emptyCellDragMaxRows?: number
  ignoreMarginInRow?: boolean
  dirType?: dirTypes

  [propName: string]: any
}

export interface DragBase {
  enabled?: boolean
  stop?: (item: any, itemComponent: GridsterItemRef, event: MouseEvent) => Promise<any> | void
  start?: (item: any, itemComponent: GridsterItemRef, event: MouseEvent) => void
  delayStart?: number
}

export type Draggable = DragBase & {
  ignoreContentClass?: string
  ignoreContent?: boolean
  dragHandleClass?: string
  dropOverItems?: boolean
  dropOverItemsCallback?: (source: any, target: any, grid?: GridsterRef) => void
}

export type Resizable = DragBase & {
  handles?: import('./gridsterItemConfig').ResizableHandles
}

export interface PushDirections {
  north: boolean
  east: boolean
  south: boolean
  west: boolean
}

export type GridsterConfigStrict = Required<GridsterConfig> & {
  draggable: Required<Draggable>
  resizable: Required<Resizable>
}
