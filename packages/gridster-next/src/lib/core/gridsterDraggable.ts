import type { Gridster } from './gridster'
import type { GridsterItem } from './gridsterItem'
import { DirTypes } from './gridsterConfig'
import { GridsterPush } from './gridsterPush'
import { cancelScroll, scroll } from './gridsterScroll'
import { GridsterSwap } from './gridsterSwap'
import { GridsterUtils } from './gridsterUtils'

const GRIDSTER_ITEM_RESIZABLE_HANDLER_CLASS = 'gridster-item-resizable-handler'

enum Direction {
  UP = 'UP',
  DOWN = 'DOWN',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
}

export class GridsterDraggable {
  lastMouse = {
    clientX: 0,
    clientY: 0,
  }

  offsetLeft = 0
  offsetTop = 0
  margin = 0
  outerMarginTop: number | null = null
  outerMarginRight: number | null = null
  outerMarginBottom: number | null = null
  outerMarginLeft: number | null = null
  diffTop = 0
  diffLeft = 0
  originalClientX = 0
  originalClientY = 0
  top = 0
  left = 0
  height = 0
  width = 0
  positionX = 0
  positionY = 0
  positionXBackup = 0
  positionYBackup = 0
  enabled = false
  mousemove: (() => void) | null = null
  mouseup: (() => void) | null = null
  mouseleave: (() => void) | null = null
  contextmenu: (() => void) | null = null
  cancelOnBlur: (() => void) | null = null
  touchmove: (() => void) | null = null
  touchend: (() => void) | null = null
  touchcancel: (() => void) | null = null
  mousedown: (() => void) | null = null
  touchstart: (() => void) | null = null
  push!: GridsterPush
  swap!: GridsterSwap
  path: { x: number, y: number }[] = []
  collision: GridsterItem | boolean = false

  private pendingTimers: Array<ReturnType<typeof setTimeout>> = []

  constructor(private gridsterItem: GridsterItem) {}

  get gridster(): Gridster {
    return this.gridsterItem.gridster
  }

  destroy(): void {
    if (this.gridster) {
      this.gridster.previewStyle(true)
    }
    for (const timer of this.pendingTimers) {
      clearTimeout(timer)
    }
    this.pendingTimers = []
    if (this.mousedown) {
      this.mousedown()
      this.touchstart?.()
      this.mousedown = null
      this.touchstart = null
    }
    this.cleanupActiveListeners()
    if (this.gridsterItem?.isMoving) {
      this.gridsterItem.renderer.removeClass(this.gridsterItem.el, 'gridster-item-moving')
      this.gridsterItem.isMoving = false
      this.gridsterItem.onStateChange?.()
    }
    if (this.gridster) {
      this.gridster.dragInProgress = false
      if (this.gridster.movingItem === this.gridsterItem?.$item()) {
        this.gridster.movingItem = null
      }
    }
    this.gridsterItem = null!
    this.collision = null!
  }

  dragStart(e: MouseEvent): void {
    if ((e.which && e.which !== 1) || this.gridster.dragInProgress) {
      return
    }

    const options = this.gridster.options()
    const $options = this.gridster.$options()
    if (options.draggable && options.draggable.start) {
      options.draggable.start(this.gridsterItem.item(), this.gridsterItem, e)
    }

    e.stopPropagation()
    e.preventDefault()

    this.mousemove = this.gridsterItem.renderer.listen('document', 'mousemove', this.dragMove)
    this.touchmove = this.gridster.renderer.listen(this.gridster.el, 'touchmove', this.dragMove)
    this.mouseup = this.gridsterItem.renderer.listen('document', 'mouseup', this.dragStop)
    this.mouseleave = this.gridsterItem.renderer.listen('document', 'mouseleave', this.dragStop)
    this.contextmenu = this.gridsterItem.renderer.listen('document', 'contextmenu', this.dragStopOnContextMenu)
    this.cancelOnBlur = this.gridsterItem.renderer.listen('window', 'blur', this.dragStop)
    this.touchend = this.gridsterItem.renderer.listen('document', 'touchend', this.dragStop)
    this.touchcancel = this.gridsterItem.renderer.listen('document', 'touchcancel', this.dragStop)
    this.gridsterItem.renderer.addClass(this.gridsterItem.el, 'gridster-item-moving')
    this.gridsterItem.isMoving = true
    this.gridsterItem.onStateChange?.()
    this.margin = $options.margin
    this.outerMarginTop = $options.outerMarginTop
    this.outerMarginRight = $options.outerMarginRight
    this.outerMarginBottom = $options.outerMarginBottom
    this.outerMarginLeft = $options.outerMarginLeft
    this.offsetLeft = this.gridster.el.scrollLeft - this.gridster.el.offsetLeft
    this.offsetTop = this.gridster.el.scrollTop - this.gridster.el.offsetTop
    this.left = this.gridsterItem.left - this.margin
    this.top = this.gridsterItem.top - this.margin
    this.originalClientX = e.clientX
    this.originalClientY = e.clientY
    this.width = this.gridsterItem.width
    this.height = this.gridsterItem.height
    if ($options.dirType === DirTypes.RTL) {
      this.diffLeft = e.clientX - this.gridster.el.scrollWidth + this.gridsterItem.left
    }
    else {
      this.diffLeft = e.clientX + this.offsetLeft - this.margin - this.left
    }
    this.diffTop = e.clientY + this.offsetTop - this.margin - this.top
    this.gridster.movingItem = this.gridsterItem.$item()
    this.gridster.previewStyle(true)
    this.push = new GridsterPush(this.gridsterItem)
    this.swap = new GridsterSwap(this.gridsterItem)
    this.gridster.dragInProgress = true
    this.gridster.updateGrid()
    this.path.push({
      x: this.gridsterItem.item().x || 0,
      y: this.gridsterItem.item().y || 0,
    })
  }

