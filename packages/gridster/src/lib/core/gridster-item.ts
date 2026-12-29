import type { Listen } from './runtime'
import type { Gridster } from './gridster'
import type {
  GridsterItemConfig,
  GridsterItemPlace,
  ResizableHandles,
} from './gridster-item-config'
import { GridsterDraggable } from './gridster-draggable'
import { GridsterItemKeyboard } from './gridster-keyboard'
import { GridsterResizable } from './gridster-resizable'
import { GridsterUtils } from './gridster-utils'
import { computed, signal } from './runtime'

export class GridsterItem {
  onChange?: (item: GridsterItemConfig) => void
  private working: GridsterItemConfig
  $item = () => this.working
  item = () => this.source
  top: number
  left: number
  width: number
  height: number
  drag: GridsterDraggable
  resize: GridsterResizable
  keyboard: GridsterItemKeyboard
  notPlaced: boolean
  init: boolean
  /** where the app last knew the item to be: the previous place of the next change, see itemChanged() */
  private reported: GridsterItemPlace | null = null
  isMoving = signal(false)
  isResizing = signal(false)
  /** selected, see Selectable */
  isSelected = signal(false)

  /** a new layerIndex written into the item's object, which its signal does not see, see layerChanged() */
  private readonly layerVersion = signal(0)

  zIndex = computed(() => {
    this.layerVersion()
    // every layer takes two z-index steps: one for its items at rest and one for the item being moved,
    // so a moving item is above the rest of its own layer and still below the layer above it
    // the focused layer is one above the highest there is
    const layer = this.isLayerFocused()
      ? this.gridster.$options().maxLayerIndex + 1
      : this.getLayerIndex()
    const base = layer * 2 + this.gridster.$options().baseLayerIndex
    return this.isMoving() || this.isResizing() ? base + 1 : base
  })

  /** the item is on the layer that shows above the others, see focusedLayerIndex */
  isLayerFocused = computed(() => {
    this.layerVersion()
    const $options = this.gridster.$options()
    return (
      $options.allowMultiLayer &&
      $options.focusedLayerIndex !== null &&
      this.getLayerIndex() === $options.focusedLayerIndex
    )
  })

  constructor(
    readonly el: HTMLElement,
    readonly gridster: Gridster,
    private source: GridsterItemConfig,
    readonly listen: Listen,
  ) {
    this.working = GridsterUtils.copyOfItem(source)
    this.drag = new GridsterDraggable(this, gridster)
    this.resize = new GridsterResizable(this, gridster)
    this.keyboard = new GridsterItemKeyboard(this, gridster)
  }

  setItem(source: GridsterItemConfig) {
    this.source = source
    this.working = GridsterUtils.copyOfItem(source)
    this.gridster.forgetPlaces()
    this.layerVersion.update((v) => v + 1)
    if (this.init) {
      this.reported = this.place()
      this.setSize()
      this.gridster.scheduleOrderItemsInDom()
      this.gridster.emptyCell?.refreshHover()
    }
    this.gridster.calculateLayout$.next()
  }

  mount(): void {
    // the place the app asked for: the grid can change it as it adds the item
    this.reported = this.place()
    this.gridster.addItem(this)
  }

  destroy(): void {
    this.gridster.removeItem(this)
    this.keyboard.destroy()
    this.drag.destroy()
    this.resize.destroy()
    this.drag = this.resize = this.keyboard = null!
  }

  readonly layout = signal<Record<string, string>>({})
  readonly following = signal(false)
  readonly motion = signal<{
    left?: number
    top?: number
    width?: number
    height?: number
    outside?: boolean
  } | null>(null)

  moveTo(left: number, top: number, outside = false) {
    this.motion.update((current) => ({ ...current, left, top, outside }))
  }

  setSize(): void {
    const style = this.gridster.gridRenderer.getItemStyle(this.$item())
    if (!this.notPlaced) style.display = 'block'
    const previous = this.layout()
    const keys = Object.keys(style)
    if (
      keys.length !== Object.keys(previous).length ||
      keys.some((key) => style[key] !== previous[key])
    )
      this.layout.set(style)
    this.motion.set(null)
    this.updateItemSize()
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
    // the size is stored before the init callbacks run, so they can read it
    const sizeChanged = width !== this.width || height !== this.height
    this.width = width
    this.height = height
    if (!this.init && width > 0 && height > 0) {
      this.init = true
      this.reported = this.place()
      if (item.initCallback) {
        item.initCallback(item, this)
      }
      if (options.itemInitCallback) {
        options.itemInitCallback(item, this)
      }
      if ($options.scrollToNewItems) {
        this.el.scrollIntoView({
          block: 'end',
          inline: 'nearest',
          behavior: 'smooth',
        })
      }
    }
    if (sizeChanged) {
      if (options.itemResizeCallback) {
        options.itemResizeCallback(item, this)
      }
    }
  }

  itemChanged(): void {
    const options = this.gridster.options()
    const item = this.item()
    const previous = this.reported ?? this.place()
    this.reported = this.place()
    if (options.itemChangeCallback) {
      options.itemChangeCallback(item, this, previous)
    }
    this.onChange?.(item)
  }

  /** a drag or a resize pushed the item to another place, or back, see GridsterPushPlan */
  pushed(place: { x: number; y: number }): void {
    const item = this.item()
    this.gridster.options().itemPushCallback?.(item, this, place)
  }

  /** the place and the size of the item in the app's config */
  private place(): GridsterItemPlace {
    const item = this.item()
    return { x: item.x || 0, y: item.y || 0, cols: item.cols || 1, rows: item.rows || 1 }
  }

  checkItemChanges(newValue: GridsterItemConfig, oldValue: GridsterItemConfig): void {
    if (
      newValue.rows === oldValue.rows &&
      newValue.cols === oldValue.cols &&
      newValue.x === oldValue.x &&
      newValue.y === oldValue.y
    ) {
      return
    }
    const $item = this.$item()
    if (this.gridster.checkCollision($item)) {
      $item.x = oldValue.x || 0
      $item.y = oldValue.y || 0
      $item.cols = oldValue.cols || 1
      $item.rows = oldValue.rows || 1
      this.setSize()
    } else {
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
    // use grid settings if no settings are provided for the item.
    if (itemResizableHandles === undefined) {
      return gridResizableHandles
    }
    // else merge the settings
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
      this.item().layerIndex = this.$item().layerIndex =
        targetIndex > topIndex ? topIndex : targetIndex
      this.layerChanged()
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
      this.layerChanged()
    }
  }

  /** takes the layerIndex of the item's object, written into it in place, and stacks the item by it */
  layerChanged(): void {
    this.$item().layerIndex = this.item().layerIndex
    this.layerVersion.update((version) => version + 1)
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

  protected readonly JSON = JSON
}
