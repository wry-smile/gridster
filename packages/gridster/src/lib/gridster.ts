import type { Ref } from 'vue'
import type { GridsterApi, GridsterConfig, GridsterConfigStrict } from './gridsterConfig'
import type { GridsterItem } from './gridsterItem'
import type { GridsterItemConfig } from './gridsterItemConfig'
import { shallowRef, watch } from 'vue'
import { GridsterCompact } from './gridsterCompact'
import { GridType } from './gridsterConfig'
import { GridsterConfigService } from './gridsterConfig.constant'
import { GridsterEmptyCell } from './gridsterEmptyCell'
import { GridsterRenderer } from './gridsterRenderer'
import { GridsterUtils } from './gridsterUtils'

/**
 * Direct DOM helper interface — replaces Angular Renderer2 in the algorithm
 * core. The Vue SFC adapter (`vue/Gridster.vue`) builds one of these from the
 * template ref + a tiny set of add/remove class helpers.
 */
export interface GridsterDomRenderer {
  setStyle: (el: Element, name: string, value: string | number | null) => void
  addClass: (el: Element, cls: string) => void
  removeClass: (el: Element, cls: string) => void
  listen: (target: string | Element, eventName: string, callback: (event: Event) => void) => () => void
}

/**
 * Vue3 port of angular-gridster2's `Gridster` component.
 *
 * Designed to be created inside a Vue SFC's `<script setup>` and then passed
 * down to `<GridsterItem>` via `provide()`/`inject()`. Mirrors the
 * angular-gridster2 source one-for-one in terms of state, helpers, and the
 * layout calculation pipeline — what changes is the reactivity plumbing.
 */
export class Gridster {
  /**
   * Underlying reactive options input — bound to `props.options` in the SFC.
   * Private to discourage direct access from outside; consumers should call
   * `gridster.options()` / `gridster.$options()` instead, which mirrors the
   * angular-gridster2 API surface.
   */
  private _optionsRef: Ref<GridsterConfig>

  /** Lazily-built merged options snapshot. Recomputed on each options change. */
  private _optionsCache: GridsterConfig = JSON.parse(JSON.stringify(GridsterConfigService))
  private _$optionsCache: GridsterConfigStrict = JSON.parse(JSON.stringify(GridsterConfigService))

  readonly renderer!: GridsterDomRenderer

  // Assigned in the constructor (and re-assigned by `setEl` when SFC swaps
  // the placeholder for the real DOM ref). The `!` silences strict-property-
  // initialization in IDE tooling without changing runtime behavior.
  el!: HTMLElement
  readonly api!: GridsterApi
  readonly grid: GridsterItem[] = []
  readonly gridColumns: number[] = []
  readonly gridRows: number[] = []

  movingItem: GridsterItemConfig | null = null
  mobile = false
  curWidth = 0
  curHeight = 0
  columns = 0
  rows = 0
  curColWidth = 0
  curRowHeight = 0
  windowResize: (() => void) | null = null
  dragInProgress = false
  emptyCell: GridsterEmptyCell = new GridsterEmptyCell(this)
  compact: GridsterCompact = new GridsterCompact(this)
  gridRenderer: GridsterRenderer = new GridsterRenderer(this)

  /** Mirror of angular `input.required<GridsterConfig>()` — call to read. */
  options(): GridsterConfig {
    return this._optionsCache
  }

  /** Mirror of angular `$options` computed — call to read the merged defaults. */
  $options(): GridsterConfigStrict {
    return this._$optionsCache
  }

  /** ViewChild-like preview ref, set by the SFC on mount. */
  gridsterPreview: GridsterPreviewBridge | null = null

  /**
   * Debounced layout trigger; mirrors angular's `calculateLayout$` Subject
   * (debounceTime(0) → microtask). Public so GridsterItem.checkItemChanges
   * can request a re-layout without bypassing the debouncer — direct
   * `calculateLayout()` would re-run a full layout per property assignment
   * during push / drag / resize chains.
   */
  layoutTrigger: (() => void) | null = null
  private layoutRaf: number | null = null

  /** Resize debouncer; mirrors angular's `resize$` + switchMap(timer(100)). */
  private resizeTimer: ReturnType<typeof setTimeout> | null = null

