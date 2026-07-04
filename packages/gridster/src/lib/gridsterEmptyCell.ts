import type { Gridster } from './gridster'
import type { GridsterItemConfig } from './gridsterItemConfig'

interface DomRenderer {
  setStyle: (el: Element, name: string, value: string | number | null) => void
  addClass: (el: Element, cls: string) => void
  removeClass: (el: Element, cls: string) => void
  listen: (target: string | Element, eventName: string, callback: (event: Event) => void) => () => void
}

// Lightweight GridsterUtils subset used by EmptyCell — declared inline so we
// don't take a hard import dependency that would create a circular type risk.
const GridsterUtilsShim: any = {
  checkTouchEvent(e: any): void {
    if (e.clientX === undefined && e.touches) {
      if (e.touches && e.touches.length) {
        e.clientX = e.touches[0].clientX
        e.clientY = e.touches[0].clientY
      }
      else if (e.changedTouches && e.changedTouches.length) {
        e.clientX = e.changedTouches[0].clientX
        e.clientY = e.changedTouches[0].clientY
      }
    }
  },
  checkContentClassForEmptyCellClickEvent(gridster: Gridster, e: MouseEvent): boolean {
    const $options = gridster.$options()
    return (
      checkContentClass(e.target as HTMLElement, e.currentTarget as HTMLElement, $options.draggable.ignoreContentClass)
      || checkContentClass(e.target as HTMLElement, e.currentTarget as HTMLElement, $options.draggable.dragHandleClass)
    )
  },
}

function checkContentClass(target: HTMLElement, current: HTMLElement, contentClass: string): boolean {
  if (!target || target === current) {
    return false
  }
  if (target.hasAttribute('class') && target.getAttribute('class')!.split(' ').includes(contentClass)) {
    return true
  }
  else {
    return checkContentClass(target.parentNode as HTMLElement, current, contentClass)
  }
}

export class GridsterEmptyCell {
  // Lifecycle state for the optional empty-cell drag/drop flow. All fields
  // are populated lazily by `updateOptions` (which may fire multiple times
  // as gridster options change) and torn down in `destroy`. `null` matches
  // the original semantics for the optional ones; the window-level cleanup
  // callbacks are assigned before they're called.
  initialItem: GridsterItemConfig | null = null
  removeEmptyCellClickListenerFn: (() => void) | null = null
  removeEmptyCellTouchendListenerFn: (() => void) | null = null
  removeEmptyCellContextMenuListenerFn: (() => void) | null = null
  removeEmptyCellDropListenerFn: (() => void) | null = null
  removeEmptyCellMousedownListenerFn: (() => void) | null = null
  removeEmptyCellTouchstartListenerFn: (() => void) | null = null
  removeWindowMousemoveListenerFn: () => void = () => {}
  removeWindowTouchmoveListenerFn: () => void = () => {}
  removeWindowMouseupListenerFn: () => void = () => {}
  removeWindowTouchendListenerFn: () => void = () => {}
  removeEmptyCellDragoverListenerFn: (() => void) | null = null
  removeDocumentDragendListenerFn: (() => void) | null = null
  // Pending zero-delay timer scheduled from `emptyCellMouseUp`. Stored so
  // `destroy()` can cancel it — otherwise it fires after the parent
  // <Gridster> has unmounted and dereferences `this.gridster` →
  // `Cannot read properties of null`.
  private pendingTimers: Array<ReturnType<typeof setTimeout>> = []

  constructor(private gridster: Gridster) {}

  destroy(): void {
    if (this.gridster.previewStyle) {
      this.gridster.previewStyle()
    }
    for (const t of this.pendingTimers) {
      clearTimeout(t)
    }
    this.pendingTimers = []
    this.gridster.movingItem = null
    this.initialItem = this.gridster = null!
    if (this.removeDocumentDragendListenerFn) {
      this.removeDocumentDragendListenerFn()
      this.removeDocumentDragendListenerFn = null
    }
  }