  dragMove = (e: MouseEvent): void => {
    e.stopPropagation()
    e.preventDefault()
    GridsterUtils.checkTouchEvent(e)

    let directions = this.getDirections(e)

    const $options = this.gridster.$options()
    if ($options.enableBoundaryControl) {
      if (
        directions.includes(Direction.UP)
        && this.gridsterItem.el.getBoundingClientRect().top < this.gridster.el.getBoundingClientRect().top + (this.outerMarginTop ?? this.margin)
      ) {
        directions = directions.filter(direction => direction !== Direction.UP)
        e = new MouseEvent(e.type, {
          clientX: e.clientX,
          clientY: this.lastMouse.clientY,
        })
      }
      if (
        directions.includes(Direction.LEFT)
        && this.gridsterItem.el.getBoundingClientRect().left < this.gridster.el.getBoundingClientRect().left + (this.outerMarginLeft ?? this.margin)
      ) {
        directions = directions.filter(direction => direction !== Direction.LEFT)
        e = new MouseEvent(e.type, {
          clientX: this.lastMouse.clientX,
          clientY: e.clientY,
        })
      }
      if (
        directions.includes(Direction.RIGHT)
        && this.gridsterItem.el.getBoundingClientRect().right > this.gridster.el.getBoundingClientRect().right - (this.outerMarginRight ?? this.margin)
      ) {
        directions = directions.filter(direction => direction !== Direction.RIGHT)
        e = new MouseEvent(e.type, {
          clientX: this.lastMouse.clientX,
          clientY: e.clientY,
        })
      }
      if (
        directions.includes(Direction.DOWN)
        && this.gridsterItem.el.getBoundingClientRect().bottom
        > this.gridster.el.getBoundingClientRect().bottom - (this.outerMarginBottom ?? this.margin)
      ) {
        directions = directions.filter(direction => direction !== Direction.DOWN)
        e = new MouseEvent(e.type, {
          clientX: e.clientX,
          clientY: this.lastMouse.clientY,
        })
      }
    }

    if (directions.length) {
      this.offsetLeft = this.gridster.el.scrollLeft - this.gridster.el.offsetLeft
      this.offsetTop = this.gridster.el.scrollTop - this.gridster.el.offsetTop
      scroll(this.gridster, this.left, this.top, this.width, this.height, e, this.lastMouse, this.calculateItemPositionFromMousePosition)

      this.calculateItemPositionFromMousePosition(e)
    }
  }

  calculateItemPositionFromMousePosition = (e: MouseEvent): void => {
    const options = this.gridster.options()
    if (options.scale) {
      this.calculateItemPositionWithScale(e, options.scale)
    }
    else {
      this.calculateItemPositionWithoutScale(e)
    }
    this.calculateItemPosition()
    this.lastMouse.clientX = e.clientX
    this.lastMouse.clientY = e.clientY
    this.gridster.updateGrid()
  }

