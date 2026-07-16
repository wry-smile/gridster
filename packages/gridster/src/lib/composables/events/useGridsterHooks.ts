import type { GridsterApi } from '../../config/gridsterConfig'
import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterItemEventPayload } from '../items/createGridsterItem'
import type { Gridster } from '../store/createGridsterStore'
import type { EventHook } from './useEventHook'
import { createEventHook } from './useEventHook'

export interface GridsterEventPayload {
  gridster: Gridster
}

export interface GridsterInitEventPayload extends GridsterEventPayload {
  api: GridsterApi
}

export interface GridsterItemValidateEventPayload {
  item: GridsterItemConfig
  valid: boolean
}

export interface GridsterDragEventPayload extends GridsterItemEventPayload {
  event: MouseEvent
}

export interface GridsterDropOverItemsEventPayload {
  source: GridsterItemConfig
  target: GridsterItemConfig
  gridster: Gridster
}

export interface GridsterEmptyCellEventPayload {
  event: MouseEvent
  item: GridsterItemConfig
}

export interface GridsterEmptyCellDropEventPayload {
  event: DragEvent
  item: GridsterItemConfig
}

export interface GridsterHooks {
  init: EventHook<GridsterInitEventPayload>
  destroy: EventHook<GridsterEventPayload>
  gridSizeChanged: EventHook<GridsterEventPayload>
  itemInit: EventHook<GridsterItemEventPayload>
  itemChange: EventHook<GridsterItemEventPayload>
  itemResize: EventHook<GridsterItemEventPayload>
  itemRemoved: EventHook<GridsterItemEventPayload>
  itemValidate: EventHook<GridsterItemValidateEventPayload>
  dragStart: EventHook<GridsterDragEventPayload>
  dragStop: EventHook<GridsterDragEventPayload>
  resizeStart: EventHook<GridsterDragEventPayload>
  resizeStop: EventHook<GridsterDragEventPayload>
  dropOverItems: EventHook<GridsterDropOverItemsEventPayload>
  emptyCellClick: EventHook<GridsterEmptyCellEventPayload>
  emptyCellContextMenu: EventHook<GridsterEmptyCellEventPayload>
  emptyCellDrop: EventHook<GridsterEmptyCellDropEventPayload>
  emptyCellDrag: EventHook<GridsterEmptyCellEventPayload>
}

export interface GridsterHookActions {
  onInit: (handler: (payload: GridsterInitEventPayload) => void) => () => void
  onDestroy: (handler: (payload: GridsterEventPayload) => void) => () => void
  onGridSizeChanged: (handler: (payload: GridsterEventPayload) => void) => () => void
  onItemInit: (handler: (payload: GridsterItemEventPayload) => void) => () => void
  onItemChange: (handler: (payload: GridsterItemEventPayload) => void) => () => void
  onItemResize: (handler: (payload: GridsterItemEventPayload) => void) => () => void
  onItemRemoved: (handler: (payload: GridsterItemEventPayload) => void) => () => void
  onItemValidate: (handler: (payload: GridsterItemValidateEventPayload) => void) => () => void
  onDragStart: (handler: (payload: GridsterDragEventPayload) => void) => () => void
  onDragStop: (handler: (payload: GridsterDragEventPayload) => void) => () => void
  onResizeStart: (handler: (payload: GridsterDragEventPayload) => void) => () => void
  onResizeStop: (handler: (payload: GridsterDragEventPayload) => void) => () => void
  onDropOverItems: (handler: (payload: GridsterDropOverItemsEventPayload) => void) => () => void
  onEmptyCellClick: (handler: (payload: GridsterEmptyCellEventPayload) => void) => () => void
  onEmptyCellContextMenu: (handler: (payload: GridsterEmptyCellEventPayload) => void) => () => void
  onEmptyCellDrop: (handler: (payload: GridsterEmptyCellDropEventPayload) => void) => () => void
  onEmptyCellDrag: (handler: (payload: GridsterEmptyCellEventPayload) => void) => () => void
}

export function createGridsterHooks(): GridsterHooks {
  return {
    init: createEventHook<GridsterInitEventPayload>(),
    destroy: createEventHook<GridsterEventPayload>(),
    gridSizeChanged: createEventHook<GridsterEventPayload>(),
    itemInit: createEventHook<GridsterItemEventPayload>(),
    itemChange: createEventHook<GridsterItemEventPayload>(),
    itemResize: createEventHook<GridsterItemEventPayload>(),
    itemRemoved: createEventHook<GridsterItemEventPayload>(),
    itemValidate: createEventHook<GridsterItemValidateEventPayload>(),
    dragStart: createEventHook<GridsterDragEventPayload>(),
    dragStop: createEventHook<GridsterDragEventPayload>(),
    resizeStart: createEventHook<GridsterDragEventPayload>(),
    resizeStop: createEventHook<GridsterDragEventPayload>(),
    dropOverItems: createEventHook<GridsterDropOverItemsEventPayload>(),
    emptyCellClick: createEventHook<GridsterEmptyCellEventPayload>(),
    emptyCellContextMenu: createEventHook<GridsterEmptyCellEventPayload>(),
    emptyCellDrop: createEventHook<GridsterEmptyCellDropEventPayload>(),
    emptyCellDrag: createEventHook<GridsterEmptyCellEventPayload>(),
  }
}

export function useGridsterHookActions(hooks: GridsterHooks): GridsterHookActions {
  return {
    onInit: hooks.init.on,
    onDestroy: hooks.destroy.on,
    onGridSizeChanged: hooks.gridSizeChanged.on,
    onItemInit: hooks.itemInit.on,
    onItemChange: hooks.itemChange.on,
    onItemResize: hooks.itemResize.on,
    onItemRemoved: hooks.itemRemoved.on,
    onItemValidate: hooks.itemValidate.on,
    onDragStart: hooks.dragStart.on,
    onDragStop: hooks.dragStop.on,
    onResizeStart: hooks.resizeStart.on,
    onResizeStop: hooks.resizeStop.on,
    onDropOverItems: hooks.dropOverItems.on,
    onEmptyCellClick: hooks.emptyCellClick.on,
    onEmptyCellContextMenu: hooks.emptyCellContextMenu.on,
    onEmptyCellDrop: hooks.emptyCellDrop.on,
    onEmptyCellDrag: hooks.emptyCellDrag.on,
  }
}