  updateOptions(): void {
    const options = this.gridster.options()
    const $options = this.gridster.$options()
    if ($options.enableEmptyCellClick && !this.removeEmptyCellClickListenerFn && options.emptyCellClickCallback) {
      this.removeEmptyCellClickListenerFn = this.gridster.renderer.listen(this.gridster.el, 'click', this.emptyCellClickCb)
      this.removeEmptyCellTouchendListenerFn = this.gridster.renderer.listen(this.gridster.el, 'touchend', this.emptyCellClickCb)
    }
    else if (!$options.enableEmptyCellClick && this.removeEmptyCellClickListenerFn && this.removeEmptyCellTouchendListenerFn) {
      this.removeEmptyCellClickListenerFn()
      this.removeEmptyCellTouchendListenerFn()
      this.removeEmptyCellClickListenerFn = null
      this.removeEmptyCellTouchendListenerFn = null
    }
    if ($options.enableEmptyCellContextMenu && !this.removeEmptyCellContextMenuListenerFn && options.emptyCellContextMenuCallback) {
      this.removeEmptyCellContextMenuListenerFn = this.gridster.renderer.listen(this.gridster.el, 'contextmenu', this.emptyCellContextMenuCb)
    }
    else if (!$options.enableEmptyCellContextMenu && this.removeEmptyCellContextMenuListenerFn) {
      this.removeEmptyCellContextMenuListenerFn()
      this.removeEmptyCellContextMenuListenerFn = null
    }
    if ($options.enableEmptyCellDrop && !this.removeEmptyCellDropListenerFn && options.emptyCellDropCallback) {
      this.removeEmptyCellDropListenerFn = this.gridster.renderer.listen(this.gridster.el, 'drop', this.emptyCellDragDrop)
      // Drop / dragover listeners do not mutate Vue reactive state — bind directly.
      this.removeEmptyCellDragoverListenerFn = this.gridster.renderer.listen(this.gridster.el, 'dragover', this.emptyCellDragOver)
      this.removeDocumentDragendListenerFn = this.gridster.renderer.listen('document', 'dragend', () => {
        this.gridster.movingItem = null
        this.gridster.previewStyle()
      })
    }
    else if (
      !$options.enableEmptyCellDrop
      && this.removeEmptyCellDropListenerFn
      && this.removeEmptyCellDragoverListenerFn
      && this.removeDocumentDragendListenerFn
    ) {
      this.removeEmptyCellDropListenerFn()
      this.removeEmptyCellDragoverListenerFn()
      this.removeDocumentDragendListenerFn()
      this.removeEmptyCellDragoverListenerFn = null
      this.removeEmptyCellDropListenerFn = null
      this.removeDocumentDragendListenerFn = null
    }
    if ($options.enableEmptyCellDrag && !this.removeEmptyCellMousedownListenerFn && options.emptyCellDragCallback) {
      this.removeEmptyCellMousedownListenerFn = this.gridster.renderer.listen(this.gridster.el, 'mousedown', this.emptyCellMouseDown)
      this.removeEmptyCellTouchstartListenerFn = this.gridster.renderer.listen(this.gridster.el, 'touchstart', this.emptyCellMouseDown)
    }
    else if (!$options.enableEmptyCellDrag && this.removeEmptyCellMousedownListenerFn && this.removeEmptyCellTouchstartListenerFn) {
      this.removeEmptyCellMousedownListenerFn()
      this.removeEmptyCellTouchstartListenerFn()
      this.removeEmptyCellMousedownListenerFn = null
      this.removeEmptyCellTouchstartListenerFn = null
    }
  }

  emptyCellClickCb = (e: MouseEvent): void => {
    if (!this.gridster || this.gridster.movingItem || GridsterUtilsShim.checkContentClassForEmptyCellClickEvent(this.gridster, e)) {
      return
    }
    const item = this.getValidItemFromEvent(e)
    if (!item) {
      return
    }
    const options = this.gridster.options()
    if (options.emptyCellClickCallback) {
      options.emptyCellClickCallback(e, item)
    }
  }

  emptyCellContextMenuCb = (e: MouseEvent): void => {
    if (this.gridster.movingItem || GridsterUtilsShim.checkContentClassForEmptyCellClickEvent(this.gridster, e)) {
      return
    }
    e.preventDefault()
    e.stopPropagation()
    const item = this.getValidItemFromEvent(e)
    if (!item) {
      return
    }
    const options = this.gridster.options()
    if (options.emptyCellContextMenuCallback) {
      options.emptyCellContextMenuCallback(e, item)
    }
  }

  emptyCellDragDrop = (e: DragEvent): void => {
    const item = this.getValidItemFromEvent(e)
    if (!item) {
      return
    }
    const options = this.gridster.options()
    if (options.emptyCellDropCallback) {
      options.emptyCellDropCallback(e, item)
    }
  }

