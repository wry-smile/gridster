import { CSSProperties } from "vue";
import { CompactTypeEnum, DirEnum, DisplayGridEnum, GridTypeEnum } from "../enum";
import { GridsterComponentInterface } from "./girdster";
import { GridsterItemType } from "../../GridsterItem/types/props";
import { GridsterItemComponentInterface } from "../../GridsterItem/types/gridsterItem";

export interface GridsterPropsType {
  gridType?: GridTypeEnum
  scale?: number
  fixedColWidth?: number
  fixedRowHeight?: number
  keepFixedHeightInMobile?: boolean
  keepFixedWidthInMobile?: boolean;
  setGridSize?: boolean;
  compactType?: CompactTypeEnum;
  mobileBreakpoint?: number;
  allowMultiLayer?: boolean;
  defaultLayerIndex?: number;
  maxLayerIndex?: number;
  baseLayerIndex?: number;
  minCols?: number;
  maxCols?: number;
  minRows?: number;
  maxRows?: number;
  defaultItemCols?: number;
  defaultItemRows?: number;
  maxItemCols?: number;
  maxItemRows?: number;
  minItemCols?: number;
  minItemRows?: number;
  minItemArea?: number;
  maxItemArea?: number;
  addEmptyRowsCount?: number;
  rowHeightRatio?: number;
  margin?: number;
  outerMargin?: boolean;
  outerMarginTop?: number | null;
  outerMarginRight?: number | null;
  outerMarginBottom?: number | null;
  outerMarginLeft?: number | null;
  useTransformPositioning?: boolean;
  scrollSensitivity?: number | null;
  scrollSpeed?: number;
  initCallback?: (gridster: GridsterComponentInterface) => void;
  destroyCallback?: (gridster: GridsterComponentInterface) => void;
  gridSizeChangedCallback?: (gridster: GridsterComponentInterface) => void;
  itemChangeCallback?: (
    item: GridsterItemType,
    itemComponent: GridsterItemComponentInterface
  ) => void;
  itemResizeCallback?: (
    item: GridsterItemType,
    itemComponent: GridsterItemComponentInterface
  ) => void;
  itemInitCallback?: (
    item: GridsterItemType,
    itemComponent: GridsterItemComponentInterface
  ) => void;
  itemRemovedCallback?: (
    item: GridsterItemType,
    itemComponent: GridsterItemComponentInterface
  ) => void;
  itemValidateCallback?: (item: GridsterItemType) => boolean;
  draggable?: Draggable;
  resizable?: Resizable;
  swap?: boolean;
  swapWhileDragging?: boolean;
  pushItems?: boolean;
  disablePushOnDrag?: boolean;
  disablePushOnResize?: boolean;
  disableAutoPositionOnConflict?: boolean;
  pushDirections?: PushDirections;
  pushResizeItems?: boolean;
  displayGrid?: DisplayGridEnum;
  disableWindowResize?: boolean;
  disableWarnings?: boolean;
  scrollToNewItems?: boolean;
  disableScrollHorizontal?: boolean;
  disableScrollVertical?: boolean;
  enableBoundaryControl?: boolean;
  enableEmptyCellClick?: boolean;
  enableEmptyCellContextMenu?: boolean;
  enableEmptyCellDrop?: boolean;
  enableEmptyCellDrag?: boolean;
  enableOccupiedCellDrop?: boolean;
  emptyCellClickCallback?: (event: MouseEvent, item: GridsterItemType) => void;
  emptyCellContextMenuCallback?: (
    event: MouseEvent,
    item: GridsterItemType
  ) => void;
  emptyCellDropCallback?: (event: DragEvent, item: GridsterItemType) => void;
  emptyCellDragCallback?: (event: MouseEvent, item: GridsterItemType) => void;
  emptyCellDragMaxCols?: number;
  emptyCellDragMaxRows?: number;
  ignoreMarginInRow?: boolean;
  dirType?: DirEnum;
  api?: {
    resize?: () => void;
    optionsChanged?: () => void;
    getNextPossiblePosition?: (newItem: GridsterItemType) => boolean;
    getFirstPossiblePosition?: (item: GridsterItemType) => GridsterItemType;
    getLastPossiblePosition?: (item: GridsterItemType) => GridsterItemType;
    getItemComponent?: (
      item: GridsterItemType
    ) => GridsterItemComponentInterface | undefined;
  };

  [propName: string]: any;
}


export interface PushDirectionsType {
  north: boolean;
  east: boolean;
  south: boolean;
  west: boolean;
}

export interface PushDirections {
  north: boolean;
  east: boolean;
  south: boolean;
  west: boolean;
}

export interface DragBase {
  enabled?: boolean;
  stop?: (
    item: GridsterItemType,
    itemComponent: GridsterItemComponentInterface,
    event: MouseEvent
  ) => Promise<any> | void;
  start?: (
    item: GridsterItemType,
    itemComponent: GridsterItemComponentInterface,
    event: MouseEvent
  ) => void;
  delayStart?: number;
}

export interface Draggable extends DragBase {
  ignoreContentClass?: string;
  ignoreContent?: boolean;
  dragHandleClass?: string;
  dropOverItems?: boolean;
  dropOverItemsCallback?: (
    source: GridsterItemType,
    target: GridsterItemType,
    grid?: GridsterComponentInterface
  ) => void;
}

export interface Resizable extends DragBase {
  handles?: {
    s: boolean;
    e: boolean;
    n: boolean;
    w: boolean;
    se: boolean;
    ne: boolean;
    sw: boolean;
    nw: boolean;
  };
}

export interface DragBaseType {
  enabled?: boolean
  stop?: () => Promise<any> | void
  start?: () => void
  delayStart?: number
}

export interface ResizableType extends DragBaseType {
  handles?: {
    s: boolean;
    e: boolean;
    n: boolean;
    w: boolean;
    se: boolean;
    ne: boolean;
    sw: boolean;
    nw: boolean;
  };
}

export interface GirdsterDefineExposeType {
  addItem: (itemComponent: GridsterItemComponentInterface) => void
}

export interface CommonGridCachedStyle {
  width: number;
  height: number;
  style: CSSProperties;
}

export interface GridColumnCachedStyle extends CommonGridCachedStyle {
  left: number;
}

export interface GridRowCachedStyle extends CommonGridCachedStyle {
  top: number;
}
