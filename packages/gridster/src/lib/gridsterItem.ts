import type { ComputedRef, Ref, ShallowRef } from 'vue'
import type { Gridster } from './gridster'
import type { GridsterItemConfig, ResizableHandles } from './gridsterItemConfig'
import { shallowRef, watch } from 'vue'
import { GridsterDraggable } from './gridsterDraggable'
import { GridsterResizable } from './gridsterResizable'
import { GridsterUtils } from './gridsterUtils'

/**
 * Vue3 port of angular-gridster2's `GridsterItem` component.
 *
 * One instance per item, created in `<GridsterItem>` SFC's `<script setup>` and
 * passed to draggable / resizable controllers. State mutations use Vue's
 * `shallowRef` so the merged `$item` object isn't deeply proxied (matches the
 * angular behavior of treating the item config as a plain mutable object).
 */
export class GridsterItem {
  // All three are required constructor args and assigned in the body. The
  // `!` silences strict-property-initialization in IDE tooling without
  // changing runtime behavior.
  readonly item!: Ref<GridsterItemConfig>
  readonly gridster!: Gridster
  readonly el!: HTMLElement
  /** Mirrors angular's `Renderer2` adapter — supplied by the SFC. */
  readonly renderer: {
    setStyle: (el: Element, name: string, value: string | number | null) => void
    addClass: (el: Element, cls: string) => void
    removeClass: (el: Element, cls: string) => void
    listen: (target: string | Element, eventName: string, callback: (event: Event) => void) => () => void
  }

  /**
   * Mirrors angular's `$item` computed — a merged clone where per-item options
   * override defaults. Implemented as a `shallowRef` (not a `ComputedRef`)
   * because `computed()` inside a class constructor does not register
   * reactive subscribers (no enclosing effect scope during setup). The watch
   * below re-merges whenever the `item` prop changes.
   */
  readonly $item: ShallowRef<GridsterItemConfig>

  // `setSize()` is the only writer for these pixel-bounds fields. It's called
  // synchronously inside `updateItemSize()` after `calculateLayout` has set
  // gridster.curColWidth/curRowHeight, so the computed width/height is always
  // non-zero in practice. Default to 0 so strict-property-initialization is
  // satisfied and downstream arithmetic (item.top + …) sees a numeric value
  // even on the first read before any layout pass. See Memory for the audit
  // that established this initial value is runtime-equivalent to undefined.
  top = 0
  left = 0
  width = 0
  height = 0
  drag: GridsterDraggable
  resize: GridsterResizable

  // `init` flips true inside updateItemSize once width/height are non-zero;
  // every read path guards with `if (!this.init && …)` or `if (this.init)` so
  // `false` is the correct pre-layout state. `notPlaced` is similarly
  // defaulted to false — gridster.setGridDimensions reads it before addItem
  // can set it, and `!undefined`/`!false` are equivalent.
  notPlaced = false
  init = false
  isMoving = shallowRef(false)
  isResizing = shallowRef(false)

  readonly zIndex: ShallowRef<number>

  /** init / change / resize event callbacks — set by the SFC and forwarded to `defineEmits`. */
  onItemInit: ((item: GridsterItemConfig, itemComponent: GridsterItem) => void) | null = null
  onItemChange: ((item: GridsterItemConfig, itemComponent: GridsterItem) => void) | null = null
  onItemResize: ((item: GridsterItemConfig, itemComponent: GridsterItem) => void) | null = null

  constructor(opts: {
    item: Ref<GridsterItemConfig>
    gridster: Gridster
    el: HTMLElement
    renderer: GridsterItem['renderer']
  }) {
    this.item = opts.item
    this.gridster = opts.gridster
    this.el = opts.el
    this.renderer = opts.renderer

    // `$item` / `zIndex` are computed in the original angular source via
    // `signal()`-style getters that re-read on every access. In Vue, plain
    // `computed()` inside a class constructor doesn't reliably register
    // reactive subscribers (no enclosing effect scope during setup), so the
    // first `.value` read can return undefined — which makes downstream
    // `addItem` crash with `Cannot read properties of undefined (reading 'cols')`.
    //
    // We instead use `shallowRef` + `watch` to mirror the angular semantics:
    //   - the ref holds the latest merged snapshot
    //   - watch re-merges on every `item.value` change
    //   - consumers still see `ComputedRef<T>` via the same `.value` API, so
    //     no caller changes are needed.
    this.$item = shallowRef<GridsterItemConfig>(this.compute$Item())
    watch(
      this.item,
      () => {
        this.$item.value = this.compute$Item()
      },
      { deep: false },
    )

    this.zIndex = shallowRef<number>(this.computeZIndex())
    watch(
      [this.isMoving, this.isResizing, this.item],
      () => {
        this.zIndex.value = this.computeZIndex()
      },
      { deep: false },
    )

    this.drag = new GridsterDraggable(this)
    this.resize = new GridsterResizable(this)
  }

