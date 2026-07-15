import type { GridsterStore } from '../store/createGridsterStore'
import type { GridsterInteractionModules } from './useGridsterInteractionModules'
import type { GridsterLayoutModules } from './useGridsterLayoutModules'
import { useGridsterInteractionModules } from './useGridsterInteractionModules'
import { useGridsterLayoutModules } from './useGridsterLayoutModules'

export interface GridsterModules extends GridsterInteractionModules, GridsterLayoutModules {}

export function useGridsterModules(gridster: GridsterStore): GridsterModules {
  return {
    ...useGridsterInteractionModules(gridster),
    ...useGridsterLayoutModules(gridster),
  }
}
