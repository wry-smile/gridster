import type { ComputedRef, Ref, ShallowRef } from 'vue'
import type { Gridster } from './gridster'
import type { GridsterItem } from './gridsterItem'
import type { ResizableHandles } from './gridsterItemConfig'
import type { GridsterResizeEventType } from './gridsterResizeEventType'
import { computed, shallowRef } from 'vue'
import { DirTypes } from './gridsterConfig'
import { GridsterPush } from './gridsterPush'
import { GridsterPushResize } from './gridsterPushResize'
import { cancelScroll, scroll } from './gridsterScroll'
import { GridsterUtils } from './gridsterUtils'

export class GridsterResizable {
  lastMouse = {
    clientX: 0,
    clientY: 0,
  }

  itemBackup = { x: 0, y: 0, cols: 0, rows: 0 }
  resizeEventScrollType: GridsterResizeEventType = {
    west: false,
    east: false,
    north: false,
    south: false,
  }

  /**
   * The direction function may reference any of the `GridsterResizable` class methods, that are
   * responsible for gridster resize when the `dragmove` event is being handled. E.g. it may reference
   * the `handleNorth` method when the north handle is pressed and moved by a mouse.
   */
  private directionFunction: ((event: Pick<MouseEvent, 'clientX' | 'clientY'>) => void) | null = null

  // Exposed as shallow refs (not plain values) so the parent SFC's `computed`
  // can re-evaluate when `toggle()` updates them after `calculateLayout`.
  // Angular-gridster2 used signals here — Vue's `shallowRef` is the closest
  // match because the values are primitives / flat objects.
  resizeEnabled: ShallowRef<boolean> = shallowRef(false)
  resizableHandles: ShallowRef<ResizableHandles> = shallowRef({
    s: false,
    e: false,
    n: false,
    w: false,
    se: false,
    ne: false,
    sw: false,
    nw: false,
  })

  // Listener cleanup callbacks returned by `renderer.listen(…)`. Assigned in
  // dragStart / dragStartDelay and only invoked after that, so the runtime
  // never calls them while still empty. `!` silences strict-property-init.
  mousemove!: () => void
  mouseup!: () => void
  mouseleave!: () => void
  cancelOnBlur!: () => void
  touchmove!: () => void
  touchend!: () => void
  touchcancel!: () => void
  // push / pushResize are constructed in `ngOnInit`, so `!` is needed.
  push!: GridsterPush
  pushResize!: GridsterPushResize
  // Pixel-bound geometry, all populated in `dragStart`. Defaulting to 0 is
  // runtime-equivalent to undefined because every read happens after dragStart
  // — see the matching audit in gridsterDraggable / Memory.
  minHeight = 0
  minWidth = 0
  offsetTop = 0
  offsetLeft = 0
  diffTop = 0
  diffLeft = 0
  diffRight = 0
  diffBottom = 0
  margin = 0
  outerMarginTop: number | null = null
  outerMarginRight: number | null = null
  outerMarginBottom: number | null = null
  outerMarginLeft: number | null = null
  originalClientX = 0
  originalClientY = 0
  top = 0
  left = 0
  bottom = 0
  right = 0
  width = 0
  height = 0
  hasRatio = false
  // Pending zero-delay timer scheduled from `dragStop` (the resizing-class
  // cleanup). Stored so `destroy()` can cancel them — otherwise they fire
  // after the parent <GridsterItem> has unmounted and touch
  // `this.gridsterItem.renderer` → `Cannot read properties of null`.
  private pendingTimers: Array<ReturnType<typeof setTimeout>> = []

  constructor(private gridsterItem: GridsterItem) {}

  get gridster(): Gridster {
    return this.gridsterItem.gridster
  }

  destroy(): void {
    if (this.gridster) {
      this.gridster.previewStyle()
    }
    for (const t of this.pendingTimers) {
      clearTimeout(t)
    }
    this.pendingTimers = []
    this.gridsterItem = null! as any
  }

