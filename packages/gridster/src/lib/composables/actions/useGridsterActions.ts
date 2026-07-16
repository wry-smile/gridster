import type { GridsterStore } from '../store/createGridsterStore'
import type { GridsterCollisionActions } from './useGridsterCollisionActions'
import type { GridsterCoordinateActions } from './useGridsterCoordinateActions'
import type { GridsterItemActions } from './useGridsterItemActions'
import type { GridsterLayoutActions } from './useGridsterLayoutActions'
import type { GridsterLifecycleActions } from './useGridsterLifecycleActions'
import { useGridsterCollisionActions } from './useGridsterCollisionActions'
import { useGridsterCoordinateActions } from './useGridsterCoordinateActions'
import { useGridsterItemActions } from './useGridsterItemActions'
import { useGridsterLayoutActions } from './useGridsterLayoutActions'
import { useGridsterLifecycleActions } from './useGridsterLifecycleActions'

export interface GridsterActions
  extends GridsterLifecycleActions,
  GridsterLayoutActions,
  GridsterItemActions,
  GridsterCollisionActions,
  GridsterCoordinateActions {}

export function useGridsterActions(
  getStore: () => GridsterStore,
): GridsterActions {
  return {
    ...useGridsterLifecycleActions(getStore),
    ...useGridsterLayoutActions(getStore),
    ...useGridsterItemActions(getStore),
    ...useGridsterCollisionActions(getStore),
    ...useGridsterCoordinateActions(getStore),
  }
}
