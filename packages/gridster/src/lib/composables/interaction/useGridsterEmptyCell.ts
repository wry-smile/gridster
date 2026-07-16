import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { Gridster } from '../store/createGridsterStore'
import { addEventListener } from '../../utils/eventListener'
import { checkContentClassForEmptyCellClickEvent, checkTouchEvent } from '../../utils/gridsterUtils'

export function useGridsterEmptyCell(gridster: Gridster) {
  let initialItem: GridsterItemConfig | null = null
  let removeEmptyCellClickListenerFn: (() => void) | null = null
  let removeEmptyCellTouchendListenerFn: (() => void) | null = null
  let removeEmptyCellContextMenuListenerFn: (() => void) | null = null
  let removeEmptyCellDropListenerFn: (() => void) | null = null
  let removeEmptyCellMousedownListenerFn: (() => void) | null = null
  let removeEmptyCellTouchstartListenerFn: (() => void) | null = null
  let removeWindowMousemoveListenerFn: (() => void) | null = null
  let removeWindowTouchmoveListenerFn: (() => void) | null = null
  let removeWindowMouseupListenerFn: (() => void) | null = null
  let removeWindowTouchendListenerFn: (() => void) | null = null
  let removeEmptyCellDragoverListenerFn: (() => void) | null = null
  let removeDocumentDragendListenerFn: (() => void) | null = null

  function destroy(): void {
    if (gridster.previewStyle) {
      gridster.previewStyle()
    }
    gridster.movingItem = null
    cleanupStaticListeners()
    cleanupDragListeners()
    initialItem = null
  }

  function updateOptions(): void {
    const options = gridster.config.options()
    const $options = gridster.config.$options()
    if ($options.enableEmptyCellClick && !removeEmptyCellClickListenerFn && (options.emptyCellClickCallback || gridster.events.hooks.emptyCellClick.hasHandlers())) {
      removeEmptyCellClickListenerFn = addEventListener(gridster.el, 'click', emptyCellClickCb)
      removeEmptyCellTouchendListenerFn = addEventListener(gridster.el, 'touchend', emptyCellClickCb)
    }
    else if (!$options.enableEmptyCellClick && removeEmptyCellClickListenerFn && removeEmptyCellTouchendListenerFn) {
      removeEmptyCellClickListenerFn()
      removeEmptyCellTouchendListenerFn()
      removeEmptyCellClickListenerFn = null
      removeEmptyCellTouchendListenerFn = null
    }
    if (
      $options.enableEmptyCellContextMenu
      && !removeEmptyCellContextMenuListenerFn
      && (options.emptyCellContextMenuCallback || gridster.events.hooks.emptyCellContextMenu.hasHandlers())
    ) {
      removeEmptyCellContextMenuListenerFn = addEventListener(gridster.el, 'contextmenu', emptyCellContextMenuCb)
    }
    else if (!$options.enableEmptyCellContextMenu && removeEmptyCellContextMenuListenerFn) {
      removeEmptyCellContextMenuListenerFn()
      removeEmptyCellContextMenuListenerFn = null
    }
    if ($options.enableEmptyCellDrop && !removeEmptyCellDropListenerFn && (options.emptyCellDropCallback || gridster.events.hooks.emptyCellDrop.hasHandlers())) {
      removeEmptyCellDropListenerFn = addEventListener(gridster.el, 'drop', emptyCellDragDrop)
      removeEmptyCellDragoverListenerFn = addEventListener(gridster.el, 'dragover', emptyCellDragOver)
      removeDocumentDragendListenerFn = addEventListener(document, 'dragend', () => {
        gridster.movingItem = null
        gridster.previewStyle()
      })
    }
    else if (
      !$options.enableEmptyCellDrop
      && removeEmptyCellDropListenerFn
      && removeEmptyCellDragoverListenerFn
      && removeDocumentDragendListenerFn
    ) {
      removeEmptyCellDropListenerFn()
      removeEmptyCellDragoverListenerFn()
      removeDocumentDragendListenerFn()
      removeEmptyCellDragoverListenerFn = null
      removeEmptyCellDropListenerFn = null
      removeDocumentDragendListenerFn = null
    }
    if ($options.enableEmptyCellDrag && !removeEmptyCellMousedownListenerFn && (options.emptyCellDragCallback || gridster.events.hooks.emptyCellDrag.hasHandlers())) {
      removeEmptyCellMousedownListenerFn = addEventListener(gridster.el, 'mousedown', emptyCellMouseDown)
      removeEmptyCellTouchstartListenerFn = addEventListener(gridster.el, 'touchstart', emptyCellMouseDown)
    }
    else if (!$options.enableEmptyCellDrag && removeEmptyCellMousedownListenerFn && removeEmptyCellTouchstartListenerFn) {
      removeEmptyCellMousedownListenerFn()
      removeEmptyCellTouchstartListenerFn()
      removeEmptyCellMousedownListenerFn = null
      removeEmptyCellTouchstartListenerFn = null
    }
  }

  function emptyCellClickCb(e: MouseEvent): void {
    if (!gridster || gridster.movingItem || checkContentClassForEmptyCellClickEvent(gridster, e)) {
      return
    }
    const item = getValidItemFromEvent(e)
    if (!item) {
      return
    }
    const options = gridster.config.options()
    if (options.emptyCellClickCallback) {
      options.emptyCellClickCallback(e, item)
    }
    gridster.events.hooks.emptyCellClick.trigger({ event: e, item })
    gridster.notifyGridChange()
  }

  function emptyCellContextMenuCb(e: MouseEvent): void {
    if (gridster.movingItem || checkContentClassForEmptyCellClickEvent(gridster, e)) {
      return
    }
    e.preventDefault()
    e.stopPropagation()
    const item = getValidItemFromEvent(e)
    if (!item) {
      return
    }
    const options = gridster.config.options()
    if (options.emptyCellContextMenuCallback) {
      options.emptyCellContextMenuCallback(e, item)
    }
    gridster.events.hooks.emptyCellContextMenu.trigger({ event: e, item })
    gridster.notifyGridChange()
  }

  function emptyCellDragDrop(e: DragEvent): void {
    const item = getValidItemFromEvent(e)
    if (!item) {
      return
    }
    const options = gridster.config.options()
    if (options.emptyCellDropCallback) {
      options.emptyCellDropCallback(e, item)
    }
    gridster.events.hooks.emptyCellDrop.trigger({ event: e, item })
    gridster.notifyGridChange()
  }

  function emptyCellDragOver(e: DragEvent): void {
    e.preventDefault()
    e.stopPropagation()
    const item = getValidItemFromEvent(e)
    if (item) {
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'move'
      }
      gridster.movingItem = item
    }
    else {
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'none'
      }
      gridster.movingItem = null
    }
    gridster.previewStyle()
  }

  function emptyCellMouseDown(e: MouseEvent): void {
    if (checkContentClassForEmptyCellClickEvent(gridster, e)) {
      return
    }
    e.preventDefault()
    e.stopPropagation()
    const item = getValidItemFromEvent(e)
    const leftMouseButtonCode = 1
    if (!item || (e.buttons !== leftMouseButtonCode && !(typeof TouchEvent !== 'undefined' && e instanceof TouchEvent))) {
      return
    }
    initialItem = item
    gridster.movingItem = item
    gridster.previewStyle()
    removeWindowMousemoveListenerFn = addEventListener(window, 'mousemove', emptyCellMouseMove)
    removeWindowTouchmoveListenerFn = addEventListener(window, 'touchmove', emptyCellMouseMove)
    removeWindowMouseupListenerFn = addEventListener(window, 'mouseup', emptyCellMouseUp)
    removeWindowTouchendListenerFn = addEventListener(window, 'touchend', emptyCellMouseUp)
  }

  function emptyCellMouseMove(e: MouseEvent): void {
    e.preventDefault()
    e.stopPropagation()
    const item = getValidItemFromEvent(e, initialItem)
    if (!item) {
      return
    }

    gridster.movingItem = item
    gridster.previewStyle()
  }

  function emptyCellMouseUp(e: MouseEvent): void {
    cleanupDragListeners()
    const item = getValidItemFromEvent(e, initialItem)
    if (item) {
      gridster.movingItem = item
    }
    const options = gridster.config.options()
    if (options.emptyCellDragCallback && gridster.movingItem) {
      options.emptyCellDragCallback(e, gridster.movingItem)
    }
    if (gridster.movingItem) {
      gridster.events.hooks.emptyCellDrag.trigger({ event: e, item: gridster.movingItem })
    }
    setTimeout(() => {
      initialItem = null
      gridster.movingItem = null
      gridster.previewStyle()
    })
    gridster.notifyGridChange()
  }

  function getPixelsX(e: MouseEvent, rect: ClientRect): number {
    const scale = gridster.config.options().scale
    if (scale) {
      return (e.clientX - rect.left) / scale + gridster.el.scrollLeft - gridster.modules.gridRenderer.getLeftMargin()
    }
    return e.clientX + gridster.el.scrollLeft - rect.left - gridster.modules.gridRenderer.getLeftMargin()
  }

  function getPixelsY(e: MouseEvent, rect: ClientRect): number {
    const scale = gridster.config.options().scale
    if (scale) {
      return (e.clientY - rect.top) / scale + gridster.el.scrollTop - gridster.modules.gridRenderer.getTopMargin()
    }
    return e.clientY + gridster.el.scrollTop - rect.top - gridster.modules.gridRenderer.getTopMargin()
  }

  function getValidItemFromEvent(e: MouseEvent, oldItem?: GridsterItemConfig | null): GridsterItemConfig | undefined {
    e.preventDefault()
    e.stopPropagation()
    checkTouchEvent(e)
    const rect = gridster.el.getBoundingClientRect()
    const x = getPixelsX(e, rect)
    const y = getPixelsY(e, rect)
    const $options = gridster.config.$options()
    const item: GridsterItemConfig = {
      x: gridster.pixelsToPositionX(x, Math.floor, true),
      y: gridster.pixelsToPositionY(y, Math.floor, true),
      cols: $options.defaultItemCols,
      rows: $options.defaultItemRows,
    }
    if (oldItem) {
      item.cols = Math.min(Math.abs(oldItem.x - item.x) + 1, $options.emptyCellDragMaxCols)
      item.rows = Math.min(Math.abs(oldItem.y - item.y) + 1, $options.emptyCellDragMaxRows)
      if (oldItem.x < item.x) {
        item.x = oldItem.x
      }
      else if (oldItem.x - item.x > $options.emptyCellDragMaxCols - 1) {
        item.x = gridster.movingItem ? gridster.movingItem.x : 0
      }
      if (oldItem.y < item.y) {
        item.y = oldItem.y
      }
      else if (oldItem.y - item.y > $options.emptyCellDragMaxRows - 1) {
        item.y = gridster.movingItem ? gridster.movingItem.y : 0
      }
    }
    if (!$options.enableOccupiedCellDrop && gridster.checkCollision(item)) {
      return
    }
    return item
  }

  function cleanupStaticListeners(): void {
    removeEmptyCellClickListenerFn?.()
    removeEmptyCellTouchendListenerFn?.()
    removeEmptyCellContextMenuListenerFn?.()
    removeEmptyCellDropListenerFn?.()
    removeEmptyCellDragoverListenerFn?.()
    removeDocumentDragendListenerFn?.()
    removeEmptyCellMousedownListenerFn?.()
    removeEmptyCellTouchstartListenerFn?.()

    removeEmptyCellClickListenerFn = null
    removeEmptyCellTouchendListenerFn = null
    removeEmptyCellContextMenuListenerFn = null
    removeEmptyCellDropListenerFn = null
    removeEmptyCellDragoverListenerFn = null
    removeDocumentDragendListenerFn = null
    removeEmptyCellMousedownListenerFn = null
    removeEmptyCellTouchstartListenerFn = null
  }

  function cleanupDragListeners(): void {
    removeWindowMousemoveListenerFn?.()
    removeWindowTouchmoveListenerFn?.()
    removeWindowMouseupListenerFn?.()
    removeWindowTouchendListenerFn?.()

    removeWindowMousemoveListenerFn = null
    removeWindowTouchmoveListenerFn = null
    removeWindowMouseupListenerFn = null
    removeWindowTouchendListenerFn = null
  }

  return {
    get initialItem(): GridsterItemConfig | null {
      return initialItem
    },
    set initialItem(value: GridsterItemConfig | null) {
      initialItem = value
    },
    destroy,
    updateOptions,
    emptyCellClickCb,
    emptyCellContextMenuCb,
    emptyCellDragDrop,
    emptyCellDragOver,
    emptyCellMouseDown,
    emptyCellMouseMove,
    emptyCellMouseUp,
    getPixelsX,
    getPixelsY,
    getValidItemFromEvent,
    cleanupStaticListeners,
    cleanupDragListeners,
  }
}

export type GridsterEmptyCell = ReturnType<typeof useGridsterEmptyCell>