  dragStart(e: MouseEvent): void {
    if ((e.which && e.which !== 1) || this.gridster.dragInProgress) {
      return
    }
    const options = this.gridster.options()
    const $options = this.gridster.$options()
    if (options.resizable && options.resizable.start) {
      options.resizable.start(this.gridsterItem.item.value, this.gridsterItem, e)
    }
    e.stopPropagation()
    e.preventDefault()

    this.mousemove = this.gridsterItem.renderer.listen('document', 'mousemove', this.dragMove)
    this.touchmove = this.gridster.renderer.listen(this.gridster.el, 'touchmove', this.dragMove)
    this.mouseup = this.gridsterItem.renderer.listen('document', 'mouseup', this.dragStop)
    this.mouseleave = this.gridsterItem.renderer.listen('document', 'mouseleave', this.dragStop)
    this.cancelOnBlur = this.gridsterItem.renderer.listen('window', 'blur', this.dragStop)
    this.touchend = this.gridsterItem.renderer.listen('document', 'touchend', this.dragStop)
    this.touchcancel = this.gridsterItem.renderer.listen('document', 'touchcancel', this.dragStop)

    this.gridsterItem.renderer.addClass(this.gridsterItem.el, 'gridster-item-resizing')
    this.gridsterItem.isResizing.value = true
    this.lastMouse.clientX = e.clientX
    this.lastMouse.clientY = e.clientY
    this.left = this.gridsterItem.left
    this.top = this.gridsterItem.top
    this.originalClientX = e.clientX
    this.originalClientY = e.clientY
    this.width = this.gridsterItem.width
    this.height = this.gridsterItem.height
    this.bottom = this.gridsterItem.top + this.gridsterItem.height
    this.right = this.gridsterItem.left + this.gridsterItem.width
    this.margin = $options.margin
    this.outerMarginTop = $options.outerMarginTop
    this.outerMarginRight = $options.outerMarginRight
    this.outerMarginBottom = $options.outerMarginBottom
    this.outerMarginLeft = $options.outerMarginLeft
    this.offsetLeft = this.gridster.el.scrollLeft - this.gridster.el.offsetLeft
    this.offsetTop = this.gridster.el.scrollTop - this.gridster.el.offsetTop
    this.diffLeft = e.clientX + this.offsetLeft - this.left
    this.diffRight = e.clientX + this.offsetLeft - this.right
    this.diffTop = e.clientY + this.offsetTop - this.top
    this.diffBottom = e.clientY + this.offsetTop - this.bottom
    this.minHeight = this.gridster.positionYToPixels(this.gridsterItem.$item.value.minItemRows || $options.minItemRows) - this.margin
    this.minWidth = this.gridster.positionXToPixels(this.gridsterItem.$item.value.minItemCols || $options.minItemCols) - this.margin
    this.gridster.movingItem = this.gridsterItem.$item.value
    this.gridster.previewStyle()
    this.push = new GridsterPush(this.gridsterItem)
    this.pushResize = new GridsterPushResize(this.gridsterItem)
    this.gridster.dragInProgress = true
    this.hasRatio = !!($options.itemAspectRatio || this.gridsterItem.$item.value.itemAspectRatio)
    this.itemBackup = { x: 0, y: 0, cols: 0, rows: 0 }
    this.gridster.updateGrid()

    const { classList } = e.target as HTMLElement

    if (classList.contains('handle-n')) {
      this.resizeEventScrollType.north = true
      this.directionFunction = this.handleNorth
    }
    else if (classList.contains('handle-w')) {
      if ($options.dirType === DirTypes.RTL) {
        this.resizeEventScrollType.east = true
        this.directionFunction = this.handleEast
      }
      else {
        this.resizeEventScrollType.west = true
        this.directionFunction = this.handleWest
      }
    }
    else if (classList.contains('handle-s')) {
      this.resizeEventScrollType.south = true
      this.directionFunction = this.handleSouth
    }
    else if (classList.contains('handle-e')) {
      if ($options.dirType === DirTypes.RTL) {
        this.resizeEventScrollType.west = true
        this.directionFunction = this.handleWest
      }
      else {
        this.resizeEventScrollType.east = true
        this.directionFunction = this.handleEast
      }
    }
    else if (classList.contains('handle-nw')) {
      if ($options.dirType === DirTypes.RTL) {
        this.resizeEventScrollType.north = true
        this.resizeEventScrollType.east = true
        this.directionFunction = this.handleNorthEast
      }
      else {
        this.resizeEventScrollType.north = true
        this.resizeEventScrollType.west = true
        this.directionFunction = this.handleNorthWest
      }
    }
    else if (classList.contains('handle-ne')) {
      if ($options.dirType === DirTypes.RTL) {
        this.resizeEventScrollType.north = true
        this.resizeEventScrollType.west = true
        this.directionFunction = this.handleNorthWest
      }
      else {
        this.resizeEventScrollType.north = true
        this.resizeEventScrollType.east = true
        this.directionFunction = this.handleNorthEast
      }
    }
    else if (classList.contains('handle-sw')) {
      if ($options.dirType === DirTypes.RTL) {
        this.resizeEventScrollType.south = true
        this.resizeEventScrollType.east = true
        this.directionFunction = this.handleSouthEast
      }
      else {
        this.resizeEventScrollType.south = true
        this.resizeEventScrollType.west = true
        this.directionFunction = this.handleSouthWest
      }
    }
    else if (classList.contains('handle-se')) {
      if ($options.dirType === DirTypes.RTL) {
        this.resizeEventScrollType.south = true
        this.resizeEventScrollType.west = true
        this.directionFunction = this.handleSouthWest
      }
      else {
        this.resizeEventScrollType.south = true
        this.resizeEventScrollType.east = true
        this.directionFunction = this.handleSouthEast
      }
    }
  }

