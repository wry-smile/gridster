import type { ShallowRef } from 'vue'
import type { GridsterApi } from '../../config/gridsterConfig'
import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterItem } from '../items/createGridsterItem'
import type { GridsterSubject } from '../layout/useGridsterScheduler'
import type { GridsterPreviewBridge } from './createGridsterStore'
import { shallowRef } from 'vue'

export interface GridsterRuntime {
  api: GridsterApi
  grid: GridsterItem[]
  items: ShallowRef<GridsterItemConfig[]>
  windowResize: (() => void) | null
  gridsterPreview: GridsterPreviewBridge | null
  calculateLayout$: GridsterSubject
  onGridChange: (() => void) | null
}

export function createGridsterRuntime(): GridsterRuntime {
  return {
    api: null! as GridsterApi,
    grid: [],
    items: shallowRef([]),
    windowResize: null,
    gridsterPreview: null,
    calculateLayout$: null! as GridsterSubject,
    onGridChange: null,
  }
}