  private optionsDisposer: (() => void) | null = null
  private destroyFns: Array<() => void> = []

  /** Re-build the merged config caches. Called whenever the user's options change. */
  private recomputeOptionsCache(): void {
    const userOpts = this._optionsRef?.value
    this._optionsCache = userOpts ?? {}
    this._$optionsCache = GridsterUtils.merge(
      JSON.parse(JSON.stringify(GridsterConfigService)),
      this._optionsCache,
      GridsterConfigService,
    )
  }

  constructor(options: Ref<GridsterConfig>, el: HTMLElement, renderer: GridsterDomRenderer) {
    this._optionsRef = options
    this.el = el
    this.renderer = renderer
    // First-pass snapshot merge so `$options()` is well-defined even before the
    // very first watch fires — critical for setup-synchronous code paths
    // (computed() / dependency injection / template render right after mount).
    this.recomputeOptionsCache()

    this.api = {
      calculateLayout: () => this.calculateLayout(),
      resize: () => this.onResize(),
      getNextPossiblePosition: (newItem: GridsterItemConfig, startingFrom?: { y?: number, x?: number }) =>
        this.getNextPossiblePosition(newItem, startingFrom),
      getFirstPossiblePosition: (item: GridsterItemConfig) => this.getFirstPossiblePosition(item),
      getLastPossiblePosition: (item: GridsterItemConfig) => this.getLastPossiblePosition(item),
      getItemComponent: (item: GridsterItemConfig) => this.getItemComponent(item),
    }

    // Debounce effect for layout — equivalent to `Subject + debounceTime(0)`.
    // Skip the microtask if `this.el` is detached (placeholder); the SFC's
    // onMounted will call setEl + scheduleLayout once the real DOM root is
    // mounted. Running calculateLayout against the placeholder would compute
    // dimensions from a zero-width detached node and (worse) toggle the
    // `.mobile` class onto the wrong element — which then never sees the class
    // once the real .gridster div is mounted, breaking mobile item layout.
    let layoutScheduled = false
    const scheduleLayout = (): void => {
      if (layoutScheduled) {
        return
      }
      if (!this.el.isConnected) {
        return
      }
      layoutScheduled = true
      // next microtask is the closest Vue3 equivalent to rxjs debounceTime(0)
      Promise.resolve().then(() => {
        layoutScheduled = false
        this.calculateLayout()
      })
    }
    this.layoutTrigger = scheduleLayout

    this.optionsDisposer = watch(
      this._optionsRef,
      () => {
        this.recomputeOptionsCache()
        const $options = this._$optionsCache
        if (!$options.disableWindowResize && !this.windowResize) {
          this.windowResize = this.renderer.listen('window', 'resize', this.onResize)
        }
        else if ($options.disableWindowResize && this.windowResize) {
          this.windowResize()
          this.windowResize = null
        }
        this.emptyCell.updateOptions()
        this.columns = $options.minCols
        this.rows = $options.minRows + $options.addEmptyRowsCount
        this.setGridSize()
        scheduleLayout()
      },
      { immediate: true, deep: true },
    )

    if (typeof window !== 'undefined') {
      const beforeUnload = (): void => this.destroy()
      window.addEventListener('beforeunload', beforeUnload)
      this.destroyFns.push(() => window.removeEventListener('beforeunload', beforeUnload))
    }
  }

  /** Bridge used by the SFC to satisfy Gridster.previewStyle without circular imports. */
  setPreviewBridge(bridge: GridsterPreviewBridge): void {
    this.gridsterPreview = bridge
  }

  // ------ Function for swapWhileDragging option

  // identical to checkCollision() except that here we add boundaries.
  static checkCollisionTwoItemsForSwaping(item: GridsterItemConfig, item2: GridsterItemConfig): boolean {
    // if the cols or rows of the items are 1 , doesn't make any sense to set a boundary. Only if the item is bigger we set a boundary
    const horizontalBoundaryItem1 = item.cols === 1 ? 0 : 1
    const horizontalBoundaryItem2 = item2.cols === 1 ? 0 : 1
    const verticalBoundaryItem1 = item.rows === 1 ? 0 : 1
    const verticalBoundaryItem2 = item2.rows === 1 ? 0 : 1
    return (
      item.x + horizontalBoundaryItem1 < item2.x + item2.cols
      && item.x + item.cols > item2.x + horizontalBoundaryItem2
      && item.y + verticalBoundaryItem1 < item2.y + item2.rows
      && item.y + item.rows > item2.y + verticalBoundaryItem2
    )
  }