  dragMove = (e: MouseEvent): void => {
    if (!this.gridster || !this.gridster.dragInProgress || !this.push || !this.pushResize) {
      return
    }

    if (this.directionFunction === null) {
      throw new Error('The `directionFunction` has not been set before calling `dragMove`.')
    }

    e.stopPropagation()
    e.preventDefault()
    GridsterUtils.checkTouchEvent(e)
    this.offsetTop = this.gridster.el.scrollTop - this.gridster.el.offsetTop
    this.offsetLeft = this.gridster.el.scrollLeft - this.gridster.el.offsetLeft
    scroll(this.gridster, this.left, this.top, this.width, this.height, e, this.lastMouse, this.directionFunction, true, this.resizeEventScrollType)

    const scale = this.gridster.$options().scale
    this.directionFunction({
      clientX: this.originalClientX + (e.clientX - this.originalClientX) / scale,
      clientY: this.originalClientY + (e.clientY - this.originalClientY) / scale,
    })

    this.lastMouse.clientX = e.clientX
    this.lastMouse.clientY = e.clientY
    this.gridster.updateGrid()
  }

  dragStop = (e: MouseEvent): void => {
    if (!this.gridster || !this.push || !this.pushResize) {
      return
    }

    e.stopPropagation()
    e.preventDefault()
    cancelScroll()
    this.mousemove()
    this.mouseup()
    this.mouseleave()
    this.cancelOnBlur()
    this.touchmove()
    this.touchend()
    this.touchcancel()
    this.gridster.dragInProgress = false
    this.resizeEventScrollType = {
      west: false,
      east: false,
      north: false,
      south: false,
    }
    this.gridster.updateGrid()
    const options = this.gridster.options()
    if (options.resizable && options.resizable.stop) {
      Promise.resolve(options.resizable.stop(this.gridsterItem.item.value, this.gridsterItem, e)).then(this.makeResize, this.cancelResize)
    }
    else {
      this.makeResize()
    }
    this.pendingTimers.push(setTimeout(() => {
      // Destroy may have run between schedule and fire — guard before
      // dereferencing the (possibly null) gridsterItem.
      if (!this.gridsterItem) {
        return
      }
      this.gridsterItem.renderer.removeClass(this.gridsterItem.el, 'gridster-item-resizing')
      this.gridsterItem.isResizing.value = false
      if (this.gridster) {
        this.gridster.movingItem = null
        this.gridster.previewStyle()
      }
    }))
  }

  cancelResize = (): void => {
    const push = this.push
    const pushResize = this.pushResize
    if (!push && !pushResize) {
      return
    }

    const $item = this.gridsterItem.$item.value
    const item = this.gridsterItem.item.value
    $item.cols = item.cols || 1
    $item.rows = item.rows || 1
    $item.x = item.x || 0
    $item.y = item.y || 0
    this.gridsterItem.setSize()
    if (push) {
      push.restoreItems()
      push.destroy()
      this.push = null!
    }
    if (pushResize) {
      pushResize.restoreItems()
      pushResize.destroy()
      this.pushResize = null!
    }
    this.directionFunction = null
  }

  makeResize = (): void => {
    const push = this.push
    const pushResize = this.pushResize
    if (!push && !pushResize) {
      return
    }

    this.gridsterItem.setSize()
    this.gridsterItem.checkItemChanges(this.gridsterItem.$item.value, this.gridsterItem.item.value)
    if (push) {
      push.setPushedItems()
      push.destroy()
      this.push = null!
    }
    if (pushResize) {
      pushResize.setPushedItems()
      pushResize.destroy()
      this.pushResize = null!
    }
    this.directionFunction = null
  }

