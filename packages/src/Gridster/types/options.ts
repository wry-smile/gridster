import type { CompactTypeEnum, DirEnum, DisplayGridEnum, GridTypeEnum } from '@/enums'
import type { GridsterItemComponentInterface } from '../../GridsterItem/types/gridsterItem'
import type { GridsterItemType } from '../../GridsterItem/types/props'
import type { Draggable, PushDirectionsType, ResizableType } from './props'

export interface Gridster$OptionsType {
  gridType: GridTypeEnum
  scale?: number
  fixedColWidth: number
  fixedRowHeight: number
  keepFixedHeightInMobile: boolean
  keepFixedWidthInMobile: boolean
  setGridSize: boolean
  compactType: CompactTypeEnum
  mobileBreakpoint: number
  useBodyForBreakpoint: boolean
  allowMultiLayer: boolean
  defaultLayerIndex: number
  maxLayerIndex: number
  baseLayerIndex: number
  minCols: number
  maxCols: number
  minRows: number
  maxRows: number
  defaultItemCols: number
  defaultItemRows: number
  maxItemCols: number
  maxItemRows: number
  minItemCols: number
  minItemRows: number
  minItemArea: number
  maxItemArea: number
  addEmptyRowsCount: number
  rowHeightRatio: number
  margin: number
  outerMargin: boolean
  outerMarginTop: number | null
  outerMarginRight: number | null
  outerMarginBottom: number | null
  outerMarginLeft: number | null
  useTransformPositioning: boolean
  scrollSensitivity: number
  scrollSpeed: number
  draggable: Draggable
  resizable: ResizableType
  swap: boolean
  swapWhileDragging: boolean
  pushItems: boolean
  disablePushOnDrag: boolean
  disablePushOnResize: boolean
  disableAutoPositionOnConflict: boolean
  pushDirections: PushDirectionsType
  pushResizeItems: boolean
  displayGrid: DisplayGridEnum
  disableWindowResize: boolean
  disableWarnings: boolean
  scrollToNewItems: boolean
  disableScrollHorizontal?: boolean
  disableScrollVertical?: boolean
  enableBoundaryControl?: boolean
  enableEmptyCellClick: boolean
  enableEmptyCellContextMenu: boolean
  enableEmptyCellDrop: boolean
  enableEmptyCellDrag: boolean
  enableOccupiedCellDrop: boolean
  emptyCellDragMaxCols: number
  emptyCellDragMaxRows: number
  ignoreMarginInRow: boolean
  dirType: DirEnum
  api: {
    resize: () => void
    optionsChanged: () => void
    getNextPossiblePosition: (newItem: GridsterItemType) => boolean
    getFirstPossiblePosition: (item: GridsterItemType) => GridsterItemType
    getLastPossiblePosition: (item: GridsterItemType) => GridsterItemType
    getItemComponent: (
      item: GridsterItemType
    ) => GridsterItemComponentInterface | undefined
  }

  [propName: string]: any
}
