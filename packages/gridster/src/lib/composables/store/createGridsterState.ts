import type { Ref, ShallowRef } from 'vue'
import type { GridsterRender } from '../../adapters/vueRenderer'
import type { GridsterConfigStrict } from '../../config/gridsterConfig'
import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterItem } from '../items/createGridsterItem'
import { ref, shallowRef } from 'vue'
import { createGridsterRender } from '../../adapters/vueRenderer'

export interface GridsterLayoutState {
  columnsLength: number
  rowsLength: number
  mobile: boolean
  dragInProgress: boolean
}

export interface GridsterStateRefs {
  movingItem: ShallowRef<GridsterItemConfig | null>
  mobile: Ref<boolean>
  curWidth: Ref<number>
  curHeight: Ref<number>
  columns: Ref<number>
  rows: Ref<number>
  curColWidth: Ref<number>
  curRowHeight: Ref<number>
  dragInProgress: Ref<boolean>
}

export interface GridsterState {
  rootEl: ShallowRef<HTMLElement>
  refs: GridsterStateRefs
  gridColumns: ShallowRef<unknown[]>
  gridRows: ShallowRef<unknown[]>
  render: GridsterRender
  layoutState: ShallowRef<GridsterLayoutState>
}

export interface GridsterRendererState {
  config: {
    $options: () => GridsterConfigStrict
  }
  mobile: boolean
  curWidth: number
  curColWidth: number
  curRowHeight: number
  rows: number
  columns: number
  gridRows: unknown[]
  gridColumns: unknown[]
  render: GridsterRender
}

export interface GridsterCompactState {
  config: {
    $options: () => GridsterConfigStrict
  }
  runtime: {
    grid: GridsterItem[]
  }
  columns: number
  checkCollision: (item: GridsterItemConfig) => GridsterItem | boolean
}

export function createGridsterState(el: HTMLElement): GridsterState {
  return {
    rootEl: shallowRef(el),
    refs: {
      movingItem: shallowRef(null),
      mobile: ref(false),
      curWidth: ref(0),
      curHeight: ref(0),
      columns: ref(0),
      rows: ref(0),
      curColWidth: ref(0),
      curRowHeight: ref(0),
      dragInProgress: ref(false),
    },
    gridColumns: shallowRef([]),
    gridRows: shallowRef([]),
    render: createGridsterRender(),
    layoutState: shallowRef({
      columnsLength: 0,
      rowsLength: 0,
      mobile: false,
      dragInProgress: false,
    }),
  }
}