  private check = (direction: string): boolean => {
    if (!this.push || !this.pushResize) {
      return false
    }

    if (this.hasRatio) {
      this.enforceAspectRatio()
    }
    this.pushResize.pushItems(direction)
    this.push.pushItems(direction, this.gridster.$options().disablePushOnResize)
    if (this.gridster.checkCollision(this.gridsterItem.$item.value, true)) {
      this.resetItem(this.hasRatio)
      return false
    }
    this.gridster.previewStyle()
    this.pushResize.checkPushBack()
    this.push.checkPushBack()
    return true
  }

  private getNewNorthPosition = (e: MouseEvent): number => {
    this.top = e.clientY + this.offsetTop - this.diffTop
    this.height = this.bottom - this.top
    if (this.minHeight > this.height) {
      this.height = this.minHeight
      this.top = this.bottom - this.minHeight
    }
    else if (this.gridster.$options().enableBoundaryControl) {
      this.top = Math.max(0, this.top)
      this.height = this.bottom - this.top
    }
    const marginTop = this.gridster.$options().pushItems ? this.margin : 0
    return this.gridster.pixelsToPositionY(this.top + marginTop, Math.floor)
  }

  private handleNorth = (e: MouseEvent): void => {
    const newPosition = this.getNewNorthPosition(e)
    const $item = this.gridsterItem.$item.value
    if ($item.y !== newPosition) {
      this.makeItemBackup()
      $item.rows += $item.y - newPosition
      $item.y = newPosition
      if (!this.check(this.pushResize.fromSouth)) {
        return
      }
    }
    this.setItemTop(this.top)
    this.setItemHeight(this.height)
  }

  private getNewWestPosition = (e: MouseEvent): number => {
    const $options = this.gridster.$options()
    const clientX = $options.dirType === DirTypes.RTL ? this.originalClientX + (this.originalClientX - e.clientX) : e.clientX
    this.left = clientX + this.offsetLeft - this.diffLeft

    this.width = this.right - this.left
    if (this.minWidth > this.width) {
      this.width = this.minWidth
      this.left = this.right - this.minWidth
    }
    else if ($options.enableBoundaryControl) {
      this.left = Math.max(0, this.left)
      this.width = this.right - this.left
    }
    const marginLeft = $options.pushItems ? this.margin : 0
    return this.gridster.pixelsToPositionX(this.left + marginLeft, Math.floor)
  }

  private handleWest = (e: MouseEvent): void => {
    const newPosition = this.getNewWestPosition(e)
    const $item = this.gridsterItem.$item.value
    if ($item.x !== newPosition) {
      this.makeItemBackup()
      $item.cols += $item.x - newPosition
      $item.x = newPosition
      if (!this.check(this.pushResize.fromEast)) {
        return
      }
    }
    this.setItemLeft(this.left)
    this.setItemWidth(this.width)
  }

  private getNewSouthPosition = (e: MouseEvent): number => {
    this.height = e.clientY + this.offsetTop - this.diffBottom - this.top
    if (this.minHeight > this.height) {
      this.height = this.minHeight
    }
    this.bottom = this.top + this.height
    const $options = this.gridster.$options()
    if ($options.enableBoundaryControl) {
      const margin = this.outerMarginBottom ?? this.margin
      const box = this.gridster.el.getBoundingClientRect()
      this.bottom = Math.min(this.bottom, box.bottom - box.top - 2 * margin)
      this.height = this.bottom - this.top
    }
    const marginBottom = $options.pushItems ? 0 : this.margin
    return this.gridster.pixelsToPositionY(this.bottom + marginBottom, Math.ceil)
  }

  private handleSouth = (e: MouseEvent): void => {
    const newPosition = this.getNewSouthPosition(e)
    const $item = this.gridsterItem.$item.value
    if ($item.y + $item.rows !== newPosition) {
      this.makeItemBackup()
      $item.rows = newPosition - $item.y
      if (!this.check(this.pushResize.fromNorth)) {
        return
      }
    }
    this.setItemHeight(this.height)
  }