  private compute$Item(): GridsterItemConfig {
    return GridsterUtils.merge({}, this.item.value, {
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

  private computeZIndex(): number {
    const base = this.getLayerIndex() + this.gridster.$options().baseLayerIndex
    return this.isMoving.value || this.isResizing.value ? base + 1 : base
  }

  ngOnInit(): void {
    this.gridster.addItem(this)
  }

  destroy(): void {
    this.gridster.removeItem(this)
    this.drag.destroy()
    this.resize.destroy()
    this.drag = this.resize = null! as any
  }

  setSize(): void {
    this.renderer.setStyle(this.el, 'display', this.notPlaced ? '' : 'block')
    this.gridster.gridRenderer.updateItem(this.el, this.$item.value, this.renderer)
    this.updateItemSize()
  }

  updateItemSize(): void {
    const options = this.gridster.options()
    const $options = this.gridster.$options()
    const $item = this.$item.value
    const top = $item.y * this.gridster.curRowHeight
    const left = $item.x * this.gridster.curColWidth
    const width = $item.cols * this.gridster.curColWidth - $options.margin
    const height = $item.rows * this.gridster.curRowHeight - $options.margin

    this.top = top
    this.left = left

    const item = this.item.value
    if (!this.init && width > 0 && height > 0) {
      this.init = true
      if (item.initCallback) {
        item.initCallback(item, this as unknown as GridsterItem)
      }
      if (options.itemInitCallback) {
        options.itemInitCallback(item, this as unknown as GridsterItem)
      }
      this.onItemInit?.(item, this)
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
      if (options.itemResizeCallback) {
        options.itemResizeCallback(item, this as unknown as GridsterItem)
      }
      this.onItemResize?.(item, this)
    }
  }

  itemChanged(): void {
    const options = this.gridster.options()
    const item = this.item.value
    if (options.itemChangeCallback) {
      options.itemChangeCallback(item, this as unknown as GridsterItem)
    }
    this.onItemChange?.(item, this)
  }

  checkItemChanges(newValue: GridsterItemConfig, oldValue: GridsterItemConfig): void {
    if (newValue.rows === oldValue.rows && newValue.cols === oldValue.cols && newValue.x === oldValue.x && newValue.y === oldValue.y) {
      return
    }
    const $item = this.$item.value
    if (this.gridster.checkCollision($item)) {
      $item.x = oldValue.x || 0
      $item.y = oldValue.y || 0
      $item.cols = oldValue.cols || 1
      $item.rows = oldValue.rows || 1
      this.setSize()
    }
    else {
      const item = this.item.value
      item.cols = $item.cols
      item.rows = $item.rows
      item.x = $item.x
      item.y = $item.y
      // angular: `calculateLayout$.next()` (debounceTime(0) → microtask).
      // vue3 `gridster.layoutTrigger` is the equivalent microtask-debounced
      // trigger set up in Gridster.init(); direct `calculateLayout()` would
      // re-run a full layout for every property assignment during push,
      // drag, resize, etc., causing N× slowdowns.
      this.gridster.layoutTrigger?.()
      this.itemChanged()
    }
  }

  canBeDragged(): boolean {
    const gridDragEnabled = this.gridster.$options().draggable.enabled
    const $item = this.$item.value
    const itemDragEnabled = $item.dragEnabled === undefined ? gridDragEnabled : $item.dragEnabled
    return !this.gridster.mobile && gridDragEnabled && itemDragEnabled
  }

  canBeResized(): boolean {
    const gridResizable = this.gridster.$options().resizable.enabled
    const $item = this.$item.value
    const itemResizable = $item.resizeEnabled === undefined ? gridResizable : $item.resizeEnabled
    return !this.gridster.mobile && gridResizable && itemResizable
  }

  getResizableHandles(): ResizableHandles {
    const gridResizableHandles = this.gridster.$options().resizable.handles
    const itemResizableHandles = this.$item.value.resizableHandles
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
      this.item.value.layerIndex = this.$item.value.layerIndex = targetIndex > topIndex ? topIndex : targetIndex
    }
  }

  sendToBack(offset: number): void {
    if (offset && offset <= 0) {
      return
    }
    const layerIndex = this.getLayerIndex()
    if (layerIndex > 0) {
      const targetIndex = offset ? layerIndex - offset : 0
      this.item.value.layerIndex = this.$item.value.layerIndex = targetIndex < 0 ? 0 : targetIndex
    }
  }

  private getLayerIndex(): number {
    const item = this.item.value
    if (item.layerIndex !== undefined) {
      return item.layerIndex
    }
    if (this.gridster.$options().defaultLayerIndex !== undefined) {
      return this.gridster.$options().defaultLayerIndex
    }
    return 0
  }

  /** Public read of `getLayerIndex` so template-ref consumers can introspect. */
  getLayerIndexPublic(): number {
    return this.getLayerIndex()
  }
}

/**
 * Bridge used by the SFC: returns a tiny reactive wrapper that mirrors
 * the angular `signal()`-style access (`isMoving()` / `isResizing()`) so
 * draggable / resizable helpers (which still use the `.set()` API) stay
 * type-compatible with the class field we already expose.
 */
export interface GridsterItemWithSigs extends GridsterItem {
  isMovingSig: ComputedRef<boolean>
  isResizingSig: ComputedRef<boolean>
  resizableHandlesSig: ComputedRef<ResizableHandles>
  resizeEnabledSig: ComputedRef<boolean>
}

const _anyGridster: Gridster = null
