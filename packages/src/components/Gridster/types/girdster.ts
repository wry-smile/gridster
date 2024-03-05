import { Ref, ShallowRef, UnwrapNestedRefs } from "vue";
import { Gridster$OptionsType } from "./options";
import { GridsterItemComponentInterface } from "../../GridsterItem/types/gridsterItem";
import {  GridsterPropsType } from "./props";
import { Fn, Nullable } from "@wry-smile/utils";
import { GridsterCompact } from "../hooks/useGridsterCompact";
import { GridsterRenderer } from "../hooks/useGridsterRenderer";
import { GridsterEmptyCell } from "../hooks/useGridsterEmptyCell";
import { GridsterItemType } from "../../GridsterItem/types/props";

export interface GridsterComponentInterface {
  $options: UnwrapNestedRefs<Gridster$OptionsType>;
  grids: ShallowRef<GridsterItemComponentInterface[]>;
  checkCollision: (
    item: GridsterItemType
  ) => GridsterItemComponentInterface | boolean;
  checkCollisionForSwaping: (
    item: GridsterItemType
  ) => GridsterItemComponentInterface | boolean;
  positionXToPixels: (x: number) => number;
  pixelsToPositionX: (
    x: number,
    roundingMethod: (x: number) => number,
    noLimit?: boolean
  ) => number;
  positionYToPixels: (y: number) => number;
  pixelsToPositionY: (
    y: number,
    roundingMethod: (x: number) => number,
    noLimit?: boolean
  ) => number;
  findItemWithItem: (
    item: GridsterItemType
  ) => GridsterItemComponentInterface | boolean;
  findItemsWithItem: (item: GridsterItemType) => GridsterItemComponentInterface[];
  checkGridCollision: (item: GridsterItemType) => boolean;
  checkCollisionTwoItems: (item: GridsterItemType, item2: GridsterItemType) => boolean;
  getItemComponent: (
    item: GridsterItemType
  ) => GridsterItemComponentInterface | undefined;
  gridsterElRef: ShallowRef<Nullable<HTMLDivElement>>;
  gridRenderer: Nullable<GridsterRenderer> 
  options: GridsterPropsType;
  
  calculateLayout: () => void
  calculateLayoutDebounce: Nullable<Fn>
  updateGrid: () => void;
  movingItem: ShallowRef<GridsterItemType | null>;
  addItem: (item: GridsterItemComponentInterface) => void;
  removeItem: (item: GridsterItemComponentInterface) => void;
  previewStyle: (drag?: boolean) => void;
  mobile: Ref<boolean>;
  currentWidth: Ref<number>;
  currentHeight: Ref<number>;
  columns: Ref<number>;
  rows: Ref<number>;
  currentColWidth: Ref<number>;
  currentRowHeight: Ref<number>;
  windowResize: Nullable<Fn>
  setGridDimensions: () => void;
  dragInProgress: Ref<boolean>;
  emptyCell: Nullable<GridsterEmptyCell>;
  compact: Nullable<GridsterCompact>;

  gridRows: Ref<Array<number>>;
  gridColumns: Ref<Array<number>>;
}