  checkCollisionTwoItems(item: GridsterItemConfig, item2: GridsterItemConfig): boolean {
    const collision = item.x < item2.x + item2.cols && item.x + item.cols > item2.x && item.y < item2.y + item2.rows && item.y + item.rows > item2.y
    if (!collision) {
      return false
    }
    if (!this.$options().allowMultiLayer) {
      return true
    }
    const defaultLayerIndex = this.$options().defaultLayerIndex
    const layerIndex = item.layerIndex === undefined ? defaultLayerIndex : item.layerIndex
    const layerIndex2 = item2.layerIndex === undefined ? defaultLayerIndex : item2.layerIndex
    return layerIndex === layerIndex2
  }

  init(): void {
    const options = this.options()
    if (options.initCallback) {
      options.initCallback(this as unknown as Gridster, this.api)
    }
  }

  /**
   * Swap the host element after construction. Used by the SFC to install a
   * placeholder during setup (so `provide()` can run synchronously) and then
   * promote the real DOM root once `onMounted` runs.
   */
  setEl(next: HTMLElement): void {
    this.el = next
  }

  destroy(): void {
    if (this.windowResize) {
      this.windowResize()
      this.windowResize = null
    }
    const options = this.options()
    if (options && options.destroyCallback) {
      options.destroyCallback(this as unknown as Gridster)
    }
    this.emptyCell.destroy()
    this.emptyCell = null! as any
    this.compact.destroy()
    this.compact = null! as any

    this.optionsDisposer?.()
    this.optionsDisposer = null
    for (const fn of this.destroyFns) {
      try {
        fn()
      }
      catch {
        /* ignore */
      }
    }
    this.destroyFns = []
  }

  onResize = (): void => {
    if (this.el.clientWidth) {
      const $options = this.$options()
      if ($options.setGridSize) {
        // reset width/height so the size is recalculated afterward
        this.renderer.setStyle(this.el, 'width', '')
        this.renderer.setStyle(this.el, 'height', '')
      }
      this.setGridSize()
      this.calculateLayout()
    }
  }

  private resize(): void {
    let height: number
    let width: number
    if (this.$options().gridType === 'fit' && !this.mobile) {
      width = this.el.offsetWidth
      height = this.el.offsetHeight
    }
    else {
      width = this.el.clientWidth
      height = this.el.clientHeight
    }
    if ((width !== this.curWidth || height !== this.curHeight) && this.checkIfToResize()) {
      this.onResize()
    }
  }

  checkIfToResize(): boolean {
    const clientWidth = this.el.clientWidth
    const offsetWidth = this.el.offsetWidth
    const scrollWidth = this.el.scrollWidth
    const clientHeight = this.el.clientHeight
    const offsetHeight = this.el.offsetHeight
    const scrollHeight = this.el.scrollHeight
    const verticalScrollPresent = clientWidth < offsetWidth && scrollHeight > offsetHeight && scrollHeight - offsetHeight < offsetWidth - clientWidth
    const horizontalScrollPresent
      = clientHeight < offsetHeight && scrollWidth > offsetWidth && scrollWidth - offsetWidth < offsetHeight - clientHeight
    if (verticalScrollPresent) {
      return false
    }
    return !horizontalScrollPresent
  }

  checkIfMobile(): boolean {
    const $options = this.$options()
    if ($options.useBodyForBreakpoint) {
      return $options.mobileBreakpoint > document.body.clientWidth
    }
    else {
      return $options.mobileBreakpoint > this.curWidth
    }
  }

  setGridSize(): void {
    const el = this.el
    let width: number
    let height: number
    const $options = this.$options()
    if ($options.setGridSize || ($options.gridType === GridType.Fit && !this.mobile)) {
      width = el.offsetWidth
      height = el.offsetHeight
    }
    else {
      width = el.clientWidth
      height = el.clientHeight
    }
    this.curWidth = width
    this.curHeight = height
  }

