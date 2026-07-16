import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { CommonGridStyle } from '../rendering/useGridsterRendererTypes'
import type { GridsterState } from './createGridsterState'
import type { GridsterStore } from './createGridsterStore'

export interface GridsterStateAccessors {
  readonly style: CommonGridStyle
  readonly render: GridsterState['render']
  readonly layoutState: GridsterState['layoutState']
  movingItem: GridsterItemConfig | null
  el: HTMLElement
  mobile: boolean
  curWidth: number
  curHeight: number
  columns: number
  rows: number
  curColWidth: number
  curRowHeight: number
  gridColumns: unknown[]
  gridRows: unknown[]
  dragInProgress: boolean
  destroyed: boolean
}

export function useGridsterStateAccessors(getStore: () => GridsterStore, state: GridsterState): GridsterStateAccessors {
  return {
    get style(): CommonGridStyle {
      return state.render.style.value
    },

    get render() {
      return state.render
    },

    get layoutState() {
      return state.layoutState
    },

    get movingItem(): GridsterItemConfig | null {
      return state.refs.movingItem.value
    },

    set movingItem(value: GridsterItemConfig | null) {
      state.refs.movingItem.value = value
    },

    get el(): HTMLElement {
      return state.rootEl.value
    },

    set el(value: HTMLElement) {
      state.rootEl.value = value
    },

    get mobile(): boolean {
      return state.refs.mobile.value
    },

    set mobile(value: boolean) {
      state.refs.mobile.value = value
    },

    get curWidth(): number {
      return state.refs.curWidth.value
    },

    set curWidth(value: number) {
      state.refs.curWidth.value = value
    },

    get curHeight(): number {
      return state.refs.curHeight.value
    },

    set curHeight(value: number) {
      state.refs.curHeight.value = value
    },

    get columns(): number {
      return state.refs.columns.value
    },

    set columns(value: number) {
      state.refs.columns.value = value
    },

    get rows(): number {
      return state.refs.rows.value
    },

    set rows(value: number) {
      state.refs.rows.value = value
    },

    get curColWidth(): number {
      return state.refs.curColWidth.value
    },

    set curColWidth(value: number) {
      state.refs.curColWidth.value = value
    },

    get curRowHeight(): number {
      return state.refs.curRowHeight.value
    },

    set curRowHeight(value: number) {
      state.refs.curRowHeight.value = value
    },

    get gridColumns(): unknown[] {
      return state.gridColumns.value
    },

    set gridColumns(value: unknown[]) {
      state.gridColumns.value = value
    },

    get gridRows(): unknown[] {
      return state.gridRows.value
    },

    set gridRows(value: unknown[]) {
      state.gridRows.value = value
    },

    get dragInProgress(): boolean {
      return state.refs.dragInProgress.value
    },

    set dragInProgress(value: boolean) {
      state.refs.dragInProgress.value = value
    },

    get destroyed(): boolean {
      return getStore().modules.scheduler.isDestroyed()
    },

    set destroyed(value: boolean) {
      getStore().modules.scheduler.setDestroyed(value)
    },
  }
}