  private getNewEastPosition = (e: MouseEvent): number => {
    const $options = this.gridster.$options()
    const clientX = $options.dirType === DirTypes.RTL ? this.originalClientX + (this.originalClientX - e.clientX) : e.clientX
    this.width = clientX + this.offsetLeft - this.diffRight - this.left

    if (this.minWidth > this.width) {
      this.width = this.minWidth
    }
    this.right = this.left + this.width
    if ($options.enableBoundaryControl) {
      const margin = this.outerMarginRight ?? this.margin
      const box = this.gridster.el.getBoundingClientRect()
      this.right = Math.min(this.right, box.right - box.left - 2 * margin)
      this.width = this.right - this.left
    }
    const marginRight = $options.pushItems ? 0 : this.margin
    return this.gridster.pixelsToPositionX(this.right + marginRight, Math.ceil)
  }

  private handleEast = (e: MouseEvent): void => {
    const newPosition = this.getNewEastPosition(e)
    const $item = this.gridsterItem.$item.value
    if ($item.x + $item.cols !== newPosition) {
      this.makeItemBackup()
      $item.cols = newPosition - $item.x
      if (!this.check(this.pushResize.fromWest)) {
        return
      }
    }
    this.setItemWidth(this.width)
  }

  private handleNorthWest = (e: MouseEvent): void => {
    const newNorth = this.getNewNorthPosition(e)
    const newWest = this.getNewWestPosition(e)
    const $item = this.gridsterItem.$item.value
    if ($item.y !== newNorth || $item.x !== newWest) {
      this.makeItemBackup()
      $item.rows += $item.y - newNorth
      $item.y = newNorth
      $item.cols += $item.x - newWest
      $item.x = newWest
      if (!this.check(this.pushResize.fromSouth)) {
        return
      }
    }
    this.setItemTop(this.top)
    this.setItemHeight(this.height)
    this.setItemLeft(this.left)
    this.setItemWidth(this.width)
  }

  private handleNorthEast = (e: MouseEvent): void => {
    const newNorth = this.getNewNorthPosition(e)
    const newEast = this.getNewEastPosition(e)
    const $item = this.gridsterItem.$item.value
    if ($item.y !== newNorth || $item.x + $item.cols !== newEast) {
      this.makeItemBackup()
      $item.rows += $item.y - newNorth
      $item.y = newNorth
      $item.cols = newEast - $item.x
      if (!this.check(this.pushResize.fromSouth)) {
        return
      }
    }
    this.setItemTop(this.top)
    this.setItemHeight(this.height)
    this.setItemWidth(this.width)
  }

  private handleSouthWest = (e: MouseEvent): void => {
    const newSouth = this.getNewSouthPosition(e)
    const newWest = this.getNewWestPosition(e)
    const $item = this.gridsterItem.$item.value
    if ($item.y + $item.rows !== newSouth || $item.x !== newWest) {
      this.makeItemBackup()
      $item.rows = newSouth - $item.y
      $item.cols += $item.x - newWest
      $item.x = newWest
      if (!this.check(this.pushResize.fromNorth)) {
        return
      }
    }
    this.setItemLeft(this.left)
    this.setItemHeight(this.height)
    this.setItemWidth(this.width)
  }

  private handleSouthEast = (e: MouseEvent): void => {
    const newSouth = this.getNewSouthPosition(e)
    const newEast = this.getNewEastPosition(e)
    const $item = this.gridsterItem.$item.value
    if ($item.y + $item.rows !== newSouth || $item.x + $item.cols !== newEast) {
      this.makeItemBackup()
      $item.rows = newSouth - $item.y
      $item.cols = newEast - $item.x
      if (!this.check(this.pushResize.fromNorth)) {
        return
      }
    }
    this.setItemHeight(this.height)
    this.setItemWidth(this.width)
  }

  private makeItemBackup(): void {
    const $item = this.gridsterItem.$item.value
    this.itemBackup.x = $item.x
    this.itemBackup.y = $item.y
    this.itemBackup.cols = $item.cols
    this.itemBackup.rows = $item.rows
  }

