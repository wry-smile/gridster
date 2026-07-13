import type { GridsterDomRenderer } from '../adapters/domRenderer'
import type { Gridster } from './gridster'
import type { GridsterItemConfig, ResizableHandles } from './gridsterItemConfig'
import { GridsterDraggable } from './gridsterDraggable'
import { GridsterResizable } from './gridsterResizable'
import { GridsterUtils } from './gridsterUtils'

export interface GridsterItemOptions {
  item: GridsterItemConfig
  gridster: Gridster
  el: HTMLElement
  renderer: GridsterDomRenderer
}

export interface GridsterItemEventPayload {
  item: GridsterItemConfig
  itemComponent: GridsterItem
}

export class GridsterItem {
  readonly el: HTMLElement
  readonly gridster: Gridster
  readonly renderer: GridsterDomRenderer

  top = 0
  left = 0
  width = 0
  height = 0
  notPlaced = false
  init = false
  isMoving = false
  isResizing = false
  drag: GridsterDraggable = new GridsterDraggable(this)
  resize: GridsterResizable = new GridsterResizable(this)

  onItemInit: ((payload: GridsterItemEventPayload) => void) | null = null
  onItemChange: ((payload: GridsterItemEventPayload) => void) | null = null
  onItemResize: ((payload: GridsterItemEventPayload) => void) | null = null
  onStateChange: (() => void) | null = null

  private sourceItem: GridsterItemConfig
  private mergedItem: GridsterItemConfig

  constructor(options: GridsterItemOptions) {
    this.sourceItem = options.item
    this.gridster = options.gridster
    this.el = options.el
    this.renderer = options.renderer
    this.mergedItem = this.createMergedItem()
  }

  item(): GridsterItemConfig {
    return this.sourceItem
  }

  setItem(item: GridsterItemConfig): void {
    this.sourceItem = item
    this.refreshItem()
  }

  $item(): GridsterItemConfig {
    return this.mergedItem
  }

  refreshItem(): void {
    this.mergedItem = this.createMergedItem()
  }

  setSize(): void {
    this.renderer.setStyle(this.el, 'display', this.notPlaced ? '' : 'block')
    this.gridster.gridRenderer.updateItem(this.el, this.$item(), this.renderer)
    this.updateItemSize()
  }

  destroy(): void {
    this.gridster.removeItem(this)
    this.drag.destroy()
    this.resize.destroy()
    this.drag = null!
    this.resize = null!
  }

  updateItemSize(): void {
    const options = this.gridster.options()
    const $options = this.gridster.$options()
    const $item = this.$item()
    const top = $item.y * this.gridster.curRowHeight
    const left = $item.x * this.gridster.curColWidth
    const width = $item.cols * this.gridster.curColWidth - $options.margin
    const height = $item.rows * this.gridster.curRowHeight - $options.margin

    this.top = top
    this.left = left

    const item = this.item()
    if (!this.init && width > 0 && height > 0) {
      this.init = true
      item.initCallback?.(item, this)
      options.itemInitCallback?.(item, this)
      this.onItemInit?.({ item, itemComponent: this })
      if ($options.scrollToNewItems) {
        this.el.scrollIntoView({
          block: 'end',
          inline: 'nearest',
          behavior: 'smooth',
        })
      }
    }
    if (width !== this.width || height !== this.height) {
      this.width = width
      this.height = height
      options.itemResizeCallback?.(item, this)
      this.onItemResize?.({ item, itemComponent: this })
    }
  }

  itemChanged(): void {
    const item = this.item()
    this.gridster.options().itemChangeCallback?.(item, this)
    this.onItemChange?.({ item, itemComponent: this })
  }

  checkItemChanges(newValue: GridsterItemConfig, oldValue: GridsterItemConfig): void {
    if (newValue.rows === oldValue.rows && newValue.cols === oldValue.cols && newValue.x === oldValue.x && newValue.y === oldValue.y) {
      return
    }
    const $item = this.$item()
    if (this.gridster.checkCollision($item)) {
      $item.x = oldValue.x || 0
      $item.y = oldValue.y || 0
      $item.cols = oldValue.cols || 1
      $item.rows = oldValue.rows || 1
      this.setSize()
    }
    else {
      const item = this.item()
      item.cols = $item.cols
      item.rows = $item.rows
      item.x = $item.x
      item.y = $item.y
      this.gridster.calculateLayout$.next()
      this.itemChanged()
    }
  }

  canBeDragged(): boolean {
    const gridDragEnabled = this.gridster.$options().draggable.enabled
    const $item = this.$item()
    const itemDragEnabled = $item.dragEnabled === undefined ? gridDragEnabled : $item.dragEnabled
    return !this.gridster.mobile && gridDragEnabled && itemDragEnabled
  }

  canBeResized(): boolean {
    const gridResizable = this.gridster.$options().resizable.enabled
    const $item = this.$item()
    const itemResizable = $item.resizeEnabled === undefined ? gridResizable : $item.resizeEnabled
    return !this.gridster.mobile && gridResizable && itemResizable
  }

  getResizableHandles(): ResizableHandles {
    const gridResizableHandles = this.gridster.$options().resizable.handles
    const itemResizableHandles = this.$item().resizableHandles
    if (itemResizableHandles === undefined) {
      return gridResizableHandles
    }
    return {
      ...gridResizableHandles,
      ...itemResizableHandles,
    }
  }

  bringToFront(offset: number): void {
    if (offset && offset <= 0) {
      return
    }
    const layerIndex = this.getLayerIndex()
    const topIndex = this.gridster.$options().maxLayerIndex
    if (layerIndex < topIndex) {
      const targetIndex = offset ? layerIndex + offset : topIndex
      this.item().layerIndex = this.$item().layerIndex = targetIndex > topIndex ? topIndex : targetIndex
      this.onStateChange?.()
    }
  }

  sendToBack(offset: number): void {
    if (offset && offset <= 0) {
      return
    }
    const layerIndex = this.getLayerIndex()
    if (layerIndex > 0) {
      const targetIndex = offset ? layerIndex - offset : 0
      this.item().layerIndex = this.$item().layerIndex = targetIndex < 0 ? 0 : targetIndex
      this.onStateChange?.()
    }
  }

  getLayerIndex(): number {
    const item = this.item()
    if (item.layerIndex !== undefined) {
      return item.layerIndex
    }
    if (this.gridster.$options().defaultLayerIndex !== undefined) {
      return this.gridster.$options().defaultLayerIndex
    }
    return 0
  }

  getZIndex(): number {
    const base = this.getLayerIndex() + this.gridster.$options().baseLayerIndex
    return this.isMoving || this.isResizing ? base + 1 : base
  }

  private createMergedItem(): GridsterItemConfig {
    return GridsterUtils.merge({}, this.sourceItem, {
      cols: undefined,
      rows: undefined,
      x: undefined,
      y: undefined,
      layerIndex: undefined,
      dragEnabled: undefined,
      resizeEnabled: undefined,
      compactEnabled: undefined,
      itemAspectRatio: undefined,
      maxItemRows: undefined,
      minItemRows: undefined,
      maxItemCols: undefined,
      minItemCols: undefined,
      maxItemArea: undefined,
      minItemArea: undefined,
      resizableHandles: {
        s: undefined,
        e: undefined,
        n: undefined,
        w: undefined,
        se: undefined,
        ne: undefined,
        sw: undefined,
        nw: undefined,
      },
    })
  }
}
