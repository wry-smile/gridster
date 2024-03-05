import { Ref, ShallowRef, UnwrapNestedRefs } from "vue";
import { Gridster$OptionsType } from "./options";
import { GridsterItemComponentInterface } from "../../GridsterItem/types/gridsterItem";
import { GridsterItem, GridsterPropsType } from "./props";
import { Fn, Nullable } from "@wry-smile/utils";
import { GridsterCompact } from "../hooks/useGridsterCompact";
import { GridsterRenderer } from "../hooks/useGridsterRenderer";
import { GridsterEmptyCell } from "../hooks/useGridsterEmptyCell";

export interface GridsterComponentInterface {
  $options: UnwrapNestedRefs<Gridster$OptionsType>;
  grids: ShallowRef<GridsterItemComponentInterface[]>;
  checkCollision: (
    item: GridsterItem
  ) => GridsterItemComponentInterface | boolean;
  checkCollisionForSwaping: (
    item: GridsterItem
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
    item: GridsterItem
  ) => GridsterItemComponentInterface | boolean;
  findItemsWithItem: (item: GridsterItem) => GridsterItemComponentInterface[];
  checkGridCollision: (item: GridsterItem) => boolean;
  checkCollisionTwoItems: (item: GridsterItem, item2: GridsterItem) => boolean;
  getItemComponent: (
    item: GridsterItem
  ) => GridsterItemComponentInterface | undefined;
  gridsterElRef: ShallowRef<Nullable<HTMLDivElement>>;
  gridRenderer: Nullable<GridsterRenderer> 
  options: GridsterPropsType;
  
  calculateLayout: () => void
  calculateLayoutDebounce: Nullable<Fn>
  updateGrid: () => void;
  movingItem: ShallowRef<GridsterItem | null>;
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