  setGridDimensions(): void {
    // Skip until the real DOM root is mounted. addItem runs synchronously
    // inside each <GridsterItem>'s onMounted, which fires before the parent
    // <Gridster>'s onMounted where we call setEl(rootRef.value). Without
    // this guard, the very first setGridDimensions mutates the detached
    // placeholder (adding `.mobile` to it, reading offsetWidth=0, etc.).
    if (!this.el.isConnected) {
      return
    }
    this.setGridSize()
    if (!this.mobile && this.checkIfMobile()) {
      this.mobile = !this.mobile
      this.renderer.addClass(this.el, 'mobile')
    }
    else if (this.mobile && !this.checkIfMobile()) {
      this.mobile = !this.mobile
      this.renderer.removeClass(this.el, 'mobile')
    }
    const $options = this.$options()
    let rows = $options.minRows
    let columns = $options.minCols

    for (let i = this.grid.length - 1; i >= 0; i--) {
      const widget = this.grid[i]
      if (!widget.notPlaced) {
        const $item = widget.$item.value
        rows = Math.max(rows, $item.y + $item.rows)
        columns = Math.max(columns, $item.x + $item.cols)
      }
    }
    rows += $options.addEmptyRowsCount
    if (this.columns !== columns || this.rows !== rows) {
      this.columns = columns
      this.rows = rows
      const options = this.options()
      if (options.gridSizeChangedCallback) {
        options.gridSizeChangedCallback(this as unknown as Gridster)
      }
    }
  }

  calculateLayout(): void {
    if (this.compact) {
      this.compact.checkCompact()
    }

    this.setGridDimensions()
    const $options = this.$options()
    if ($options.outerMargin) {
      let marginWidth = -$options.margin
      if ($options.outerMarginLeft !== null) {
        marginWidth += $options.outerMarginLeft
        this.renderer.setStyle(this.el, 'padding-left', `${$options.outerMarginLeft}px`)
      }
      else {
        marginWidth += $options.margin
        this.renderer.setStyle(this.el, 'padding-left', `${$options.margin}px`)
      }
      if ($options.outerMarginRight !== null) {
        marginWidth += $options.outerMarginRight
        this.renderer.setStyle(this.el, 'padding-right', `${$options.outerMarginRight}px`)
      }
      else {
        marginWidth += $options.margin
        this.renderer.setStyle(this.el, 'padding-right', `${$options.margin}px`)
      }
      this.curColWidth = (this.curWidth - marginWidth) / this.columns
      let marginHeight = -$options.margin
      if ($options.outerMarginTop !== null) {
        marginHeight += $options.outerMarginTop
        this.renderer.setStyle(this.el, 'padding-top', `${$options.outerMarginTop}px`)
      }
      else {
        marginHeight += $options.margin
        this.renderer.setStyle(this.el, 'padding-top', `${$options.margin}px`)
      }
      if ($options.outerMarginBottom !== null) {
        marginHeight += $options.outerMarginBottom
        this.renderer.setStyle(this.el, 'padding-bottom', `${$options.outerMarginBottom}px`)
      }
      else {
        marginHeight += $options.margin
        this.renderer.setStyle(this.el, 'padding-bottom', `${$options.margin}px`)
      }
      this.curRowHeight = ((this.curHeight - marginHeight) / this.rows) * $options.rowHeightRatio
    }
    else {
      this.curColWidth = (this.curWidth + $options.margin) / this.columns
      this.curRowHeight = ((this.curHeight + $options.margin) / this.rows) * $options.rowHeightRatio
      this.renderer.setStyle(this.el, 'padding-left', `${0}px`)
      this.renderer.setStyle(this.el, 'padding-right', `${0}px`)
      this.renderer.setStyle(this.el, 'padding-top', `${0}px`)
      this.renderer.setStyle(this.el, 'padding-bottom', `${0}px`)
    }
    this.gridRenderer.updateGridster()

    if ($options.setGridSize) {
      this.renderer.addClass(this.el, 'gridSize')
      if (!this.mobile) {
        this.renderer.setStyle(this.el, 'width', `${this.columns * this.curColWidth + $options.margin}px`)
        this.renderer.setStyle(this.el, 'height', `${this.rows * this.curRowHeight + $options.margin}px`)
      }
    }
    else {
      this.renderer.removeClass(this.el, 'gridSize')
      this.renderer.setStyle(this.el, 'width', '')
      this.renderer.setStyle(this.el, 'height', '')
    }
    this.updateGrid()

    for (let i = this.grid.length - 1; i >= 0; i--) {
      const widget = this.grid[i]
      widget.setSize()
      widget.drag.toggle()
      widget.resize.toggle()
    }

    // schedule a debounced resize check (mirrors `switchMap(timer(100))`).
    if (this.resizeTimer) {
      clearTimeout(this.resizeTimer)
    }
    this.resizeTimer = setTimeout(() => this.resize(), 100)
  }

