import { GridsterItemComponentInterface } from "../../GridsterItem/types/gridsterItem";
import { CompactTypeEnum, DirEnum, DisplayGridEnum, GridTypeEnum } from "../enum";
import { useGridsterInstance } from "../hooks/useGridsterInstance";
import { Draggable, GridsterItem } from "./props";

export interface Gridster$OptionsType {
  gridType: GridTypeEnum;
  scale?: number;
  fixedColWidth: number;
  fixedRowHeight: number;
  keepFixedHeightInMobile: boolean;
  keepFixedWidthInMobile: boolean;
  setGridSize: boolean;
  compactType: CompactTypeEnum;
  mobileBreakpoint: number;
  useBodyForBreakpoint: boolean;
  allowMultiLayer: boolean;
  defaultLayerIndex: number;
  maxLayerIndex: number;
  baseLayerIndex: number;
  minCols: number;
  maxCols: number;
  minRows: number;
  maxRows: number;
  defaultItemCols: number;
  defaultItemRows: number;
  maxItemCols: number;
  maxItemRows: number;
  minItemCols: number;
  minItemRows: number;
  minItemArea: number;
  maxItemArea: number;
  addEmptyRowsCount: number;
  rowHeightRatio: number;
  margin: number;
  outerMargin: boolean;
  outerMarginTop: number | null;
  outerMarginRight: number | null;
  outerMarginBottom: number | null;
  outerMarginLeft: number | null;
  useTransformPositioning: boolean;
  scrollSensitivity: number;
  scrollSpeed: number;
  draggable: Draggable;
  resizable: ResizableType;
  swap: boolean;
  swapWhileDragging: boolean;
  pushItems: boolean;
  disablePushOnDrag: boolean;
  disablePushOnResize: boolean;
  disableAutoPositionOnConflict: boolean;
  pushDirections: PushDirectionsType;
  pushResizeItems: boolean;
  displayGrid: DisplayGridEnum;
  disableWindowResize: boolean;
  disableWarnings: boolean;
  scrollToNewItems: boolean;
  disableScrollHorizontal?: boolean;
  disableScrollVertical?: boolean;
  enableBoundaryControl?: boolean;
  enableEmptyCellClick: boolean;
  enableEmptyCellContextMenu: boolean;
  enableEmptyCellDrop: boolean;
  enableEmptyCellDrag: boolean;
  enableOccupiedCellDrop: boolean;
  emptyCellDragMaxCols: number;
  emptyCellDragMaxRows: number;
  ignoreMarginInRow: boolean;
  dirType: DirEnum;
  api: {
    resize: () => void;
    optionsChanged: () => void;
    getNextPossiblePosition: (newItem: GridsterItem) => boolean;
    getFirstPossiblePosition: (item: GridsterItem) => GridsterItem;
    getLastPossiblePosition: (item: GridsterItem) => GridsterItem;
    getItemComponent: (
      item: GridsterItem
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
