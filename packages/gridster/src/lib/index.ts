import type { Ref } from 'vue'

import type { GridsterInstance } from './composables/store/createGridsterPublicApi'
import type { GridsterConfig } from './config/gridsterConfig'
import { useGridster as useGridsterInternal } from './composables/store/useGridster'
import './styles.css'

export { default as Gridster } from './components/Gridster.vue'
export { default as GridsterItem } from './components/GridsterItem.vue'
export type {
  GridsterDragEventPayload,
  GridsterDropOverItemsEventPayload,
  GridsterEmptyCellDropEventPayload,
  GridsterEmptyCellEventPayload,
  GridsterEventPayload,
  GridsterInitEventPayload,
  GridsterItemValidateEventPayload,
} from './composables/events/useGridsterHooks'

export type GridsterUseOptions = GridsterConfig | Ref<GridsterConfig | undefined>
export const useGridster = useGridsterInternal as {
  (options: GridsterUseOptions): GridsterInstance
  (): GridsterInstance
}
export type { GridsterItemEventPayload } from './composables/items/createGridsterItem'

export type { GridsterItemController } from './composables/items/createGridsterItemController'
export { useGridsterItem } from './composables/items/useGridsterItemContext'
export type { GridsterInstance, GridsterOptionsUpdater } from './composables/store/createGridsterPublicApi'
export { CompactType, DirTypes, DisplayGrid, GridType } from './config/gridsterConfig'
export type {
  compactTypes,
  dirTypes,
  displayGrids,
  Draggable,
  GridsterApi,
  GridsterConfig,
  GridsterConfigStrict,
  gridTypes,
  PushDirections,
  Resizable,
} from './config/gridsterConfig'

export { GridsterConfigService } from './config/gridsterConfig.constant'
export type { GridsterItemConfig, ResizableHandles } from './types/gridsterItemConfig'