  updateGrid(): void {
    const $options = this.$options()
    if ($options.displayGrid === 'always' && !this.mobile) {
      this.renderer.addClass(this.el, 'display-grid')
    }
    else if ($options.displayGrid === 'onDrag&Resize' && this.dragInProgress) {
      this.renderer.addClass(this.el, 'display-grid')
    }
    else if ($options.displayGrid === 'none' || !this.dragInProgress || this.mobile) {
      this.renderer.removeClass(this.el, 'display-grid')
    }
    this.setGridDimensions()
    this.gridColumns.length = Gridster.getNewArrayLength(this.columns, this.curWidth, this.curColWidth)
    this.gridRows.length = Gridster.getNewArrayLength(this.rows, this.curHeight, this.curRowHeight)
  }

  addItem(itemComponent: GridsterItem): void {
    const $item = itemComponent.$item.value
    const item = itemComponent.item.value
    const $options = this.$options()
    if ($item.cols === undefined) {
      $item.cols = $options.defaultItemCols
      item.cols = $item.cols
      itemComponent.itemChanged()
    }
    if ($item.rows === undefined) {
      $item.rows = $options.defaultItemRows
      item.rows = $item.rows
      itemComponent.itemChanged()
    }
    if ($item.x === -1 || $item.y === -1) {
      this.autoPositionItem(itemComponent)
    }
    else if (this.checkCollision($item)) {
      if (!$options.disableWarnings) {
        itemComponent.notPlaced = true
        console.warn(
          `Can't be placed in the bounds of the dashboard, trying to auto position!/n${
            JSON.stringify(itemComponent.item, ['cols', 'rows', 'x', 'y'])}`,
        )
      }
      if (!$options.disableAutoPositionOnConflict) {
        this.autoPositionItem(itemComponent)
      }
      else {
        itemComponent.notPlaced = true
      }
    }
    this.grid.push(itemComponent)
    this.layoutTrigger?.()
  }

  removeItem(itemComponent: GridsterItem): void {
    this.grid.splice(this.grid.indexOf(itemComponent), 1)
    this.layoutTrigger?.()

    const options = this.options()
    if (options.itemRemovedCallback) {
      options.itemRemovedCallback(itemComponent.item.value, itemComponent as unknown as GridsterItem)
    }

    // check the moving item was removed
    if (this.movingItem && this.movingItem === itemComponent.$item.value) {
      this.movingItem = null
      this.previewStyle()
    }
  }

  checkCollision(item: GridsterItemConfig, checkRatio?: boolean): GridsterItem | boolean {
    let collision: GridsterItem | boolean = false
    const options = this.options()
    if (options.itemValidateCallback) {
      collision = !options.itemValidateCallback(item)
    }
    if (!collision && this.checkGridCollision(item, checkRatio)) {
      collision = true
    }
    if (!collision) {
      const c = this.findItemWithItem(item)
      if (c) {
        collision = c
      }
    }
    return collision
  }

