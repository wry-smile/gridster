import type { GridsterStore } from './createGridsterStore'
import { useGridsterApi } from './useGridsterApi'

export function initializeGridsterStore(gridster: GridsterStore): void {
  const { mergedOptions } = gridster.config

  gridster.columns = mergedOptions.minCols
  gridster.rows = mergedOptions.minRows + mergedOptions.addEmptyRowsCount
  gridster.runtime.calculateLayout$ = gridster.modules.scheduler.calculateLayout$
  gridster.syncLayoutState()
  gridster.runtime.api = useGridsterApi(gridster)
}