  calculateItemPositionWithScale(e: MouseEvent, scale: number): void {
    if (this.gridster.$options().dirType === DirTypes.RTL) {
      this.left = this.gridster.el.scrollWidth - this.originalClientX + (e.clientX - this.originalClientX) / scale + this.diffLeft
    }
    else {
      this.left = this.originalClientX + (e.clientX - this.originalClientX) / scale + this.offsetLeft - this.diffLeft
    }
    this.top = this.originalClientY + (e.clientY - this.originalClientY) / scale + this.offsetTop - this.diffTop
  }

  calculateItemPositionWithoutScale(e: MouseEvent): void {
    const isRTL = this.gridster.$options().dirType === DirTypes.RTL
    if (isRTL) {
      this.left = this.gridster.el.offsetWidth - (e.clientX + this.offsetLeft - this.diffLeft)
    }
    else {
      this.left = e.clientX + this.offsetLeft - this.diffLeft
    }

    this.top = e.clientY + this.offsetTop - this.diffTop
  }

  dragStop = (e: MouseEvent, preventEvent = true): void => {
    if (preventEvent) {
      e.stopPropagation()
      e.preventDefault()
    }

    cancelScroll()
    this.cleanupActiveListeners()
    this.gridsterItem.renderer.removeClass(this.gridsterItem.el, 'gridster-item-moving')
    this.gridsterItem.isMoving = false
    this.gridsterItem.onStateChange?.()
    this.gridster.dragInProgress = false
    this.gridster.updateGrid()
    this.path = []
    const options = this.gridster.options()
    if (options.draggable && options.draggable.stop) {
      Promise.resolve(options.draggable.stop(this.gridsterItem.item(), this.gridsterItem, e)).then(this.makeDrag, this.cancelDrag)
    }
    else {
      this.makeDrag()
    }
    this.pendingTimers.push(setTimeout(() => {
      if (!this.gridsterItem) {
        return
      }
      if (this.gridster) {
        this.gridster.movingItem = null
        this.gridster.previewStyle(true)
        this.gridster.onGridChange?.()
      }
    }))
  }

  dragStopOnContextMenu = (e: MouseEvent): void => {
    this.dragStop(e, false)
  }

  cancelDrag = (): void => {
    this.gridsterItem.$item().x = this.gridsterItem.item().x || 0
    this.gridsterItem.$item().y = this.gridsterItem.item().y || 0
    this.gridsterItem.setSize()
    if (this.push) {
      this.push.restoreItems()
    }
    if (this.swap) {
      this.swap.restoreSwapItem()
    }
    if (this.push) {
      this.push.destroy()
      this.push = null!
    }
    if (this.swap) {
      this.swap.destroy()
      this.swap = null!
    }
  }

  makeDrag = (): void => {
    const options = this.gridster.options()
    if (
      this.gridster.$options().draggable.dropOverItems
      && options.draggable
      && options.draggable.dropOverItemsCallback
      && this.collision
      && this.collision !== true
      && this.collision.$item()
    ) {
      options.draggable.dropOverItemsCallback(this.gridsterItem.item(), this.collision.item(), this.gridster)
    }
    this.collision = false
    this.gridsterItem.setSize()
    this.gridsterItem.checkItemChanges(this.gridsterItem.$item(), this.gridsterItem.item())
    if (this.push) {
      this.push.setPushedItems()
    }
    if (this.swap) {
      this.swap.setSwapItem()
    }
    if (this.push) {
      this.push.destroy()
      this.push = null!
    }
    if (this.swap) {
      this.swap.destroy()
      this.swap = null!
    }
  }

  calculateItemPosition(): void {
    const $item = (this.gridster.movingItem = this.gridsterItem.$item())
    this.positionX = this.gridster.pixelsToPositionX(this.left, Math.round)
    this.positionY = this.gridster.pixelsToPositionY(this.top, Math.round)
    this.positionXBackup = $item.x
    this.positionYBackup = $item.y
    $item.x = this.positionX
    if (this.gridster.checkGridCollision($item)) {
      $item.x = this.positionXBackup
    }
    $item.y = this.positionY
    if (this.gridster.checkGridCollision($item)) {
      $item.y = this.positionYBackup
    }
    this.gridster.gridRenderer.setCellPosition(this.gridsterItem.renderer, this.gridsterItem.el, this.left, this.top)

    if (this.positionXBackup !== $item.x || this.positionYBackup !== $item.y) {
      const lastPosition = this.path[this.path.length - 1]
      let direction = ''
      if (lastPosition.x < $item.x) {
        direction = this.push.fromWest
      }
      else if (lastPosition.x > $item.x) {
        direction = this.push.fromEast
      }
      else if (lastPosition.y < $item.y) {
        direction = this.push.fromNorth
      }
      else if (lastPosition.y > $item.y) {
        direction = this.push.fromSouth
      }
      const $options = this.gridster.$options()
      this.push.pushItems(direction, $options.disablePushOnDrag)
      this.swap.swapItems()
      this.collision = this.gridster.checkCollision($item)
      if (this.collision) {
        $item.x = this.positionXBackup
        $item.y = this.positionYBackup
        if ($options.draggable.dropOverItems && this.collision !== true && this.collision.$item()) {
          this.gridster.movingItem = null
        }
      }
      else {
        this.path.push({
          x: $item.x,
          y: $item.y,
        })
      }
      this.push.checkPushBack()
    }
    else {
      this.collision = false
    }
    this.gridster.previewStyle(true)
  }