  checkGridCollision(item: GridsterItemConfig, checkRatio = false): boolean {
    const $options = this.$options()
    const noNegativePosition = item.y > -1 && item.x > -1
    const maxGridCols = item.cols + item.x <= $options.maxCols
    const maxGridRows = item.rows + item.y <= $options.maxRows
    const maxItemCols = item.maxItemCols === undefined ? $options.maxItemCols : item.maxItemCols
    const minItemCols = item.minItemCols === undefined ? $options.minItemCols : item.minItemCols
    const maxItemRows = item.maxItemRows === undefined ? $options.maxItemRows : item.maxItemRows
    const minItemRows = item.minItemRows === undefined ? $options.minItemRows : item.minItemRows
    const inColsLimits = item.cols <= maxItemCols && item.cols >= minItemCols
    const inRowsLimits = item.rows <= maxItemRows && item.rows >= minItemRows
    let inRatio: boolean = true
    if (checkRatio) {
      const itemAspectRatio = item.itemAspectRatio || $options.itemAspectRatio
      if (itemAspectRatio) {
        inRatio = item.cols / item.rows === itemAspectRatio
      }
    }
    const minAreaLimit = item.minItemArea === undefined ? $options.minItemArea : item.minItemArea
    const maxAreaLimit = item.maxItemArea === undefined ? $options.maxItemArea : item.maxItemArea
    const area = item.cols * item.rows
    const inMinArea = minAreaLimit <= area
    const inMaxArea = maxAreaLimit >= area
    return !(noNegativePosition && maxGridCols && maxGridRows && inRatio && inColsLimits && inRowsLimits && inMinArea && inMaxArea)
  }

  findItemWithItem(item: GridsterItemConfig): GridsterItem | boolean {
    for (let i = 0; i < this.grid.length; i++) {
      const widget = this.grid[i]
      if (widget.$item.value !== item && this.checkCollisionTwoItems(widget.$item.value, item)) {
        return widget
      }
    }
    return false
  }

  findItemsWithItem(item: GridsterItemConfig): GridsterItem[] {
    const a: GridsterItem[] = []
    for (let i = 0; i < this.grid.length; i++) {
      const widget = this.grid[i]
      if (widget.$item.value !== item && this.checkCollisionTwoItems(widget.$item.value, item)) {
        a.push(widget)
      }
    }
    return a
  }

  autoPositionItem(itemComponent: GridsterItem): void {
    if (this.getNextPossiblePosition(itemComponent.$item.value)) {
      itemComponent.notPlaced = false
      itemComponent.item.value.x = itemComponent.$item.value.x
      itemComponent.item.value.y = itemComponent.$item.value.y
      itemComponent.itemChanged()
    }
    else {
      itemComponent.notPlaced = true
      if (!this.$options().disableWarnings) {
        console.warn(`Can't be placed in the bounds of the dashboard!/n${JSON.stringify(itemComponent.item, ['cols', 'rows', 'x', 'y'])}`)
      }
    }
  }

  getNextPossiblePosition = (newItem: GridsterItemConfig, startingFrom: { y?: number, x?: number } = {}): boolean => {
    const $options = this.$options()
    if (newItem.cols === -1) {
      newItem.cols = $options.defaultItemCols
    }
    if (newItem.rows === -1) {
      newItem.rows = $options.defaultItemRows
    }
    this.setGridDimensions()
    for (let y = startingFrom.y || 0; y < this.rows; y++) {
      newItem.y = y
      for (let x = startingFrom.x || 0; x < this.columns; x++) {
        newItem.x = x
        if (!this.checkCollision(newItem)) {
          return true
        }
      }
    }
    const canAddToRows = $options.maxRows >= this.rows + newItem.rows
    const canAddToColumns = $options.maxCols >= this.columns + newItem.cols
    const addToRows = this.rows <= this.columns && canAddToRows
    if (!addToRows && canAddToColumns) {
      newItem.x = this.columns
      newItem.y = 0
      return true
    }
    else if (canAddToRows) {
      newItem.y = this.rows
      newItem.x = 0
      return true
    }
    return false
  }

  getFirstPossiblePosition = (item: GridsterItemConfig): GridsterItemConfig => {
    const tmpItem = Object.assign({}, item)
    this.getNextPossiblePosition(tmpItem)
    return tmpItem
  }

