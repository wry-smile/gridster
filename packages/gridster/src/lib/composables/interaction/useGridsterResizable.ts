import type { ResizableHandles } from '../../types/gridsterItemConfig'
import type { GridsterItem } from '../items/createGridsterItem'
import type { Gridster } from '../store/createGridsterStore'
import type { GridsterPush } from './createGridsterPush'
import type { GridsterPushResize } from './createGridsterPushResize'
import type { GridsterResizeEventType } from './useGridsterResizableTypes'
import { DirTypes } from '../../config/gridsterConfig'
import { addEventListener } from '../../utils/eventListener'
import { checkTouchEvent } from '../../utils/gridsterUtils'
import { cancelScroll, scroll } from '../layout/useGridsterScroll'
import { createGridsterPush } from './createGridsterPush'
import { createGridsterPushResize } from './createGridsterPushResize'

export function useGridsterResizable(gridsterItem: GridsterItem) {
  const pendingTimers: Array<ReturnType<typeof setTimeout>> = []

  function config() {
    return gridsterItem.gridster.config
  }

  const state = {
    lastMouse: {
      clientX: 0,
      clientY: 0,
    },

    itemBackup: { x: 0, y: 0, cols: 0, rows: 0 },

    resizeEventScrollType: {
      west: false,
      east: false,
      north: false,
      south: false,
    } as GridsterResizeEventType,

    directionFunction: null as ((event: Pick<MouseEvent, 'clientX' | 'clientY'>) => void) | null,

    resizeEnabled: false,

    resizableHandles: {
      s: false,
      e: false,
      n: false,
      w: false,
      se: false,
      ne: false,
      sw: false,
      nw: false,
    } as ResizableHandles,

    onToggle: null as (() => void) | null,

    mousemove: null as (() => void) | null,

    mouseup: null as (() => void) | null,

    mouseleave: null as (() => void) | null,

    cancelOnBlur: null as (() => void) | null,

    touchmove: null as (() => void) | null,

    touchend: null as (() => void) | null,

    touchcancel: null as (() => void) | null,

    push: null! as GridsterPush,

    pushResize: null! as GridsterPushResize,

    minHeight: 0,

    minWidth: 0,

    offsetTop: 0,

    offsetLeft: 0,

    diffTop: 0,

    diffLeft: 0,

    diffRight: 0,

    diffBottom: 0,

    margin: 0,

    outerMarginTop: null as number | null,

    outerMarginRight: null as number | null,

    outerMarginBottom: null as number | null,

    outerMarginLeft: null as number | null,

    originalClientX: 0,

    originalClientY: 0,

    top: 0,

    left: 0,

    bottom: 0,

    right: 0,

    width: 0,

    height: 0,

    hasRatio: false,

    get gridster(): Gridster {
      return gridsterItem.gridster
    },
  }
  let controller: ReturnType<typeof createController>

  function createController() {
    return Object.assign(state, {
      destroy,
      dragStart,
      dragMove,
      dragStop,
      cancelResize,
      makeResize,
      check,
      getNewNorthPosition,
      handleNorth,
      getNewWestPosition,
      handleWest,
      getNewSouthPosition,
      handleSouth,
      getNewEastPosition,
      handleEast,
      handleNorthWest,
      handleNorthEast,
      handleSouthWest,
      handleSouthEast,
      makeItemBackup,
      resetItem,
      toggle,
      dragStartDelay,
      setItemTop,
      setItemLeft,
      setItemHeight,
      setItemWidth,
      enforceAspectRatio,
      cleanupActiveListeners,
    })
  }

  function destroy(): void {
    if (state.gridster) {
      state.gridster.previewStyle()
    }
    for (const timer of pendingTimers) {
      clearTimeout(timer)
    }
    pendingTimers.length = 0
    cleanupActiveListeners()
    if (gridsterItem?.isResizing) {
      gridsterItem.setResizing(false)
    }
    if (state.gridster) {
      state.gridster.dragInProgress = false
      if (state.gridster.movingItem === gridsterItem?.$item()) {
        state.gridster.movingItem = null
      }
    }
  }

  function dragStart(e: MouseEvent): void {
    if ((e.which && e.which !== 1) || state.gridster.dragInProgress) {
      return
    }
    const options = config().options()
    const $options = config().$options()
    if (options.resizable && options.resizable.start) {
      options.resizable.start(gridsterItem.item(), gridsterItem, e)
    }
    state.gridster.events.hooks.resizeStart.trigger({ item: gridsterItem.item(), itemComponent: gridsterItem, event: e })
    e.stopPropagation()
    e.preventDefault()

    state.mousemove = addEventListener(document, 'mousemove', dragMove)
    state.touchmove = addEventListener(state.gridster.el, 'touchmove', dragMove)
    state.mouseup = addEventListener(document, 'mouseup', dragStop)
    state.mouseleave = addEventListener(document, 'mouseleave', dragStop)
    state.cancelOnBlur = addEventListener(window, 'blur', dragStop)
    state.touchend = addEventListener(document, 'touchend', dragStop)
    state.touchcancel = addEventListener(document, 'touchcancel', dragStop)

    gridsterItem.setResizing(true)
    state.lastMouse.clientX = e.clientX
    state.lastMouse.clientY = e.clientY
    state.left = gridsterItem.left
    state.top = gridsterItem.top
    state.originalClientX = e.clientX
    state.originalClientY = e.clientY
    state.width = gridsterItem.width
    state.height = gridsterItem.height
    state.bottom = gridsterItem.top + gridsterItem.height
    state.right = gridsterItem.left + gridsterItem.width
    state.margin = $options.margin
    state.outerMarginTop = $options.outerMarginTop
    state.outerMarginRight = $options.outerMarginRight
    state.outerMarginBottom = $options.outerMarginBottom
    state.outerMarginLeft = $options.outerMarginLeft
    state.offsetLeft = state.gridster.el.scrollLeft - state.gridster.el.offsetLeft
    state.offsetTop = state.gridster.el.scrollTop - state.gridster.el.offsetTop
    state.diffLeft = e.clientX + state.offsetLeft - state.left
    state.diffRight = e.clientX + state.offsetLeft - state.right
    state.diffTop = e.clientY + state.offsetTop - state.top
    state.diffBottom = e.clientY + state.offsetTop - state.bottom
    state.minHeight = state.gridster.positionYToPixels(gridsterItem.$item().minItemRows || $options.minItemRows) - state.margin
    state.minWidth = state.gridster.positionXToPixels(gridsterItem.$item().minItemCols || $options.minItemCols) - state.margin
    state.gridster.movingItem = gridsterItem.$item()
    state.gridster.previewStyle()
    state.push = createGridsterPush(gridsterItem)
    state.pushResize = createGridsterPushResize(gridsterItem)
    state.gridster.dragInProgress = true
    state.hasRatio = !!($options.itemAspectRatio || gridsterItem.$item().itemAspectRatio)
    state.itemBackup = { x: 0, y: 0, cols: 0, rows: 0 }
    state.gridster.updateGrid()

    const { classList } = e.target as HTMLElement

    if (classList.contains('handle-n')) {
      state.resizeEventScrollType.north = true
      state.directionFunction = handleNorth
    }
    else if (classList.contains('handle-w')) {
      if ($options.dirType === DirTypes.RTL) {
        state.resizeEventScrollType.east = true
        state.directionFunction = handleEast
      }
      else {
        state.resizeEventScrollType.west = true
        state.directionFunction = handleWest
      }
    }
    else if (classList.contains('handle-s')) {
      state.resizeEventScrollType.south = true
      state.directionFunction = handleSouth
    }
    else if (classList.contains('handle-e')) {
      if ($options.dirType === DirTypes.RTL) {
        state.resizeEventScrollType.west = true
        state.directionFunction = handleWest
      }
      else {
        state.resizeEventScrollType.east = true
        state.directionFunction = handleEast
      }
    }
    else if (classList.contains('handle-nw')) {
      if ($options.dirType === DirTypes.RTL) {
        state.resizeEventScrollType.north = true
        state.resizeEventScrollType.east = true
        state.directionFunction = handleNorthEast
      }
      else {
        state.resizeEventScrollType.north = true
        state.resizeEventScrollType.west = true
        state.directionFunction = handleNorthWest
      }
    }
    else if (classList.contains('handle-ne')) {
      if ($options.dirType === DirTypes.RTL) {
        state.resizeEventScrollType.north = true
        state.resizeEventScrollType.west = true
        state.directionFunction = handleNorthWest
      }
      else {
        state.resizeEventScrollType.north = true
        state.resizeEventScrollType.east = true
        state.directionFunction = handleNorthEast
      }
    }
    else if (classList.contains('handle-sw')) {
      if ($options.dirType === DirTypes.RTL) {
        state.resizeEventScrollType.south = true
        state.resizeEventScrollType.east = true
        state.directionFunction = handleSouthEast
      }
      else {
        state.resizeEventScrollType.south = true
        state.resizeEventScrollType.west = true
        state.directionFunction = handleSouthWest
      }
    }
    else if (classList.contains('handle-se')) {
      if ($options.dirType === DirTypes.RTL) {
        state.resizeEventScrollType.south = true
        state.resizeEventScrollType.west = true
        state.directionFunction = handleSouthWest
      }
      else {
        state.resizeEventScrollType.south = true
        state.resizeEventScrollType.east = true
        state.directionFunction = handleSouthEast
      }
    }
  }

  function dragMove(e: MouseEvent): void {
    if (!state.gridster || !state.gridster.dragInProgress || !state.push || !state.pushResize) {
      return
    }

    if (state.directionFunction === null) {
      throw new Error('The `directionFunction` has not been set before calling `dragMove`.')
    }

    e.stopPropagation()
    e.preventDefault()
    checkTouchEvent(e)
    state.offsetTop = state.gridster.el.scrollTop - state.gridster.el.offsetTop
    state.offsetLeft = state.gridster.el.scrollLeft - state.gridster.el.offsetLeft
    scroll(state.gridster, state.left, state.top, state.width, state.height, e, state.lastMouse, state.directionFunction, true, state.resizeEventScrollType)

    const scale = config().$options().scale
    state.directionFunction({
      clientX: state.originalClientX + (e.clientX - state.originalClientX) / scale,
      clientY: state.originalClientY + (e.clientY - state.originalClientY) / scale,
    })

    state.lastMouse.clientX = e.clientX
    state.lastMouse.clientY = e.clientY
    state.gridster.updateGrid()
  }

  function dragStop(e: MouseEvent): void {
    if (!state.gridster || !state.push || !state.pushResize) {
      return
    }

    e.stopPropagation()
    e.preventDefault()
    cancelScroll()
    cleanupActiveListeners()
    state.gridster.dragInProgress = false
    state.resizeEventScrollType = {
      west: false,
      east: false,
      north: false,
      south: false,
    }
    state.gridster.updateGrid()
    const options = config().options()
    state.gridster.events.hooks.resizeStop.trigger({ item: gridsterItem.item(), itemComponent: gridsterItem, event: e })
    if (options.resizable && options.resizable.stop) {
      Promise.resolve(options.resizable.stop(gridsterItem.item(), gridsterItem, e)).then(controller.makeResize, controller.cancelResize)
    }
    else {
      makeResize()
    }
    pendingTimers.push(setTimeout(() => {
      if (!gridsterItem) {
        return
      }
      gridsterItem.setResizing(false)
      if (state.gridster) {
        state.gridster.movingItem = null
        state.gridster.previewStyle()
      }
    }))
  }

  function cancelResize(): void {
    const push = state.push
    const pushResize = state.pushResize
    if (!push && !pushResize) {
      return
    }

    const $item = gridsterItem.$item()
    const item = gridsterItem.item()
    $item.cols = item.cols || 1
    $item.rows = item.rows || 1
    $item.x = item.x || 0
    $item.y = item.y || 0
    gridsterItem.setSize()
    if (push) {
      push.restoreItems()
      push.destroy()
      state.push = null!
    }
    if (pushResize) {
      pushResize.restoreItems()
      pushResize.destroy()
      state.pushResize = null!
    }
    state.directionFunction = null
  }

  function makeResize(): void {
    const push = state.push
    const pushResize = state.pushResize
    if (!push && !pushResize) {
      return
    }

    gridsterItem.setSize()
    gridsterItem.checkItemChanges(gridsterItem.$item(), gridsterItem.item())
    if (push) {
      push.setPushedItems()
      push.destroy()
      state.push = null!
    }
    if (pushResize) {
      pushResize.setPushedItems()
      pushResize.destroy()
      state.pushResize = null!
    }
    state.directionFunction = null
  }

  function check(direction: string): boolean {
    if (!state.push || !state.pushResize) {
      return false
    }

    if (state.hasRatio) {
      enforceAspectRatio()
    }
    state.pushResize.pushItems(direction)
    state.push.pushItems(direction, config().$options().disablePushOnResize)
    if (state.gridster.checkCollision(gridsterItem.$item(), true)) {
      resetItem(state.hasRatio)
      return false
    }
    state.gridster.previewStyle()
    state.pushResize.checkPushBack()
    state.push.checkPushBack()
    return true
  }

  function getNewNorthPosition(e: MouseEvent): number {
    state.top = e.clientY + state.offsetTop - state.diffTop
    state.height = state.bottom - state.top
    if (state.minHeight > state.height) {
      state.height = state.minHeight
      state.top = state.bottom - state.minHeight
    }
    else if (config().$options().enableBoundaryControl) {
      state.top = Math.max(0, state.top)
      state.height = state.bottom - state.top
    }
    const marginTop = config().$options().pushItems ? state.margin : 0
    return state.gridster.pixelsToPositionY(state.top + marginTop, Math.floor)
  }

  function handleNorth(e: MouseEvent): void {
    const newPosition = getNewNorthPosition(e)
    const $item = gridsterItem.$item()
    if ($item.y !== newPosition) {
      makeItemBackup()
      $item.rows += $item.y - newPosition
      $item.y = newPosition
      if (!check(state.pushResize.fromSouth)) {
        return
      }
    }
    setItemTop(state.top)
    setItemHeight(state.height)
  }

  function getNewWestPosition(e: MouseEvent): number {
    const $options = config().$options()
    const clientX = $options.dirType === DirTypes.RTL ? state.originalClientX + (state.originalClientX - e.clientX) : e.clientX
    state.left = clientX + state.offsetLeft - state.diffLeft

    state.width = state.right - state.left
    if (state.minWidth > state.width) {
      state.width = state.minWidth
      state.left = state.right - state.minWidth
    }
    else if ($options.enableBoundaryControl) {
      state.left = Math.max(0, state.left)
      state.width = state.right - state.left
    }
    const marginLeft = $options.pushItems ? state.margin : 0
    return state.gridster.pixelsToPositionX(state.left + marginLeft, Math.floor)
  }

  function handleWest(e: MouseEvent): void {
    const newPosition = getNewWestPosition(e)
    const $item = gridsterItem.$item()
    if ($item.x !== newPosition) {
      makeItemBackup()
      $item.cols += $item.x - newPosition
      $item.x = newPosition
      if (!check(state.pushResize.fromEast)) {
        return
      }
    }
    setItemLeft(state.left)
    setItemWidth(state.width)
  }

  function getNewSouthPosition(e: MouseEvent): number {
    state.height = e.clientY + state.offsetTop - state.diffBottom - state.top
    if (state.minHeight > state.height) {
      state.height = state.minHeight
    }
    state.bottom = state.top + state.height
    const $options = config().$options()
    if ($options.enableBoundaryControl) {
      const margin = state.outerMarginBottom ?? state.margin
      const box = state.gridster.el.getBoundingClientRect()
      state.bottom = Math.min(state.bottom, box.bottom - box.top - 2 * margin)
      state.height = state.bottom - state.top
    }
    const marginBottom = $options.pushItems ? 0 : state.margin
    return state.gridster.pixelsToPositionY(state.bottom + marginBottom, Math.ceil)
  }

  function handleSouth(e: MouseEvent): void {
    const newPosition = getNewSouthPosition(e)
    const $item = gridsterItem.$item()
    if ($item.y + $item.rows !== newPosition) {
      makeItemBackup()
      $item.rows = newPosition - $item.y
      if (!check(state.pushResize.fromNorth)) {
        return
      }
    }
    setItemHeight(state.height)
  }

  function getNewEastPosition(e: MouseEvent): number {
    const $options = config().$options()
    const clientX = $options.dirType === DirTypes.RTL ? state.originalClientX + (state.originalClientX - e.clientX) : e.clientX
    state.width = clientX + state.offsetLeft - state.diffRight - state.left

    if (state.minWidth > state.width) {
      state.width = state.minWidth
    }
    state.right = state.left + state.width
    if ($options.enableBoundaryControl) {
      const margin = state.outerMarginRight ?? state.margin
      const box = state.gridster.el.getBoundingClientRect()
      state.right = Math.min(state.right, box.right - box.left - 2 * margin)
      state.width = state.right - state.left
    }
    const marginRight = $options.pushItems ? 0 : state.margin
    return state.gridster.pixelsToPositionX(state.right + marginRight, Math.ceil)
  }

  function handleEast(e: MouseEvent): void {
    const newPosition = getNewEastPosition(e)
    const $item = gridsterItem.$item()
    if ($item.x + $item.cols !== newPosition) {
      makeItemBackup()
      $item.cols = newPosition - $item.x
      if (!check(state.pushResize.fromWest)) {
        return
      }
    }
    setItemWidth(state.width)
  }

  function handleNorthWest(e: MouseEvent): void {
    const newNorth = getNewNorthPosition(e)
    const newWest = getNewWestPosition(e)
    const $item = gridsterItem.$item()
    if ($item.y !== newNorth || $item.x !== newWest) {
      makeItemBackup()
      $item.rows += $item.y - newNorth
      $item.y = newNorth
      $item.cols += $item.x - newWest
      $item.x = newWest
      if (!check(state.pushResize.fromSouth)) {
        return
      }
    }
    setItemTop(state.top)
    setItemHeight(state.height)
    setItemLeft(state.left)
    setItemWidth(state.width)
  }

  function handleNorthEast(e: MouseEvent): void {
    const newNorth = getNewNorthPosition(e)
    const newEast = getNewEastPosition(e)
    const $item = gridsterItem.$item()
    if ($item.y !== newNorth || $item.x + $item.cols !== newEast) {
      makeItemBackup()
      $item.rows += $item.y - newNorth
      $item.y = newNorth
      $item.cols = newEast - $item.x
      if (!check(state.pushResize.fromSouth)) {
        return
      }
    }
    setItemTop(state.top)
    setItemHeight(state.height)
    setItemWidth(state.width)
  }

  function handleSouthWest(e: MouseEvent): void {
    const newSouth = getNewSouthPosition(e)
    const newWest = getNewWestPosition(e)
    const $item = gridsterItem.$item()
    if ($item.y + $item.rows !== newSouth || $item.x !== newWest) {
      makeItemBackup()
      $item.rows = newSouth - $item.y
      $item.cols += $item.x - newWest
      $item.x = newWest
      if (!check(state.pushResize.fromNorth)) {
        return
      }
    }
    setItemLeft(state.left)
    setItemHeight(state.height)
    setItemWidth(state.width)
  }

  function handleSouthEast(e: MouseEvent): void {
    const newSouth = getNewSouthPosition(e)
    const newEast = getNewEastPosition(e)
    const $item = gridsterItem.$item()
    if ($item.y + $item.rows !== newSouth || $item.x + $item.cols !== newEast) {
      makeItemBackup()
      $item.rows = newSouth - $item.y
      $item.cols = newEast - $item.x
      if (!check(state.pushResize.fromNorth)) {
        return
      }
    }
    setItemHeight(state.height)
    setItemWidth(state.width)
  }

  function makeItemBackup(): void {
    const $item = gridsterItem.$item()
    state.itemBackup.x = $item.x
    state.itemBackup.y = $item.y
    state.itemBackup.cols = $item.cols
    state.itemBackup.rows = $item.rows
  }

  function resetItem(soft = false): void {
    const $item = gridsterItem.$item()
    if ($item.x !== state.itemBackup.x) {
      $item.x = state.itemBackup.x
      if (!soft) {
        state.left = state.gridster.positionXToPixels($item.x)
        setItemLeft(state.left)
      }
    }
    if ($item.y !== state.itemBackup.y) {
      $item.y = state.itemBackup.y
      if (!soft) {
        state.top = state.gridster.positionYToPixels($item.y)
        setItemTop(state.top)
      }
    }
    if ($item.cols !== state.itemBackup.cols) {
      $item.cols = state.itemBackup.cols
      if (!soft) {
        setItemWidth(state.gridster.positionXToPixels($item.cols) - state.margin)
      }
    }
    if ($item.rows !== state.itemBackup.rows) {
      $item.rows = state.itemBackup.rows
      if (!soft) {
        setItemHeight(state.gridster.positionYToPixels($item.rows) - state.margin)
      }
    }
  }

  function toggle(): void {
    state.resizeEnabled = gridsterItem.canBeResized()
    state.resizableHandles = gridsterItem.getResizableHandles()
    gridsterItem.syncUiState()
    state.onToggle?.()
  }

  function dragStartDelay(e: MouseEvent | TouchEvent): void {
    checkTouchEvent(e)

    if (!config().$options().resizable.delayStart) {
      controller.dragStart(e as MouseEvent)
      return
    }

    const timeout = setTimeout(() => {
      controller.dragStart(e as MouseEvent)
      cancelDrag()
    }, config().$options().resizable.delayStart)
    pendingTimers.push(timeout)

    const cancelMouse = addEventListener(document, 'mouseup', cancelDrag)
    const cancelMouseLeave = addEventListener(document, 'mouseleave', cancelDrag)
    const cancelOnBlur = addEventListener(window, 'blur', cancelDrag)
    const cancelTouchMove = addEventListener(document, 'touchmove', cancelMove)
    const cancelTouchEnd = addEventListener(document, 'touchend', cancelDrag)
    const cancelTouchCancel = addEventListener(document, 'touchcancel', cancelDrag)

    function cancelMove(eventMove: MouseEvent): void {
      checkTouchEvent(eventMove)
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

  function setItemTop(top: number): void {
    gridsterItem.setCellPosition(state.left, top)
    state.gridster.modules.gridRenderer.setCellPosition(gridsterItem.render, state.left, top)
  }

  function setItemLeft(left: number): void {
    gridsterItem.setCellPosition(left, state.top)
    state.gridster.modules.gridRenderer.setCellPosition(gridsterItem.render, left, state.top)
  }

  function setItemHeight(height: number): void {
    gridsterItem.setStyle('height', `${height}px`)
  }

  function setItemWidth(width: number): void {
    gridsterItem.setStyle('width', `${width}px`)
  }

  function enforceAspectRatio(): void {
    const $options = config().$options()
    const $item = gridsterItem.$item()
    const aspectRatio = $item.itemAspectRatio || $options.itemAspectRatio
    if (!aspectRatio) {
      return
    }

    const targetRatio = aspectRatio * (state.gridster.curColWidth / state.gridster.curRowHeight)

    const minCols = $item.minItemCols || $options.minItemCols
    const minRows = $item.minItemRows || $options.minItemRows
    const minWidth = state.gridster.positionXToPixels(minCols) - state.margin
    const minHeight = state.gridster.positionYToPixels(minRows) - state.margin

    const maxCols = $item.maxItemCols || $options.maxItemCols || 0
    const maxRows = $item.maxItemRows || $options.maxItemRows || 0
    const maxWidth = maxCols ? state.gridster.positionXToPixels(maxCols) - state.margin : Number.MAX_VALUE
    const maxHeight = maxRows ? state.gridster.positionYToPixels(maxRows) - state.margin : Number.MAX_VALUE

    let newWidth = state.width
    let newHeight = state.height

    if (state.resizeEventScrollType.north || state.resizeEventScrollType.south) {
      newWidth = state.height * targetRatio

      if (newWidth < minWidth) {
        newWidth = minWidth
        newHeight = minWidth / targetRatio
      }
      else if (newWidth > maxWidth) {
        newWidth = maxWidth
        newHeight = maxWidth / targetRatio
      }
    }
    else if (state.resizeEventScrollType.east || state.resizeEventScrollType.west) {
      newHeight = state.width / targetRatio

      if (newHeight < minHeight) {
        newHeight = minHeight
        newWidth = minHeight * targetRatio
      }
      else if (newHeight > maxHeight) {
        newHeight = maxHeight
        newWidth = maxHeight * targetRatio
      }
    }

    if ($options.enableBoundaryControl) {
      const box = state.gridster.el.getBoundingClientRect()
      const margin = Math.max(
        state.outerMarginTop || state.margin,
        state.outerMarginRight || state.margin,
        state.outerMarginBottom || state.margin,
        state.outerMarginLeft || state.margin,
      )

      const maxRight = box.width - 2 * margin
      const maxBottom = box.height - 2 * margin

      if (state.resizeEventScrollType.west) {
        if (state.right - newWidth < 0) {
          newWidth = state.right
          newHeight = newWidth / targetRatio
        }
      }
      else if (state.resizeEventScrollType.east) {
        if (state.left + newWidth > maxRight) {
          newWidth = maxRight - state.left
          newHeight = newWidth / targetRatio
        }
      }

      if (state.resizeEventScrollType.north) {
        if (state.bottom - newHeight < 0) {
          newHeight = state.bottom
          newWidth = newHeight * targetRatio
        }
      }
      else if (state.resizeEventScrollType.south) {
        if (state.top + newHeight > maxBottom) {
          newHeight = maxBottom - state.top
          newWidth = newHeight * targetRatio
        }
      }
    }

    state.width = newWidth
    state.height = newHeight

    if (state.resizeEventScrollType.west) {
      state.left = state.right - state.width
    }
    if (state.resizeEventScrollType.north) {
      state.top = state.bottom - state.height
    }

    const marginLeft = $options.pushItems ? 0 : state.margin
    const marginTop = $options.pushItems ? 0 : state.margin
    const marginRight = $options.pushItems ? state.margin : 0
    const marginBottom = $options.pushItems ? state.margin : 0

    $item.x = state.gridster.pixelsToPositionX(state.left + marginLeft, Math.floor)
    $item.y = state.gridster.pixelsToPositionY(state.top + marginTop, Math.floor)
    $item.cols = state.gridster.pixelsToPositionX(state.width + marginRight, Math.ceil)
    $item.rows = state.gridster.pixelsToPositionY(state.height + marginBottom, Math.ceil)

    setItemTop(state.top)
    setItemLeft(state.left)
    setItemWidth(state.width)
    setItemHeight(state.height)
  }

  function cleanupActiveListeners(): void {
    state.mousemove?.()
    state.mouseup?.()
    state.mouseleave?.()
    state.cancelOnBlur?.()
    state.touchmove?.()
    state.touchend?.()
    state.touchcancel?.()
    state.mousemove = null
    state.mouseup = null
    state.mouseleave = null
    state.cancelOnBlur = null
    state.touchmove = null
    state.touchend = null
    state.touchcancel = null
  }

  const resizable = createController()
  controller = resizable

  return resizable
}

export type GridsterResizable = ReturnType<typeof useGridsterResizable>
