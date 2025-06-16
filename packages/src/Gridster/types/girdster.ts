import type { Fn, Nullable } from '@wry-smile/utils'
import type { Ref, ShallowRef, UnwrapNestedRefs } from 'vue'
import type { GridsterItemComponentInterface } from '../../GridsterItem/types/gridsterItem'
import type { GridsterItemType } from '../../GridsterItem/types/props'
import type { GridsterCompact } from '../hooks/useGridsterCompact'
import type { GridsterEmptyCell } from '../hooks/useGridsterEmptyCell'
import type { GridsterRenderer } from '../hooks/useGridsterRenderer'
import type { Gridster$OptionsType } from './options'
import type { GridsterPropsType } from './props'

export interface GridsterComponentBase {
  $options: UnwrapNestedRefs<Gridster$OptionsType>
  grids: ShallowRef<GridsterItemComponentInterface[]>
  checkCollision: (
    item: GridsterItemType
  ) => GridsterItemComponentInterface | boolean
  checkCollisionForSwaping: (
    item: GridsterItemType
  ) => GridsterItemComponentInterface | boolean
  positionXToPixels: (x: number) => number
  pixelsToPositionX: (
    x: number,
    roundingMethod: (x: number) => number,
    noLimit?: boolean
  ) => number
  positionYToPixels: (y: number) => number
  pixelsToPositionY: (
    y: number,
    roundingMethod: (x: number) => number,
    noLimit?: boolean
  ) => number
  findItemWithItem: (
    item: GridsterItemType
  ) => GridsterItemComponentInterface | boolean
  findItemsWithItem: (item: GridsterItemType) => GridsterItemComponentInterface[]
  checkGridCollision: (item: GridsterItemType) => boolean
  checkCollisionTwoItems: (item: GridsterItemType, item2: GridsterItemType) => boolean
  getItemComponent: (
    item: GridsterItemType
  ) => GridsterItemComponentInterface | undefined
  gridsterElRef: ShallowRef<Nullable<HTMLDivElement>>
  options: GridsterPropsType
  calculateLayout: () => void
  calculateLayoutDebounce: Nullable<Fn>
  updateGrid: () => void
  movingItem: ShallowRef<GridsterItemType | null>
  addItem: (itemComponent: GridsterItemComponentInterface) => void
  removeItem: (itemComponent: GridsterItemComponentInterface) => void
  previewStyle: (drag?: boolean) => void
  mobile: Ref<boolean>
  currentWidth: Ref<number>
  currentHeight: Ref<number>
  columns: Ref<number>
  rows: Ref<number>
  currentColWidth: Ref<number>
  currentRowHeight: Ref<number>
  windowResize: Nullable<Fn>
  setGridDimensions: () => void
  dragInProgress: Ref<boolean>
  gridRows: Ref<number[]>
  gridColumns: Ref<number[]>
}

export interface GridsterComponentInterface extends GridsterComponentBase {
  gridRenderer: GridsterRenderer
  compact: GridsterCompact
  emptyCell: GridsterEmptyCell
}
