import type { GridsterItemEventPayload } from '../items/createGridsterItem'
import type {
  GridsterDragEventPayload,
  GridsterDropOverItemsEventPayload,
  GridsterEmptyCellDropEventPayload,
  GridsterEmptyCellEventPayload,
  GridsterEventPayload,
  GridsterHookActions,
  GridsterHooks,
  GridsterInitEventPayload,
  GridsterItemValidateEventPayload,
} from './useGridsterHooks'
import { createGridsterHooks, useGridsterHookActions } from './useGridsterHooks'

export interface GridsterEvents {
  hooks: GridsterHooks
}

export interface GridsterEventEmitters {
  (event: 'init', payload: GridsterInitEventPayload): void
  (event: 'destroy', payload: GridsterEventPayload): void
  (event: 'grid-size-changed', payload: GridsterEventPayload): void
  (event: 'item-init', payload: GridsterItemEventPayload): void
  (event: 'item-change', payload: GridsterItemEventPayload): void
  (event: 'item-resize', payload: GridsterItemEventPayload): void
  (event: 'item-removed', payload: GridsterItemEventPayload): void
  (event: 'item-validate', payload: GridsterItemValidateEventPayload): void
  (event: 'drag-start', payload: GridsterDragEventPayload): void
  (event: 'drag-stop', payload: GridsterDragEventPayload): void
  (event: 'resize-start', payload: GridsterDragEventPayload): void
  (event: 'resize-stop', payload: GridsterDragEventPayload): void
  (event: 'drop-over-items', payload: GridsterDropOverItemsEventPayload): void
  (event: 'empty-cell-click', payload: GridsterEmptyCellEventPayload): void
  (event: 'empty-cell-context-menu', payload: GridsterEmptyCellEventPayload): void
  (event: 'empty-cell-drop', payload: GridsterEmptyCellDropEventPayload): void
  (event: 'empty-cell-drag', payload: GridsterEmptyCellEventPayload): void
}

export function createGridsterEvents(): GridsterEvents {
  return {
    hooks: createGridsterHooks(),
  }
}

export function useGridsterEventActions(events: GridsterEvents): GridsterHookActions {
  return useGridsterHookActions(events.hooks)
}

export function useGridsterEventEmitters(emit: GridsterEventEmitters, events: GridsterEvents): void {
  const { hooks } = events

  hooks.init.on(payload => emit('init', payload))
  hooks.destroy.on(payload => emit('destroy', payload))
  hooks.gridSizeChanged.on(payload => emit('grid-size-changed', payload))
  hooks.itemInit.on(payload => emit('item-init', payload))
  hooks.itemChange.on(payload => emit('item-change', payload))
  hooks.itemResize.on(payload => emit('item-resize', payload))
  hooks.itemRemoved.on(payload => emit('item-removed', payload))
  hooks.itemValidate.on(payload => emit('item-validate', payload))
  hooks.dragStart.on(payload => emit('drag-start', payload))
  hooks.dragStop.on(payload => emit('drag-stop', payload))
  hooks.resizeStart.on(payload => emit('resize-start', payload))
  hooks.resizeStop.on(payload => emit('resize-stop', payload))
  hooks.dropOverItems.on(payload => emit('drop-over-items', payload))
  hooks.emptyCellClick.on(payload => emit('empty-cell-click', payload))
  hooks.emptyCellContextMenu.on(payload => emit('empty-cell-context-menu', payload))
  hooks.emptyCellDrop.on(payload => emit('empty-cell-drop', payload))
  hooks.emptyCellDrag.on(payload => emit('empty-cell-drag', payload))
}
