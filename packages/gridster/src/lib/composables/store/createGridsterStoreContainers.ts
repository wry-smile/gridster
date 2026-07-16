import type { GridsterEvents } from '../events/useGridsterEvents'
import type { GridsterHookActions } from '../events/useGridsterHooks'
import type { GridsterState } from './createGridsterState'
import type { GridsterConfigController } from './useGridsterConfig'
import type { GridsterOptionsSource } from './useGridsterOptions'
import type { GridsterRuntime } from './useGridsterRuntime'
import { createGridsterEvents, useGridsterEventActions } from '../events/useGridsterEvents'
import { createGridsterState } from './createGridsterState'
import { createGridsterConfig } from './useGridsterConfig'
import { createGridsterRuntime } from './useGridsterRuntime'

export interface GridsterStoreContainers {
  state: GridsterState
  events: GridsterEvents
  hookActions: GridsterHookActions
  config: GridsterConfigController
  runtime: GridsterRuntime
}

export function createGridsterStoreContainers(options: GridsterOptionsSource, el: HTMLElement): GridsterStoreContainers {
  const state = createGridsterState(el)
  const events = createGridsterEvents()

  return {
    state,
    events,
    hookActions: useGridsterEventActions(events),
    config: createGridsterConfig(options),
    runtime: createGridsterRuntime(),
  }
}