  emptyCellDragOver = (e: DragEvent): void => {
    e.preventDefault()
    e.stopPropagation()
    const item = this.getValidItemFromEvent(e)
    if (item) {
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'move'
      }
      this.gridster.movingItem = item
    }
    else {
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'none'
      }
      this.gridster.movingItem = null
    }
    this.gridster.previewStyle()
  }

  emptyCellMouseDown = (e: MouseEvent): void => {
    if (GridsterUtilsShim.checkContentClassForEmptyCellClickEvent(this.gridster, e)) {
      return
    }
    e.preventDefault()
    e.stopPropagation()
    const item = this.getValidItemFromEvent(e)
    const leftMouseButtonCode = 1
    if (!item || (e.buttons !== leftMouseButtonCode && !(e instanceof TouchEvent))) {
      return
    }
    this.initialItem = item
    this.gridster.movingItem = item
    this.gridster.previewStyle()
    // The window-level listeners do not trigger Vue updates — bind directly.
    this.removeWindowMousemoveListenerFn = this.gridster.renderer.listen('window', 'mousemove', this.emptyCellMouseMove)
    this.removeWindowTouchmoveListenerFn = this.gridster.renderer.listen('window', 'touchmove', this.emptyCellMouseMove)
    this.removeWindowMouseupListenerFn = this.gridster.renderer.listen('window', 'mouseup', this.emptyCellMouseUp)
    this.removeWindowTouchendListenerFn = this.gridster.renderer.listen('window', 'touchend', this.emptyCellMouseUp)
  }

  emptyCellMouseMove = (e: MouseEvent): void => {
    e.preventDefault()
    e.stopPropagation()
    const item = this.getValidItemFromEvent(e, this.initialItem)
    if (!item) {
      return
    }

    this.gridster.movingItem = item
    this.gridster.previewStyle()
  }

  emptyCellMouseUp = (e: MouseEvent): void => {
    this.removeWindowMousemoveListenerFn()
    this.removeWindowTouchmoveListenerFn()
    this.removeWindowMouseupListenerFn()
    this.removeWindowTouchendListenerFn()
    const item = this.getValidItemFromEvent(e, this.initialItem)
    if (item) {
      this.gridster.movingItem = item
    }
    const options = this.gridster.options()
    if (options.emptyCellDragCallback && this.gridster.movingItem) {
      options.emptyCellDragCallback(e, this.gridster.movingItem)
    }
    this.pendingTimers.push(setTimeout(() => {
      // Destroy may have run between schedule and fire — guard before
      // dereferencing the (possibly null) gridster.
      if (!this.gridster) {
        return
      }
      this.initialItem = null
      this.gridster.movingItem = null
      this.gridster.previewStyle()
    }))
  }

  getPixelsX(e: MouseEvent, rect: ClientRect): number {
    const scale = this.gridster.options().scale
    if (scale) {
      return (e.clientX - rect.left) / scale + this.gridster.el.scrollLeft - this.gridster.gridRenderer.getLeftMargin()
    }
    return e.clientX + this.gridster.el.scrollLeft - rect.left - this.gridster.gridRenderer.getLeftMargin()
  }

  getPixelsY(e: MouseEvent, rect: ClientRect): number {
    const scale = this.gridster.options().scale
    if (scale) {
      return (e.clientY - rect.top) / scale + this.gridster.el.scrollTop - this.gridster.gridRenderer.getTopMargin()
    }
    return e.clientY + this.gridster.el.scrollTop - rect.top - this.gridster.gridRenderer.getTopMargin()
  }

  getValidItemFromEvent(e: MouseEvent, oldItem?: GridsterItemConfig | null): GridsterItemConfig | undefined {
    e.preventDefault()
    e.stopPropagation()
    GridsterUtilsShim.checkTouchEvent(e)
    const rect = this.gridster.el.getBoundingClientRect()
    const x = this.getPixelsX(e, rect)
    const y = this.getPixelsY(e, rect)
    const $options = this.gridster.$options()
    const item: GridsterItemConfig = {
      x: this.gridster.pixelsToPositionX(x, Math.floor, true),
      y: this.gridster.pixelsToPositionY(y, Math.floor, true),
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
        item.x = this.gridster.movingItem ? this.gridster.movingItem.x : 0
      }
      if (oldItem.y < item.y) {
        item.y = oldItem.y
      }
      else if (oldItem.y - item.y > $options.emptyCellDragMaxRows - 1) {
        item.y = this.gridster.movingItem ? this.gridster.movingItem.y : 0
      }
    }
    if (!$options.enableOccupiedCellDrop && this.gridster.checkCollision(item)) {
      return
    }
    return item
  }
}

// Used internally — declared as a type-only interface so the dom renderer
// contract stays discoverable in TypeScript.
export type { DomRenderer }
