import type { GridsterCollision } from '../layout/useGridsterCollision'
import type { GridsterCompact } from '../layout/useGridsterCompact'
import type { GridsterCoordinates } from '../layout/useGridsterCoordinates'
import type { GridsterDimensions } from '../layout/useGridsterDimensions'
import type { GridsterLayout } from '../layout/useGridsterLayout'
import type { GridsterScheduler } from '../layout/useGridsterScheduler'
import type { GridsterRenderer } from '../rendering/useGridsterRenderer'
import type { GridsterStore } from '../store/createGridsterStore'
import { useGridsterCollision } from '../layout/useGridsterCollision'
import { useGridsterCompact } from '../layout/useGridsterCompact'
import { useGridsterCoordinates } from '../layout/useGridsterCoordinates'
import { useGridsterDimensions } from '../layout/useGridsterDimensions'
import { useGridsterLayout } from '../layout/useGridsterLayout'
import { useGridsterScheduler } from '../layout/useGridsterScheduler'
import { useGridsterRenderer } from '../rendering/useGridsterRenderer'

export interface GridsterLayoutModules {
  compact: GridsterCompact
  collision: GridsterCollision
  coordinates: GridsterCoordinates
  dimensions: GridsterDimensions
  gridRenderer: GridsterRenderer
  layout: GridsterLayout
  scheduler: GridsterScheduler
}

export function useGridsterLayoutModules(gridster: GridsterStore): GridsterLayoutModules {
  return {
    compact: useGridsterCompact(gridster),
    collision: useGridsterCollision(gridster),
    coordinates: useGridsterCoordinates(gridster),
    dimensions: useGridsterDimensions(gridster),
    gridRenderer: useGridsterRenderer(gridster),
    layout: useGridsterLayout(gridster),
    scheduler: useGridsterScheduler(gridster),
  }
}
