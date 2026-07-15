import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterActions } from '../actions/useGridsterActions'
import type { GridsterEvents } from '../events/useGridsterEvents'
import type { GridsterHookActions } from '../events/useGridsterHooks'
import type { GridsterModules } from '../modules/useGridsterModules'
import type { GridsterState } from './createGridsterState'
import type { GridsterStoreContainers } from './createGridsterStoreContainers'
import type { GridsterConfigController } from './useGridsterConfig'
import type { GridsterOptionsSource } from './useGridsterOptions'
import type { GridsterRuntime } from './useGridsterRuntime'
import type { GridsterStateAccessors } from './useGridsterStateAccessors'
import { useGridsterActions } from '../actions/useGridsterActions'
import { useGridsterModules } from '../modules/useGridsterModules'
import { createGridsterStoreContainers } from './createGridsterStoreContainers'
import { initializeGridsterStore } from './initializeGridsterStore'
import { useGridsterStateAccessors } from './useGridsterStateAccessors'

export interface GridsterPreviewBridge {
  previewStyle: (item: GridsterItemConfig | null) => void
}

export interface GridsterStore extends GridsterStateAccessors, GridsterActions, GridsterHookActions {
  readonly state: GridsterState
  events: GridsterEvents
  config: GridsterConfigController
  modules: GridsterModules
  runtime: GridsterRuntime
}

export type Gridster = GridsterStore

export function createGridsterStore(options: GridsterOptionsSource, el: HTMLElement): GridsterStore {
  const containers = createGridsterStoreContainers(options, el)
  let gridster: GridsterStore

  const actions = useGridsterActions(() => gridster)
  const stateAccessors = useGridsterStateAccessors(() => gridster, containers.state)

  gridster = createGridsterStoreObject(containers, actions) as GridsterStore

  Object.defineProperties(gridster, Object.getOwnPropertyDescriptors(stateAccessors))

  gridster.modules = useGridsterModules(gridster)

  initializeGridsterStore(gridster)

  return gridster
}

function createGridsterStoreObject(
  containers: GridsterStoreContainers,
  actions: GridsterActions,
): Omit<GridsterStore, keyof GridsterStateAccessors> {
  return {
    state: containers.state,
    events: containers.events,
    config: containers.config,
    modules: null! as GridsterModules,
    runtime: containers.runtime,
    ...containers.hookActions,
    ...actions,
  }
}
