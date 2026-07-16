import type { EventHook } from '../events/useEventHook'
import type { GridsterItemEventPayload } from './createGridsterItem'
import { createEventHook } from '../events/useEventHook'

export interface GridsterItemEvents {
  itemInit: EventHook<GridsterItemEventPayload>
  itemChange: EventHook<GridsterItemEventPayload>
  itemResize: EventHook<GridsterItemEventPayload>
  stateChange: EventHook<void>
}

export function createGridsterItemEvents(): GridsterItemEvents {
  return {
    itemInit: createEventHook<GridsterItemEventPayload>(),
    itemChange: createEventHook<GridsterItemEventPayload>(),
    itemResize: createEventHook<GridsterItemEventPayload>(),
    stateChange: createEventHook<void>(),
  }
}
