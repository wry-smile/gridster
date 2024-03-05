import { Fn, Nullable } from '@wry-smile/utils'; 
import { GridsterComponentInterface } from '../types/girdster';
import { checkContentClassForEmptyCellClickEvent, checkTouchEvent, getBoundingClientRect, listen } from '../utils';
import { toRaw, unref } from 'vue'; 
import { GridsterItemType } from '@/components/GridsterItem/types/props';

export type GridsterEmptyCell = ReturnType<typeof useGridsterEmptyCell>

export function useGridsterEmptyCell(gridster: GridsterComponentInterface) {
  let initialItem: Nullable<GridsterItemType>
  let removeEmptyCellClickListenerFn: Nullable<Fn>
  let removeEmptyCellTouchendListenerFn: Nullable<Fn>
  let removeEmptyCellContextMenuListenerFn: Nullable<Fn>
  let removeEmptyCellDropListenerFn: Nullable<Fn>
  let removeEmptyCellMousedownListenerFn: Nullable<Fn>
  let removeEmptyCellTouchstartListenerFn: Nullable<Fn>
  let removeWindowMousemoveListenerFn: Nullable<Fn>
  let removeWindowTouchmoveListenerFn: Nullable<Fn>
  let removeWindowMouseupListenerFn: Nullable<Fn>
  let removeWindowTouchendListenerFn: Nullable<Fn>
  let removeEmptyCellDragoverListenerFn: Nullable<Fn>
  let removeDocumentDragendListenerFn: Nullable<Fn>


  function destroy() {
    if (gridster.previewStyle) {
      gridster.previewStyle();
    }
    gridster.movingItem.value = null;
    if (removeDocumentDragendListenerFn) {
      removeDocumentDragendListenerFn();
      removeDocumentDragendListenerFn = null;
    }
  }

  function updateOptions() {
    if (
      gridster.$options.enableEmptyCellClick &&
      !removeEmptyCellClickListenerFn &&
      gridster.options.emptyCellClickCallback
    ) {
      removeEmptyCellClickListenerFn = listen(gridster.gridsterElRef, 'click', emptyCellClickCb)
      removeEmptyCellTouchendListenerFn = listen(gridster.gridsterElRef, 'touchend', emptyCellClickCb)
    } else if (
      !gridster.$options.enableEmptyCellClick &&
      removeEmptyCellClickListenerFn &&
      removeEmptyCellTouchendListenerFn
    ) {
      removeEmptyCellClickListenerFn();
      removeEmptyCellTouchendListenerFn();
      removeEmptyCellClickListenerFn = null;
      removeEmptyCellTouchendListenerFn = null;
    }
    if (
      gridster.$options.enableEmptyCellContextMenu &&
      !removeEmptyCellContextMenuListenerFn &&
      gridster.options.emptyCellContextMenuCallback
    ) {
      removeEmptyCellContextMenuListenerFn = listen(gridster.gridsterElRef, 'contextmenu', emptyCellContextMenuCb)
    } else if (
      !gridster.$options.enableEmptyCellContextMenu &&
      removeEmptyCellContextMenuListenerFn
    ) {
      removeEmptyCellContextMenuListenerFn();
      removeEmptyCellContextMenuListenerFn = null;
    }
    if (
      gridster.$options.enableEmptyCellDrop &&
      !removeEmptyCellDropListenerFn &&
      gridster.options.emptyCellDropCallback
    ) {
      removeEmptyCellDropListenerFn = listen(gridster.gridsterElRef, 'drop', emptyCellDragDrop)
      removeEmptyCellDragoverListenerFn = listen(gridster.gridsterElRef, 'dragover', emptyCellDragOver)
      removeDocumentDragendListenerFn = listen(document, 'dragend', () => {
        gridster.movingItem.value = null;
        gridster.previewStyle();
      })
    } else if (
      !gridster.$options.enableEmptyCellDrop &&
      removeEmptyCellDropListenerFn &&
      removeEmptyCellDragoverListenerFn &&
      removeDocumentDragendListenerFn
    ) {
      removeEmptyCellDropListenerFn();
      removeEmptyCellDragoverListenerFn();
      removeDocumentDragendListenerFn();
      removeEmptyCellDragoverListenerFn = null;
      removeEmptyCellDropListenerFn = null;
      removeDocumentDragendListenerFn = null;
    }
    if (
      gridster.$options.enableEmptyCellDrag &&
      !removeEmptyCellMousedownListenerFn &&
      gridster.options.emptyCellDragCallback
    ) {

      removeEmptyCellMousedownListenerFn = listen(gridster.gridsterElRef, 'mousedown', emptyCellMouseDown)
      removeEmptyCellTouchstartListenerFn = listen(gridster.gridsterElRef, 'touchstart', emptyCellMouseDown)

    } else if (
      !gridster.$options.enableEmptyCellDrag &&
      removeEmptyCellMousedownListenerFn &&
      removeEmptyCellTouchstartListenerFn
    ) {
      removeEmptyCellMousedownListenerFn();
      removeEmptyCellTouchstartListenerFn();
      removeEmptyCellMousedownListenerFn = null;
      removeEmptyCellTouchstartListenerFn = null;
    }
  }

  function emptyCellClickCb(e: MouseEvent) {
    if (
      !gridster ||
      gridster.movingItem ||
      checkContentClassForEmptyCellClickEvent(gridster, e)
    ) {
      return;
    }
    const item = getValidItemFromEvent(e);
    if (!item) {
      return;
    }
    if (gridster.options.emptyCellClickCallback) {
      gridster.options.emptyCellClickCallback(e, item);
    }
  };

  function emptyCellContextMenuCb(e: MouseEvent) {
    if (
      gridster.movingItem ||
      checkContentClassForEmptyCellClickEvent(gridster, e)
    ) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const item = getValidItemFromEvent(e);
    if (!item) {
      return;
    }
    if (gridster.options.emptyCellContextMenuCallback) {
      gridster.options.emptyCellContextMenuCallback(e, toRaw(item));
    }
    // TODO
  };

  function emptyCellDragDrop(e: DragEvent) {
    const item = getValidItemFromEvent(e);
    if (!item) {
      return;
    }
    if (gridster.options.emptyCellDropCallback) {
      gridster.options.emptyCellDropCallback(e, toRaw(item));
    }

  };

  function emptyCellDragOver(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    const item = getValidItemFromEvent(e);
    if (item) {
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'move';
      }
      gridster.movingItem.value = item;
    } else {
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'none';
      }
      gridster.movingItem.value = null;
    }
    gridster.previewStyle();
  };

  function emptyCellMouseDown(e: MouseEvent) {
    if (
      checkContentClassForEmptyCellClickEvent(gridster, e)
    ) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const item = getValidItemFromEvent(e);
    const leftMouseButtonCode = 1;
    if (
      !item ||
      (e.buttons !== leftMouseButtonCode && !(e instanceof TouchEvent))
    ) {
      return;
    }
    initialItem = item;
    gridster.movingItem.value = item;
    gridster.previewStyle();

    removeWindowMousemoveListenerFn = listen(window, 'mousemove', emptyCellMouseMove)
    removeWindowTouchmoveListenerFn = listen(window, 'touchmove', emptyCellMouseMove)
    removeWindowMouseupListenerFn = listen(window, 'mouseup', emptyCellMouseUp)
    removeWindowTouchendListenerFn = listen(window, 'touchend', emptyCellMouseUp)
  };

  function emptyCellMouseMove(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const item = getValidItemFromEvent(e, initialItem);
    if (!item) {
      return;
    }

    gridster.movingItem.value = item;
    gridster.previewStyle();
  };

  function emptyCellMouseUp(e: MouseEvent) {
    removeWindowMousemoveListenerFn?.();
    removeWindowTouchmoveListenerFn?.();
    removeWindowMouseupListenerFn?.();
    removeWindowTouchendListenerFn?.();
    const item = getValidItemFromEvent(e, initialItem);
    if (item) {
      gridster.movingItem.value = item;
    }
    if (
      gridster.options.emptyCellDragCallback &&
      gridster.movingItem
    ) {
      gridster.options.emptyCellDragCallback(e, toRaw(gridster.movingItem.value!));
    }
    setTimeout(() => {
      initialItem = null;
      if (gridster) {
        gridster.movingItem.value = null;
        gridster.previewStyle();
      }
    });
  };

  function getPixelsX(e: MouseEvent, rect: DOMRect): number {
    const scale = gridster.options.scale;
    if (scale) {
      return (
        (e.clientX - rect.left) / scale +
        unref(gridster.gridsterElRef)!.scrollLeft -
        gridster.gridRenderer!.getLeftMargin()
      );
    }
    return (
      e.clientX +
      unref(gridster.gridsterElRef)!.scrollLeft -
      rect.left -
      gridster.gridRenderer!.getLeftMargin()
    );
  }

  function getPixelsY(e: MouseEvent, rect: DOMRect): number {
    const scale = gridster.options.scale;
    if (scale) {
      return (
        (e.clientY - rect.top) / scale +
        unref(gridster.gridsterElRef)!.scrollTop -
        gridster.gridRenderer!.getTopMargin()
      );
    }
    return (
      e.clientY +
      unref(gridster.gridsterElRef)!.scrollTop -
      rect.top -
      gridster.gridRenderer!.getTopMargin()
    );
  }

  function getValidItemFromEvent(
    e: MouseEvent,
    oldItem?: GridsterItemType | null
  ): GridsterItemType | undefined {
    e.preventDefault();
    e.stopPropagation();
    checkTouchEvent(e);
    const rect = getBoundingClientRect(gridster.gridsterElRef)!
    const x = getPixelsX(e, rect);
    const y = getPixelsY(e, rect);
    const item: GridsterItemType = {
      x: gridster.pixelsToPositionX(x, Math.floor, true),
      y: gridster.pixelsToPositionY(y, Math.floor, true),
      cols: gridster.$options.defaultItemCols,
      rows: gridster.$options.defaultItemRows
    };
    if (oldItem) {
      item.cols = Math.min(
        Math.abs(oldItem.x - item.x) + 1,
        gridster.$options.emptyCellDragMaxCols
      );
      item.rows = Math.min(
        Math.abs(oldItem.y - item.y) + 1,
        gridster.$options.emptyCellDragMaxRows
      );
      if (oldItem.x < item.x) {
        item.x = oldItem.x;
      } else if (
        oldItem.x - item.x >
        gridster.$options.emptyCellDragMaxCols - 1
      ) {
        item.x = unref(gridster.movingItem) ? unref(gridster.movingItem)!.x : 0;
      }
      if (oldItem.y < item.y) {
        item.y = oldItem.y;
      } else if (
        oldItem.y - item.y >
        gridster.$options.emptyCellDragMaxRows - 1
      ) {
        item.y = unref(gridster.movingItem) ? unref(gridster.movingItem)!.y : 0;
      }
    }
    if (
      !gridster.$options.enableOccupiedCellDrop &&
      gridster.checkCollision(item)
    ) {
      return;
    }
    return item;
  }

  return {
    destroy,
    updateOptions,
  }
}
