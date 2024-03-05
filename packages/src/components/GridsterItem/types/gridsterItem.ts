import { Ref, ShallowRef, UnwrapNestedRefs } from "vue"
import { GridsterDraggable } from "../hooks/useGridsterDraggable"
import { GridsterItemType } from "./props"
import { Nullable } from "@wry-smile/utils"
import { GridsterResizable } from "../hooks/useGridsterResizable"

export interface GridsterItemComponentInterface {
  gridsterItemElRef: ShallowRef<Nullable<HTMLDivElement>>
  item: GridsterItemType
  $item: UnwrapNestedRefs<GridsterItemType>
  top: Ref<number>
  left: Ref<number>
  width: Ref<number>
  height: Ref<number>
  drag: GridsterDraggable | null
  resize: GridsterResizable | null
  notPlaced: Ref<boolean>
  updateOptions: () => void
  itemChanged: () => void
  setSize: () => void
  checkItemChanges: (newValue: GridsterItemType, oldValue: GridsterItemType) => void
  canBeDragged: () => boolean
  canBeResized: () => boolean
  getResizableHandles: () => ResizableHandlesType
  bringToFront: (offset: number) => void
  sendToBack: (v: number) => void
  updateItem: (item: Partial<GridsterItemType>) => void
}

export type ResizableHandlesType = Required<Record<'s' | 'e' | 'n' | 'w' | 'se' | 'ne' | 'sw' | 'nw', boolean>>