  private resetItem(soft = false): void {
    const $item = this.gridsterItem.$item.value
    if ($item.x !== this.itemBackup.x) {
      $item.x = this.itemBackup.x
      if (!soft) {
        this.left = this.gridster.positionXToPixels($item.x)
        this.setItemLeft(this.left)
      }
    }
    if ($item.y !== this.itemBackup.y) {
      $item.y = this.itemBackup.y
      if (!soft) {
        this.top = this.gridster.positionYToPixels($item.y)
        this.setItemTop(this.top)
      }
    }
    if ($item.cols !== this.itemBackup.cols) {
      $item.cols = this.itemBackup.cols
      if (!soft) {
        this.setItemWidth(this.gridster.positionXToPixels($item.cols) - this.margin)
      }
    }
    if ($item.rows !== this.itemBackup.rows) {
      $item.rows = this.itemBackup.rows
      if (!soft) {
        this.setItemHeight(this.gridster.positionYToPixels($item.rows) - this.margin)
      }
    }
  }

  toggle(): void {
    this.resizeEnabled.value = this.gridsterItem.canBeResized()
    this.resizableHandles.value = this.gridsterItem.getResizableHandles()
  }

  dragStartDelay(e: MouseEvent | TouchEvent): void {
    GridsterUtils.checkTouchEvent(e)

    if (!this.gridster.$options().resizable.delayStart) {
      this.dragStart(e as MouseEvent)
      return
    }

    const timeout = setTimeout(() => {
      this.dragStart(e as MouseEvent)
      cancelDrag()
    }, this.gridster.$options().resizable.delayStart)
    this.pendingTimers.push(timeout)

    // Outside-Angular equivalent: bind DOM listeners directly. Vue does not need
    // a zone runOutsideAngular wrapper — listeners below touch DOM only and do
    // not mutate Vue reactive state outside of the controller class itself.
    const cancelMouse = this.gridsterItem.renderer.listen('document', 'mouseup', cancelDrag)
    const cancelMouseLeave = this.gridsterItem.renderer.listen('document', 'mouseleave', cancelDrag)
    const cancelOnBlur = this.gridsterItem.renderer.listen('window', 'blur', cancelDrag)
    const cancelTouchMove = this.gridsterItem.renderer.listen('document', 'touchmove', cancelMove)
    const cancelTouchEnd = this.gridsterItem.renderer.listen('document', 'touchend', cancelDrag)
    const cancelTouchCancel = this.gridsterItem.renderer.listen('document', 'touchcancel', cancelDrag)

    function cancelMove(eventMove: MouseEvent): void {
      GridsterUtils.checkTouchEvent(eventMove)
      if (Math.abs(eventMove.clientX - (e as MouseEvent).clientX) > 9 || Math.abs(eventMove.clientY - (e as MouseEvent).clientY) > 9) {
        cancelDrag()
      }
    }

    function cancelDrag(): void {
      clearTimeout(timeout)
      cancelOnBlur()
      cancelMouse()
      cancelMouseLeave()
      cancelTouchMove()
      cancelTouchEnd()
      cancelTouchCancel()
    }
  }

  setItemTop(top: number): void {
    this.gridster.gridRenderer.setCellPosition(this.gridsterItem.renderer, this.gridsterItem.el, this.left, top)
  }

  setItemLeft(left: number): void {
    this.gridster.gridRenderer.setCellPosition(this.gridsterItem.renderer, this.gridsterItem.el, left, this.top)
  }

  setItemHeight(height: number): void {
    this.gridsterItem.renderer.setStyle(this.gridsterItem.el, 'height', `${height}px`)
  }

  setItemWidth(width: number): void {
    this.gridsterItem.renderer.setStyle(this.gridsterItem.el, 'width', `${width}px`)
  }

