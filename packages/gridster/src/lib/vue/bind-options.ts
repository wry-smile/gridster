import type { GridsterConfig } from '../core/gridster-config'
import type { GridsterItemConfig } from '../core/gridster-item-config'
import type { provideHost } from './context'

export function bindOptions(
  context: ReturnType<typeof provideHost>,
  managed: boolean,
  select: (items: GridsterItemConfig[]) => void,
): GridsterConfig {
  const { hooks } = context.events
  const source = context.options.value
  return {
    ...source,
    items: source.items ?? (managed ? context.list : undefined),
    selectable: {
      ...source.selectable,
      change(selected, grid) {
        source.selectable?.change?.(selected, grid)
        select(selected)
      },
    },
    initCallback(gridster, api) {
      source.initCallback?.(gridster, api)
      hooks.init.trigger({ gridster, api })
    },
    destroyCallback(gridster) {
      source.destroyCallback?.(gridster)
      hooks.destroy.trigger({ gridster })
    },
    gridSizeChangedCallback(gridster) {
      source.gridSizeChangedCallback?.(gridster)
      hooks.gridSizeChanged.trigger({ gridster })
    },
    itemInitCallback(item, itemComponent) {
      source.itemInitCallback?.(item, itemComponent)
      hooks.itemInit.trigger({ item, itemComponent })
    },
    itemChangeCallback(item, itemComponent, previous) {
      source.itemChangeCallback?.(item, itemComponent, previous)
      hooks.itemChange.trigger({ item, itemComponent, previous })
    },
    itemPushCallback(item, itemComponent, place) {
      source.itemPushCallback?.(item, itemComponent, place)
      hooks.itemPush.trigger({ item, itemComponent, place })
    },
    itemResizeCallback(item, itemComponent) {
      source.itemResizeCallback?.(item, itemComponent)
      hooks.itemResize.trigger({ item, itemComponent })
    },
    itemRemovedCallback(item, itemComponent) {
      source.itemRemovedCallback?.(item, itemComponent)
      hooks.itemRemoved.trigger({ item, itemComponent })
    },
    itemValidateCallback:
      source.itemValidateCallback &&
      ((item) => {
        const valid = source.itemValidateCallback!(item)
        hooks.itemValidate.trigger({ item, valid })
        return valid
      }),
    draggable: {
      ...source.draggable,
      start(item, itemComponent, event) {
        source.draggable?.start?.(item, itemComponent, event)
        hooks.dragStart.trigger({ item, itemComponent, event })
      },
      dropOverItemsCallback(sourceItem, target, gridster) {
        source.draggable?.dropOverItemsCallback?.(sourceItem, target, gridster)
        hooks.dropOverItems.trigger({ source: sourceItem, target, gridster })
      },
    },
    resizable: {
      ...source.resizable,
      start(item, itemComponent, event) {
        source.resizable?.start?.(item, itemComponent, event)
        hooks.resizeStart.trigger({ item, itemComponent, event })
      },
    },
    emptyCellClickCallback:
      source.emptyCellClickCallback || hooks.emptyCellClick.hasHandlers()
        ? (event, item) => {
            source.emptyCellClickCallback?.(event, item)
            hooks.emptyCellClick.trigger({ event, item })
          }
        : undefined,
    emptyCellDropCallback:
      source.emptyCellDropCallback || hooks.emptyCellDrop.hasHandlers()
        ? (event, item) => {
            source.emptyCellDropCallback?.(event, item)
            hooks.emptyCellDrop.trigger({ event, item })
          }
        : undefined,
    emptyCellDragCallback:
      source.emptyCellDragCallback || hooks.emptyCellDrag.hasHandlers()
        ? (event, item) => {
            source.emptyCellDragCallback?.(event, item)
            hooks.emptyCellDrag.trigger({ event, item })
          }
        : undefined,
    emptyCellContextMenuCallback:
      source.emptyCellContextMenuCallback || hooks.emptyCellContextMenu.hasHandlers()
        ? (event, item) => {
            source.emptyCellContextMenuCallback?.(event, item)
            hooks.emptyCellContextMenu.trigger({ event, item })
          }
        : undefined,
  }
}
