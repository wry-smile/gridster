import type { GridsterItem } from '../items/createGridsterItem'
import type { Gridster } from '../store/createGridsterStore'
import type { GridsterPush } from './createGridsterPush'
import type { GridsterSwap } from './createGridsterSwap'
import { DirTypes } from '../../config/gridsterConfig'
import { addEventListener } from '../../utils/eventListener'
import { checkContentClassForEvent, checkTouchEvent } from '../../utils/gridsterUtils'
import { cancelScroll, scroll } from '../layout/useGridsterScroll'
import { createGridsterPush } from './createGridsterPush'
import { createGridsterSwap } from './createGridsterSwap'

const GRIDSTER_ITEM_RESIZABLE_HANDLER_CLASS = 'gridster-item-resizable-handler'

enum Direction {
  UP = 'UP',
  DOWN = 'DOWN',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
}

export function useGridsterDraggable(gridsterItem: GridsterItem) {
  const pendingTimers: Array<ReturnType<typeof setTimeout>> = []
  const state = {
    lastMouse: {
      clientX: 0,
      clientY: 0,
    },
    offsetLeft: 0,
    offsetTop: 0,
    margin: 0,
    outerMarginTop: null as number | null,
    outerMarginRight: null as number | null,
    outerMarginBottom: null as number | null,
    outerMarginLeft: null as number | null,
    diffTop: 0,
    diffLeft: 0,
    originalClientX: 0,
    originalClientY: 0,
    top: 0,
    left: 0,
    height: 0,
    width: 0,
    positionX: 0,
    positionY: 0,
    positionXBackup: 0,
    positionYBackup: 0,
    enabled: false,
    mousemove: null as (() => void) | null,
    mouseup: null as (() => void) | null,
    mouseleave: null as (() => void) | null,
    contextmenu: null as (() => void) | null,
    cancelOnBlur: null as (() => void) | null,
    touchmove: null as (() => void) | null,
    touchend: null as (() => void) | null,
    touchcancel: null as (() => void) | null,
    mousedown: null as (() => void) | null,
    touchstart: null as (() => void) | null,
    push: null as GridsterPush | null,
    swap: null as GridsterSwap | null,
    path: [] as { x: number, y: number }[],
    collision: false as GridsterItem | boolean | null,

    get gridster(): Gridster {
      return gridster()
    },
  }
  let controller: { dragStart: typeof dragStart }

  function gridster(): Gridster {
    return gridsterItem.gridster
  }

  function config() {
    return gridster().config
  }

  function destroy(): void {
    gridster().previewStyle(true)
    for (const timer of pendingTimers) {
      clearTimeout(timer)
    }
    pendingTimers.length = 0
    if (state.mousedown) {
      state.mousedown()
      state.touchstart?.()
      state.mousedown = null
      state.touchstart = null
    }
    cleanupActiveListeners()
    if (gridsterItem.isMoving) {
      gridsterItem.setMoving(false)
    }
    gridster().dragInProgress = false
    if (gridster().movingItem === gridsterItem.$item()) {
      gridster().movingItem = null
    }
    state.collision = null
  }

  function dragStart(e: MouseEvent): void {
    if ((e.which && e.which !== 1) || gridster().dragInProgress) {
      return
    }

    const options = config().options()
    const $options = config().$options()
    if (options.draggable && options.draggable.start) {
      options.draggable.start(gridsterItem.item(), gridsterItem, e)
    }
    gridster().events.hooks.dragStart.trigger({ item: gridsterItem.item(), itemComponent: gridsterItem, event: e })

    e.stopPropagation()
    e.preventDefault()

    state.mousemove = addEventListener(document, 'mousemove', dragMove)
    state.touchmove = addEventListener(gridster().el, 'touchmove', dragMove)
    state.mouseup = addEventListener(document, 'mouseup', dragStop)
    state.mouseleave = addEventListener(document, 'mouseleave', dragStop)
    state.contextmenu = addEventListener(document, 'contextmenu', dragStopOnContextMenu)
    state.cancelOnBlur = addEventListener(window, 'blur', dragStop)
    state.touchend = addEventListener(document, 'touchend', dragStop)
    state.touchcancel = addEventListener(document, 'touchcancel', dragStop)
    gridsterItem.setMoving(true)
    state.margin = $options.margin
    state.outerMarginTop = $options.outerMarginTop
    state.outerMarginRight = $options.outerMarginRight
    state.outerMarginBottom = $options.outerMarginBottom
    state.outerMarginLeft = $options.outerMarginLeft
    state.offsetLeft = gridster().el.scrollLeft - gridster().el.offsetLeft
    state.offsetTop = gridster().el.scrollTop - gridster().el.offsetTop
    state.left = gridsterItem.left - state.margin
    state.top = gridsterItem.top - state.margin
    state.originalClientX = e.clientX
    state.originalClientY = e.clientY
    state.width = gridsterItem.width
    state.height = gridsterItem.height
    if ($options.dirType === DirTypes.RTL) {
      state.diffLeft = e.clientX - gridster().el.scrollWidth + gridsterItem.left
    }
    else {
      state.diffLeft = e.clientX + state.offsetLeft - state.margin - state.left
    }
    state.diffTop = e.clientY + state.offsetTop - state.margin - state.top
    gridster().movingItem = gridsterItem.$item()
    gridster().previewStyle(true)
    state.push = createGridsterPush(gridsterItem)
    state.swap = createGridsterSwap(gridsterItem)
    gridster().dragInProgress = true
    gridster().updateGrid()
    state.path.push({
      x: gridsterItem.item().x || 0,
      y: gridsterItem.item().y || 0,
    })
  }

  function dragMove(e: MouseEvent): void {
    e.stopPropagation()
    e.preventDefault()
    checkTouchEvent(e)

    let directions = getDirections(e)

    const $options = config().$options()
    if ($options.enableBoundaryControl) {
      if (
        directions.includes(Direction.UP)
        && gridsterItem.el.getBoundingClientRect().top < gridster().el.getBoundingClientRect().top + (state.outerMarginTop ?? state.margin)
      ) {
        directions = directions.filter(direction => direction !== Direction.UP)
        e = new MouseEvent(e.type, {
          clientX: e.clientX,
          clientY: state.lastMouse.clientY,
        })
      }
      if (
        directions.includes(Direction.LEFT)
        && gridsterItem.el.getBoundingClientRect().left < gridster().el.getBoundingClientRect().left + (state.outerMarginLeft ?? state.margin)
      ) {
        directions = directions.filter(direction => direction !== Direction.LEFT)
        e = new MouseEvent(e.type, {
          clientX: state.lastMouse.clientX,
          clientY: e.clientY,
        })
      }
      if (
        directions.includes(Direction.RIGHT)
        && gridsterItem.el.getBoundingClientRect().right > gridster().el.getBoundingClientRect().right - (state.outerMarginRight ?? state.margin)
      ) {
        directions = directions.filter(direction => direction !== Direction.RIGHT)
        e = new MouseEvent(e.type, {
          clientX: state.lastMouse.clientX,
          clientY: e.clientY,
        })
      }
      if (
        directions.includes(Direction.DOWN)
        && gridsterItem.el.getBoundingClientRect().bottom
        > gridster().el.getBoundingClientRect().bottom - (state.outerMarginBottom ?? state.margin)
      ) {
        directions = directions.filter(direction => direction !== Direction.DOWN)
        e = new MouseEvent(e.type, {
          clientX: e.clientX,
          clientY: state.lastMouse.clientY,
        })
      }
    }

    if (directions.length) {
      state.offsetLeft = gridster().el.scrollLeft - gridster().el.offsetLeft
      state.offsetTop = gridster().el.scrollTop - gridster().el.offsetTop
      scroll(gridster(), state.left, state.top, state.width, state.height, e, state.lastMouse, calculateItemPositionFromMousePosition)

      calculateItemPositionFromMousePosition(e)
    }
  }

  function calculateItemPositionFromMousePosition(e: MouseEvent): void {
    const options = config().options()
    if (options.scale) {
      calculateItemPositionWithScale(e, options.scale)
    }
    else {
      calculateItemPositionWithoutScale(e)
    }
    calculateItemPosition()
    state.lastMouse.clientX = e.clientX
    state.lastMouse.clientY = e.clientY
    gridster().updateGrid()
  }

  function calculateItemPositionWithScale(e: MouseEvent, scale: number): void {
    if (config().$options().dirType === DirTypes.RTL) {
      state.left = gridster().el.scrollWidth - state.originalClientX + (e.clientX - state.originalClientX) / scale + state.diffLeft
    }
    else {
      state.left = state.originalClientX + (e.clientX - state.originalClientX) / scale + state.offsetLeft - state.diffLeft
    }
    state.top = state.originalClientY + (e.clientY - state.originalClientY) / scale + state.offsetTop - state.diffTop
  }

  function calculateItemPositionWithoutScale(e: MouseEvent): void {
    const isRTL = config().$options().dirType === DirTypes.RTL
    if (isRTL) {
      state.left = gridster().el.offsetWidth - (e.clientX + state.offsetLeft - state.diffLeft)
    }
    else {
      state.left = e.clientX + state.offsetLeft - state.diffLeft
    }

    state.top = e.clientY + state.offsetTop - state.diffTop
  }

  function dragStop(e: MouseEvent, preventEvent = true): void {
    if (preventEvent) {
      e.stopPropagation()
      e.preventDefault()
    }

    cancelScroll()
    cleanupActiveListeners()
    gridsterItem.setMoving(false)
    gridster().dragInProgress = false
    gridster().updateGrid()
    state.path = []
    const options = config().options()
    gridster().events.hooks.dragStop.trigger({ item: gridsterItem.item(), itemComponent: gridsterItem, event: e })
    if (options.draggable && options.draggable.stop) {
      Promise.resolve(options.draggable.stop(gridsterItem.item(), gridsterItem, e)).then(makeDrag, cancelDrag)
    }
    else {
      makeDrag()
    }
    pendingTimers.push(setTimeout(() => {
      gridster().movingItem = null
      gridster().previewStyle(true)
      gridster().notifyGridChange()
    }))
  }

  function dragStopOnContextMenu(e: MouseEvent): void {
    dragStop(e, false)
  }

  function cancelDrag(): void {
    gridsterItem.$item().x = gridsterItem.item().x || 0
    gridsterItem.$item().y = gridsterItem.item().y || 0
    gridsterItem.setSize()
    if (state.push) {
      state.push.restoreItems()
    }
    if (state.swap) {
      state.swap.restoreSwapItem()
    }
    if (state.push) {
      state.push.destroy()
      state.push = null
    }
    if (state.swap) {
      state.swap.destroy()
      state.swap = null
    }
  }

  function makeDrag(): void {
    const options = config().options()
    if (
      config().$options().draggable.dropOverItems
      && options.draggable
      && state.collision
      && state.collision !== true
      && state.collision.$item()
    ) {
      const source = gridsterItem.item()
      const target = state.collision.item()
      options.draggable.dropOverItemsCallback?.(source, target, gridster())
      gridster().events.hooks.dropOverItems.trigger({ source, target, gridster: gridster() })
    }
    state.collision = false
    gridsterItem.setSize()
    gridsterItem.checkItemChanges(gridsterItem.$item(), gridsterItem.item())
    if (state.push) {
      state.push.setPushedItems()
    }
    if (state.swap) {
      state.swap.setSwapItem()
    }
    if (state.push) {
      state.push.destroy()
      state.push = null
    }
    if (state.swap) {
      state.swap.destroy()
      state.swap = null
    }
  }

  function calculateItemPosition(): void {
    const $item = (gridster().movingItem = gridsterItem.$item())
    state.positionX = gridster().pixelsToPositionX(state.left, Math.round)
    state.positionY = gridster().pixelsToPositionY(state.top, Math.round)
    state.positionXBackup = $item.x
    state.positionYBackup = $item.y
    $item.x = state.positionX
    if (gridster().checkGridCollision($item)) {
      $item.x = state.positionXBackup
    }
    $item.y = state.positionY
    if (gridster().checkGridCollision($item)) {
      $item.y = state.positionYBackup
    }
    gridsterItem.setCellPosition(state.left, state.top)
    gridster().modules.gridRenderer.setCellPosition(gridsterItem.render, state.left, state.top)

    if (state.positionXBackup !== $item.x || state.positionYBackup !== $item.y) {
      const lastPosition = state.path[state.path.length - 1]
      let direction = ''
      if (lastPosition.x < $item.x) {
        direction = state.push!.fromWest
      }
      else if (lastPosition.x > $item.x) {
        direction = state.push!.fromEast
      }
      else if (lastPosition.y < $item.y) {
        direction = state.push!.fromNorth
      }
      else if (lastPosition.y > $item.y) {
        direction = state.push!.fromSouth
      }
      const $options = config().$options()
      state.push!.pushItems(direction, $options.disablePushOnDrag)
      state.swap!.swapItems()
      state.collision = gridster().checkCollision($item)
      if (state.collision) {
        $item.x = state.positionXBackup
        $item.y = state.positionYBackup
        if ($options.draggable.dropOverItems && state.collision !== true && state.collision.$item()) {
          gridster().movingItem = null
        }
      }
      else {
        state.path.push({
          x: $item.x,
          y: $item.y,
        })
      }
      state.push!.checkPushBack()
    }
    else {
      state.collision = false
    }
    gridster().previewStyle(true)
  }

  function toggle(): void {
    const enableDrag = gridsterItem.canBeDragged()
    if (!state.enabled && enableDrag) {
      state.enabled = !state.enabled
      state.mousedown = addEventListener(gridsterItem.el, 'mousedown', dragStartDelay)
      state.touchstart = addEventListener(gridsterItem.el, 'touchstart', dragStartDelay)
    }
    else if (state.enabled && !enableDrag) {
      state.enabled = !state.enabled
      state.mousedown?.()
      state.touchstart?.()
      state.mousedown = null
      state.touchstart = null
    }
  }

  function dragStartDelay(e: MouseEvent): void {
    const target = e.target as HTMLElement
    if (target.classList.contains(GRIDSTER_ITEM_RESIZABLE_HANDLER_CLASS)) {
      return
    }
    if (checkContentClassForEvent(gridster(), e)) {
      return
    }
    checkTouchEvent(e)
    const $options = config().$options()
    if (!$options.draggable.delayStart) {
      controller.dragStart(e)
      return
    }
    const timeout = setTimeout(() => {
      controller.dragStart(e)
      cancelDragDelay()
      gridster().notifyGridChange()
    }, $options.draggable.delayStart)
    pendingTimers.push(timeout)
    const cancelMouse = addEventListener(document, 'mouseup', cancelDragDelay)
    const cancelMouseLeave = addEventListener(document, 'mouseleave', cancelDragDelay)
    const cancelOnBlur = addEventListener(window, 'blur', cancelDragDelay)
    const cancelTouchMove = addEventListener(document, 'touchmove', cancelMove)
    const cancelTouchEnd = addEventListener(document, 'touchend', cancelDragDelay)
    const cancelTouchCancel = addEventListener(document, 'touchcancel', cancelDragDelay)

    function cancelMove(eventMove: MouseEvent): void {
      checkTouchEvent(eventMove)
      if (Math.abs(eventMove.clientX - e.clientX) > 9 || Math.abs(eventMove.clientY - e.clientY) > 9) {
        cancelDragDelay()
      }
    }

    function cancelDragDelay(): void {
      clearTimeout(timeout)
      cancelOnBlur()
      cancelMouse()
      cancelMouseLeave()
      cancelTouchMove()
      cancelTouchEnd()
      cancelTouchCancel()
    }
  }

  function getDirections(e: MouseEvent): string[] {
    const directions: string[] = []
    if (state.lastMouse.clientX === 0 && state.lastMouse.clientY === 0) {
      state.lastMouse.clientY = e.clientY
      state.lastMouse.clientX = e.clientX
    }
    if (state.lastMouse.clientY > e.clientY) {
      directions.push(Direction.UP)
    }
    if (state.lastMouse.clientY < e.clientY) {
      directions.push(Direction.DOWN)
    }
    if (state.lastMouse.clientX < e.clientX) {
      directions.push(Direction.RIGHT)
    }
    if (state.lastMouse.clientX > e.clientX) {
      directions.push(Direction.LEFT)
    }
    return directions
  }

  function cleanupActiveListeners(): void {
    state.cancelOnBlur?.()
    state.mousemove?.()
    state.mouseup?.()
    state.mouseleave?.()
    state.contextmenu?.()
    state.touchmove?.()
    state.touchend?.()
    state.touchcancel?.()
    state.cancelOnBlur = null
    state.mousemove = null
    state.mouseup = null
    state.mouseleave = null
    state.contextmenu = null
    state.touchmove = null
    state.touchend = null
    state.touchcancel = null
  }

  const draggable = Object.assign(state, {
    destroy,
    dragStart,
    dragMove,
    calculateItemPositionFromMousePosition,
    calculateItemPositionWithScale,
    calculateItemPositionWithoutScale,
    dragStop,
    dragStopOnContextMenu,
    cancelDrag,
    makeDrag,
    calculateItemPosition,
    toggle,
    dragStartDelay,
    getDirections,
    cleanupActiveListeners,
  })
  controller = draggable
  return draggable
}

export type GridsterDraggable = ReturnType<typeof useGridsterDraggable>
