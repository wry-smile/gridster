import type { GridsterOptionsController, GridsterOptionsSource } from './useGridsterOptions'
import { useGridsterOptions } from './useGridsterOptions'

export type GridsterConfigController = GridsterOptionsController

export function createGridsterConfig(optionsSource: GridsterOptionsSource): GridsterConfigController {
  return useGridsterOptions(optionsSource)
}
