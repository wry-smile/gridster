import type { GridsterEmptyCell } from '../interaction/useGridsterEmptyCell'
import type { GridsterItems } from '../items/useGridsterItems'
import type { GridsterLifecycle } from '../layout/useGridsterLifecycle'
import type { GridsterStore } from '../store/createGridsterStore'
import { useGridsterEmptyCell } from '../interaction/useGridsterEmptyCell'
import { useGridsterItems } from '../items/useGridsterItems'
import { useGridsterLifecycle } from '../layout/useGridsterLifecycle'

export interface GridsterInteractionModules {
  emptyCell: GridsterEmptyCell
  items: GridsterItems
  lifecycle: GridsterLifecycle
}

export function useGridsterInteractionModules(gridster: GridsterStore): GridsterInteractionModules {
  return {
    emptyCell: useGridsterEmptyCell(gridster),
    items: useGridsterItems(gridster),
    lifecycle: useGridsterLifecycle(gridster),
  }
}