  /**
   * Enforces the aspect ratio by recalculating grid positions based on current pixel dimensions
   */
  private enforceAspectRatio(): void {
    const $options = this.gridster.$options()
    const $item = this.gridsterItem.$item.value
    const aspectRatio = $item.itemAspectRatio || $options.itemAspectRatio
    if (!aspectRatio) {
      return
    }

    // Calculate target ratio considering column/row dimensions
    const targetRatio = aspectRatio * (this.gridster.curColWidth / this.gridster.curRowHeight)

    // Get min/max dimensions
    const minCols = $item.minItemCols || $options.minItemCols
    const minRows = $item.minItemRows || $options.minItemRows
    const minWidth = this.gridster.positionXToPixels(minCols) - this.margin
    const minHeight = this.gridster.positionYToPixels(minRows) - this.margin

    const maxCols = $item.maxItemCols || $options.maxItemCols || 0
    const maxRows = $item.maxItemRows || $options.maxItemRows || 0
    const maxWidth = maxCols ? this.gridster.positionXToPixels(maxCols) - this.margin : Number.MAX_VALUE
    const maxHeight = maxRows ? this.gridster.positionYToPixels(maxRows) - this.margin : Number.MAX_VALUE

    let newWidth = this.width
    let newHeight = this.height

    // For north/south resize, prioritize height and calculate width
    if (this.resizeEventScrollType.north || this.resizeEventScrollType.south) {
      newWidth = this.height * targetRatio

      // Check width constraints
      if (newWidth < minWidth) {
        newWidth = minWidth
        newHeight = minWidth / targetRatio
      }
      else if (newWidth > maxWidth) {
        newWidth = maxWidth
        newHeight = maxWidth / targetRatio
      }
    }
    // For east/west resize, prioritize width and calculate height
    else if (this.resizeEventScrollType.east || this.resizeEventScrollType.west) {
      newHeight = this.width / targetRatio

      // Check height constraints
      if (newHeight < minHeight) {
        newHeight = minHeight
        newWidth = minHeight * targetRatio
      }
      else if (newHeight > maxHeight) {
        newHeight = maxHeight
        newWidth = maxHeight * targetRatio
      }
    }

    // Ensure we don't exceed grid boundaries
    if ($options.enableBoundaryControl) {
      const box = this.gridster.el.getBoundingClientRect()
      const margin = Math.max(
        this.outerMarginTop || this.margin,
        this.outerMarginRight || this.margin,
        this.outerMarginBottom || this.margin,
        this.outerMarginLeft || this.margin,
      )

      const maxRight = box.width - 2 * margin
      const maxBottom = box.height - 2 * margin

      if (this.resizeEventScrollType.west) {
        if (this.right - newWidth < 0) {
          newWidth = this.right
          newHeight = newWidth / targetRatio
        }
      }
      else if (this.resizeEventScrollType.east) {
        if (this.left + newWidth > maxRight) {
          newWidth = maxRight - this.left
          newHeight = newWidth / targetRatio
        }
      }

      if (this.resizeEventScrollType.north) {
        if (this.bottom - newHeight < 0) {
          newHeight = this.bottom
          newWidth = newHeight * targetRatio
        }
      }
      else if (this.resizeEventScrollType.south) {
        if (this.top + newHeight > maxBottom) {
          newHeight = maxBottom - this.top
          newWidth = newHeight * targetRatio
        }
      }
    }

    // Update dimensions and positions
    this.width = newWidth
    this.height = newHeight

    if (this.resizeEventScrollType.west) {
      this.left = this.right - this.width
    }
    if (this.resizeEventScrollType.north) {
      this.top = this.bottom - this.height
    }

    // Update grid positions
    const marginLeft = $options.pushItems ? 0 : this.margin
    const marginTop = $options.pushItems ? 0 : this.margin
    const marginRight = $options.pushItems ? this.margin : 0
    const marginBottom = $options.pushItems ? this.margin : 0

    $item.x = this.gridster.pixelsToPositionX(this.left + marginLeft, Math.floor)
    $item.y = this.gridster.pixelsToPositionY(this.top + marginTop, Math.floor)
    $item.cols = this.gridster.pixelsToPositionX(this.width + marginRight, Math.ceil)
    $item.rows = this.gridster.pixelsToPositionY(this.height + marginBottom, Math.ceil)

    // Update visual dimensions
    this.setItemTop(this.top)
    this.setItemLeft(this.left)
    this.setItemWidth(this.width)
    this.setItemHeight(this.height)
  }
}

/**
 * Tiny helper the SFC can use to expose reactive accessors that match the
 * angular `signal()` API surface, so the template can keep using
 * `resize.resizeEnabled()` / `resize.resizableHandles()` calls.
 */
export function useResizableRefs(r: GridsterResizable): {
  resizeEnabled: ComputedRef<boolean>
  resizableHandles: ComputedRef<ResizableHandles>
} {
  // The class holds `shallowRef` instances (not plain values) so the SFC's
  // `watchEffect` can subscribe to changes triggered by `toggle()` at
  // `calculateLayout` time. These computed refs unwrap the inner value so
  // the SFC can keep its simple `.value` access pattern.
  const enabled = computed<boolean>(() => r.resizeEnabled.value)
  const handles = computed<ResizableHandles>(() => r.resizableHandles.value)
  return { resizeEnabled: enabled, resizableHandles: handles }
}

// keep Ref referenced for callers that re-export this module
type _RefKeep = Ref<unknown>