  getLastPossiblePosition = (item: GridsterItemConfig): GridsterItemConfig => {
    let farthestItem: { y: number, x: number } = { y: 0, x: 0 }
    farthestItem = this.grid.reduce(
      (prev: { y: number, x: number }, curr: GridsterItem) => {
        const $item = curr.$item.value
        const currCoords = {
          y: $item.y + $item.rows - 1,
          x: $item.x + $item.cols - 1,
        }
        if (GridsterUtils.compareItems(prev, currCoords) === 1) {
          return currCoords
        }
        else {
          return prev
        }
      },
      farthestItem,
    )

    const tmpItem = Object.assign({}, item)
    this.getNextPossiblePosition(tmpItem, farthestItem)
    return tmpItem
  }

  pixelsToPositionX(x: number, roundingMethod: (x: number) => number, noLimit?: boolean): number {
    const position = roundingMethod(x / this.curColWidth)
    if (noLimit) {
      return position
    }
    else {
      const maxPosition = Math.max(this.$options().maxCols - 1, 0)
      return Math.min(Math.max(position, 0), maxPosition)
    }
  }

  pixelsToPositionY(y: number, roundingMethod: (x: number) => number, noLimit?: boolean): number {
    const position = roundingMethod(y / this.curRowHeight)
    if (noLimit) {
      return position
    }
    else {
      const maxPosition = Math.max(this.$options().maxRows - 1, 0)
      return Math.min(Math.max(position, 0), maxPosition)
    }
  }

  positionXToPixels(x: number): number {
    return x * this.curColWidth
  }

  positionYToPixels(y: number): number {
    return y * this.curRowHeight
  }

  getItemComponent(item: GridsterItemConfig): GridsterItem | undefined {
    return this.grid.find(c => c.item.value === item)
  }

  // ------ Functions for swapWhileDragging option

  // identical to checkCollision() except that this function calls findItemWithItemForSwaping() instead of findItemWithItem()
  checkCollisionForSwaping(item: GridsterItemConfig): GridsterItem | boolean {
    let collision: GridsterItem | boolean = false
    const options = this.options()
    if (options.itemValidateCallback) {
      collision = !options.itemValidateCallback(item)
    }
    if (!collision && this.checkGridCollision(item)) {
      collision = true
    }
    if (!collision) {
      const c = this.findItemWithItemForSwapping(item)
      if (c) {
        collision = c
      }
    }
    return collision
  }

  // identical to findItemWithItem() except that this function calls checkCollisionTwoItemsForSwaping() instead of checkCollisionTwoItems()
  findItemWithItemForSwapping(item: GridsterItemConfig): GridsterItem | boolean {
    for (let i = this.grid.length - 1; i > -1; i--) {
      const widget = this.grid[i]
      if (widget.$item.value !== item && Gridster.checkCollisionTwoItemsForSwaping(widget.$item.value, item)) {
        return widget
      }
    }
    return false
  }

  previewStyle(drag = false): void {
    const preview = this.gridsterPreview

    if (this.movingItem) {
      if (this.compact && drag) {
        this.compact.checkCompactItem(this.movingItem)
      }
      preview?.previewStyle(this.movingItem)
    }
    else {
      preview?.previewStyle(null)
    }
  }

  // ------ End of functions for swapWhileDragging option

  private static getNewArrayLength(length: number, overallSize: number, size: number): number {
    const newLength = Math.max(length, Math.floor(overallSize / size))

    if (newLength < 0) {
      return 0
    }

    if (Number.isFinite(newLength)) {
      return Math.floor(newLength)
    }

    return 0
  }
}

/**
 * Minimal contract between the Gridster core and the SFC preview.
 * Avoids importing the full GridsterPreview class to prevent circular types.
 */
export interface GridsterPreviewBridge {
  previewStyle: (item: GridsterItemConfig | null) => void
}

/**
 * Re-export the symbol used by templates / inject so consumers don't have to
 * touch internal types.
 */
export const GridsterPreviewKey = Symbol('GridsterPreview') as unknown as import('vue').InjectionKey<GridsterPreviewBridge>

// shallowRef factory exposed for callers wanting a stable reactive container
// for `options` input when constructing Gridster outside a SFC.
export function asGridsterOptionsRef(initial: GridsterConfig): Ref<GridsterConfig> {
  return shallowRef(initial)
}