  toggle(): void {
    const enableDrag = this.gridsterItem.canBeDragged()
    if (!this.enabled && enableDrag) {
      this.enabled = !this.enabled
      this.mousedown = this.gridsterItem.renderer.listen(this.gridsterItem.el, 'mousedown', this.dragStartDelay)
      this.touchstart = this.gridsterItem.renderer.listen(this.gridsterItem.el, 'touchstart', this.dragStartDelay)
    }
    else if (this.enabled && !enableDrag) {
      this.enabled = !this.enabled
      this.mousedown?.()
      this.touchstart?.()
      this.mousedown = null
      this.touchstart = null
    }
  }

  dragStartDelay = (e: MouseEvent): void => {
    const target = e.target as HTMLElement
    if (target.classList.contains(GRIDSTER_ITEM_RESIZABLE_HANDLER_CLASS)) {
      return
    }
    if (GridsterUtils.checkContentClassForEvent(this.gridster, e)) {
      return
    }
    GridsterUtils.checkTouchEvent(e)
    const $options = this.gridster.$options()
    if (!$options.draggable.delayStart) {
      this.dragStart(e)
      return
    }
    const timeout = setTimeout(() => {
      this.dragStart(e)
      cancelDrag()
      this.gridster.onGridChange?.()
    }, $options.draggable.delayStart)
    this.pendingTimers.push(timeout)
    const cancelMouse = this.gridsterItem.renderer.listen('document', 'mouseup', cancelDrag)
    const cancelMouseLeave = this.gridsterItem.renderer.listen('document', 'mouseleave', cancelDrag)
    const cancelOnBlur = this.gridsterItem.renderer.listen('window', 'blur', cancelDrag)
    const cancelTouchMove = this.gridsterItem.renderer.listen('document', 'touchmove', cancelMove)
    const cancelTouchEnd = this.gridsterItem.renderer.listen('document', 'touchend', cancelDrag)
    const cancelTouchCancel = this.gridsterItem.renderer.listen('document', 'touchcancel', cancelDrag)

    function cancelMove(eventMove: MouseEvent): void {
      GridsterUtils.checkTouchEvent(eventMove)
      if (Math.abs(eventMove.clientX - e.clientX) > 9 || Math.abs(eventMove.clientY - e.clientY) > 9) {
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

  private getDirections(e: MouseEvent): string[] {
    const directions: string[] = []
    if (this.lastMouse.clientX === 0 && this.lastMouse.clientY === 0) {
      this.lastMouse.clientY = e.clientY
      this.lastMouse.clientX = e.clientX
    }
    if (this.lastMouse.clientY > e.clientY) {
      directions.push(Direction.UP)
    }
    if (this.lastMouse.clientY < e.clientY) {
      directions.push(Direction.DOWN)
    }
    if (this.lastMouse.clientX < e.clientX) {
      directions.push(Direction.RIGHT)
    }
    if (this.lastMouse.clientX > e.clientX) {
      directions.push(Direction.LEFT)
    }
    return directions
  }

  private cleanupActiveListeners(): void {
    this.cancelOnBlur?.()
    this.mousemove?.()
    this.mouseup?.()
    this.mouseleave?.()
    this.contextmenu?.()
    this.touchmove?.()
    this.touchend?.()
    this.touchcancel?.()
    this.cancelOnBlur = null
    this.mousemove = null
    this.mouseup = null
    this.mouseleave = null
    this.contextmenu = null
    this.touchmove = null
    this.touchend = null
    this.touchcancel = null
  }
}
