import { reactive, ref, toRaw, unref } from 'vue'
import type { Fn, Nullable } from '@wry-smile/utils'
import type { GridsterComponentInterface } from '../../Gridster/types/girdster'
import type { GridsterItemComponentInterface } from '../types/gridsterItem'
import type { GridsterResizeEventType } from '../../Gridster/types/gridsterResizeEventType.interface'
import { addClassByEl, checkTouchEvent, getBoundingClientRect, listen, removeClassByEl, setStyleByEl } from '../../Gridster/utils'
import { DirEnum } from '../../Gridster/enum'
import type { GridsterPush } from './useGridsterPush'
import { useGridsterPush } from './useGridsterPush'
import type { GridsterPushResize } from './useGridsterPushResize'
import { useGridsterPushResize } from './useGridsterPushResize'
import type { CalculatePosition } from './useGridsterScroll'
import { cancelScroll, useScroll } from './useGridsterScroll'

export type GridsterResizable = ReturnType<typeof useGridsterResizable>

export function useGridsterResizable(gridsterItem: GridsterItemComponentInterface, gridster: GridsterComponentInterface) {
  const lastMouse = reactive({
    clientX: 0,
    clientY: 0,
  })
  const itemBackup = ref<number[]>([0, 0, 0, 0])
  const resizeEventScrollType = reactive<GridsterResizeEventType>({
    west: false,
    east: false,
    north: false,
    south: false,
  })

  let directionFunction: Nullable<(event: MouseEvent) => void> = null

  const resizeEnabled = ref(false)
  const resizableHandles = reactive({
    s: false,
    e: false,
    n: false,
    w: false,
    se: false,
    ne: false,
    sw: false,
    nw: false,
  })
  let mousemove: Nullable<Fn>
  let mouseup: Nullable<Fn>
  let mouseleave: Nullable<Fn>
  let cancelOnBlur: Nullable<Fn>
  let touchmove: Nullable<Fn>
  let touchend: Nullable<Fn>
  let touchcancel: Nullable<Fn>
  let push: Nullable<GridsterPush>
  let pushResize: Nullable<GridsterPushResize>
  const minHeight = ref<number>(0)
  const minWidth = ref<number>(0)
  const offsetTop = ref<number>(0)
  const offsetLeft = ref<number>(0)
  const diffTop = ref<number>(0)
  const diffLeft = ref<number>(0)
  const diffRight = ref<number>(0)
  const diffBottom = ref<number>(0)
  const margin = ref<number>(0)
  const outerMarginTop = ref<Nullable<number>>(null)
  const outerMarginRight = ref<Nullable<number>>(null)
  const outerMarginBottom = ref<Nullable<number>>(null)
  const outerMarginLeft = ref<Nullable<number>>(null)
  const originalClientX = ref<number>(0)
  const originalClientY = ref<number>(0)
  const top = ref<number>(0)
  const left = ref<number>(0)
  const bottom = ref<number>(0)
  const right = ref<number>(0)
  const width = ref<number>(0)
  const height = ref<number>(0)
  const newPosition = ref<number>(0)

  function destory() {
    gridster.previewStyle()
  }

  function dragStart(e: MouseEvent) {
    if (e.button && e.button !== 0)
      return

    if (
      gridster.options.resizable
      && gridster.options.resizable.start
    ) {
      gridster.options.resizable.start(
        toRaw(gridsterItem.item),
        gridsterItem,
        e,
      )
    }

    e.stopPropagation()
    e.preventDefault()

    mousemove = listen(document, 'mousemove', dragMove)
    touchmove = listen(document, 'touchmove', dragMove)
    mouseup = listen(document, 'mouseup', dragStop)
    mouseleave = listen(document, 'mouseleave', dragStop)
    cancelOnBlur = listen(window, 'blur', dragStop)
    touchend = listen(document, 'touchend', dragStop)
    touchcancel = listen(document, 'touchcancel', dragStop)

    addClassByEl(gridsterItem.gridsterItemElRef, 'gridster-item-resizing')
    lastMouse.clientX = e.clientX
    lastMouse.clientY = e.clientY
    left.value = unref(gridsterItem.left)
    top.value = unref(gridsterItem.top)
    originalClientX.value = e.clientX
    originalClientY.value = e.clientY
    width.value = unref(gridsterItem.width)
    height.value = unref(gridsterItem.height)
    bottom.value = unref(gridsterItem.top) + unref(gridsterItem.height)
    right.value = unref(gridsterItem.left) + unref(gridsterItem.width)
    margin.value = gridster.$options.margin
    outerMarginTop.value = gridster.$options.outerMarginTop
    outerMarginRight.value = gridster.$options.outerMarginRight
    outerMarginBottom.value = gridster.$options.outerMarginBottom
    outerMarginLeft.value = gridster.$options.outerMarginLeft
    const gridsteEl = unref(gridster.gridsterElRef)!
    offsetLeft.value = gridsteEl.scrollLeft - gridsteEl.offsetLeft
    offsetTop.value = gridsteEl.scrollTop - gridsteEl.offsetTop
    diffLeft.value = e.clientX + unref(offsetLeft) - unref(left)
    diffRight.value = e.clientX + unref(offsetLeft) - unref(right)
    diffTop.value = e.clientY + unref(offsetTop) - unref(top)
    diffBottom.value = e.clientY + unref(offsetTop) - unref(bottom)
    minHeight.value
      = gridster.positionYToPixels(
        gridsterItem.$item.minItemRows
        || gridster.$options.minItemRows,
      ) - unref(margin)
    minWidth.value
      = gridster.positionXToPixels(
        gridsterItem.$item.minItemCols
        || gridster.$options.minItemCols,
      ) - unref(margin)
    gridster.movingItem.value = gridsterItem.$item
    gridster.previewStyle()
    push = useGridsterPush(gridsterItem, gridster)
    pushResize = useGridsterPushResize(gridsterItem, gridster)
    gridster.dragInProgress.value = true
    gridster.updateGrid()

    const { classList } = e.target as HTMLElement

    if (classList.contains('handle-n')) {
      resizeEventScrollType.north = true
      directionFunction = handleNorth
    }
    else if (classList.contains('handle-w')) {
      if (gridster.$options.dirType === DirEnum.RTL) {
        resizeEventScrollType.east = true
        directionFunction = handleEast
      }
      else {
        resizeEventScrollType.west = true
        directionFunction = handleWest
      }
    }
    else if (classList.contains('handle-s')) {
      resizeEventScrollType.south = true
      directionFunction = handleSouth
    }
    else if (classList.contains('handle-e')) {
      if (gridster.$options.dirType === DirEnum.RTL) {
        resizeEventScrollType.west = true
        directionFunction = handleWest
      }
      else {
        resizeEventScrollType.east = true
        directionFunction = handleEast
      }
    }
    else if (classList.contains('handle-nw')) {
      if (gridster.$options.dirType === DirEnum.RTL) {
        resizeEventScrollType.north = true
        resizeEventScrollType.east = true
        directionFunction = handleNorthEast
      }
      else {
        resizeEventScrollType.north = true
        resizeEventScrollType.west = true
        directionFunction = handleNorthWest
      }
    }
    else if (classList.contains('handle-ne')) {
      if (gridster.$options.dirType === DirEnum.RTL) {
        resizeEventScrollType.north = true
        resizeEventScrollType.west = true
        directionFunction = handleNorthWest
      }
      else {
        resizeEventScrollType.north = true
        resizeEventScrollType.east = true
        directionFunction = handleNorthEast
      }
    }
    else if (classList.contains('handle-sw')) {
      if (gridster.$options.dirType === DirEnum.RTL) {
        resizeEventScrollType.south = true
        resizeEventScrollType.east = true
        directionFunction = handleSouthEast
      }
      else {
        resizeEventScrollType.south = true
        resizeEventScrollType.west = true
        directionFunction = handleSouthWest
      }
    }
    else if (classList.contains('handle-se')) {
      if (gridster.$options.dirType === DirEnum.RTL) {
        resizeEventScrollType.south = true
        resizeEventScrollType.west = true
        directionFunction = handleSouthWest
      }
      else {
        resizeEventScrollType.south = true
        resizeEventScrollType.east = true
        directionFunction = handleSouthEast
      }
    }
  }

  function dragMove(e: MouseEvent) {
    if (directionFunction === null) {
      throw new Error(
        'The `directionFunction` has not been set before calling `dragMove`.',
      )
    }

    e.stopPropagation()
    e.preventDefault()
    checkTouchEvent(e)

    const gridsteEl = unref(gridster.gridsterElRef)!
    offsetTop.value = gridsteEl.scrollTop - gridsteEl.offsetTop
    offsetLeft.value = gridsteEl.scrollLeft - gridsteEl.offsetLeft
    useScroll(
      gridster,
      unref(left),
      unref(top),
      unref(width),
      unref(height),
      e,
      toRaw(lastMouse),
      directionFunction! as CalculatePosition,
      true,
      resizeEventScrollType,
    )

    const scale = gridster.options.scale || 1
    directionFunction?.({
      clientX:
        unref(originalClientX) + (e.clientX - unref(originalClientX)) / scale,
      clientY: unref(originalClientY) + (e.clientY - unref(originalClientY)) / scale,
    } as MouseEvent)

    lastMouse.clientX = e.clientX
    lastMouse.clientY = e.clientY

    gridster.updateGrid()
  }

  function dragStop(e: MouseEvent) {
    e.stopPropagation()
    e.preventDefault()
    cancelScroll?.()
    mousemove?.()
    mouseup?.()
    mouseleave?.()
    cancelOnBlur?.()
    touchmove?.()
    touchend?.()
    touchcancel?.()
    gridster.dragInProgress.value = false
    gridster.updateGrid()
    if (
      gridster.options.resizable
      && gridster.options.resizable.stop
    ) {
      Promise.resolve(
        gridster.options.resizable.stop(
          toRaw(gridsterItem.item),
          gridsterItem,
          e,
        ),
      ).then(makeResize, cancelResize)
    }
    else {
      makeResize()
    }
    setTimeout(() => {
      removeClassByEl(gridsterItem.gridsterItemElRef, 'gridster-item-resizing')
      if (gridster) {
        gridster.movingItem.value = null
        gridster.previewStyle()
      }
    })
  }

  function cancelResize() {
    gridsterItem.$item.cols = gridsterItem.item.cols || 1
    gridsterItem.$item.rows = gridsterItem.item.rows || 1
    gridsterItem.$item.x = gridsterItem.item.x || 0
    gridsterItem.$item.y = gridsterItem.item.y || 0
    gridsterItem.setSize()
    push?.restoreItems()
    pushResize?.restoreItems()
    push = null!
    pushResize = null!
  }

  function makeResize() {
    gridsterItem.setSize()
    gridsterItem.checkItemChanges(
      gridsterItem.$item,
      gridsterItem.item,
    )
    push?.setPushedItems()
    pushResize?.setPushedItems()
    push = null
    pushResize = null
  }

  function handleNorth(e: MouseEvent) {
    top.value = e.clientY + unref(offsetTop) - unref(diffTop)
    height.value = unref(bottom) - unref(top)
    if (minHeight > height) {
      height.value = unref(minHeight)
      top.value = unref(bottom) - unref(minHeight)
    }
    else if (gridster.options.enableBoundaryControl) {
      top.value = Math.max(0, unref(top))
      height.value = unref(bottom) - unref(top)
    }
    const marginTop = gridster.options.pushItems ? margin : 0
    newPosition.value = gridster.pixelsToPositionY(
      unref(top) + unref(marginTop),
      Math.floor,
    )
    if (gridsterItem.$item.y !== unref(newPosition)) {
      itemBackup.value[1] = gridsterItem.$item.y
      itemBackup.value[3] = gridsterItem.$item.rows
      gridsterItem.$item.rows
        += gridsterItem.$item.y - unref(newPosition)
      gridsterItem.$item.y = unref(newPosition)
      pushResize?.pushItems(pushResize.fromSouth)
      push?.pushItems(
        push.fromSouth,
        gridster.$options.disablePushOnResize,
      )
      if (gridster.checkCollision(gridsterItem.$item)) {
        gridsterItem.$item.y = unref(itemBackup)[1]
        gridsterItem.$item.rows = unref(itemBackup)[3]
        top.value = gridster.positionYToPixels(gridsterItem.$item.y)
        setItemTop(
          gridster.positionYToPixels(gridsterItem.$item.y),
        )
        setItemHeight(
          gridster.positionYToPixels(gridsterItem.$item.rows)
          - unref(margin),
        )
        return
      }
      else {
        gridster.previewStyle()
      }
      pushResize?.checkPushBack()
      push?.checkPushBack()
    }
    setItemTop(unref(top))
    setItemHeight(unref(height))
  }

  function handleWest(e: MouseEvent) {
    const clientX
      = gridster.$options.dirType === DirEnum.RTL
        ? unref(originalClientX) + (unref(originalClientX) - e.clientX)
        : e.clientX
    left.value = clientX + unref(offsetLeft) - unref(diffLeft)

    width.value = unref(right) - unref(left)
    if (unref(minWidth) > unref(width)) {
      width.value = unref(minWidth)
      left.value = unref(right) - unref(minWidth)
    }
    else if (gridster.options.enableBoundaryControl) {
      left.value = Math.max(0, unref(left))
      width.value = unref(right) - unref(left)
    }
    const marginLeft = gridster.options.pushItems ? margin : 0
    newPosition.value = gridster.pixelsToPositionX(
      unref(left) + unref(marginLeft),
      Math.floor,
    )
    if (gridsterItem.$item.x !== unref(newPosition)) {
      itemBackup.value[0] = gridsterItem.$item.x
      itemBackup.value[2] = gridsterItem.$item.cols
      gridsterItem.$item.cols
        += gridsterItem.$item.x - unref(newPosition)
      gridsterItem.$item.x = unref(newPosition)
      pushResize?.pushItems(pushResize.fromEast)
      push?.pushItems(
        push.fromEast,
        gridster.$options.disablePushOnResize,
      )
      if (gridster.checkCollision(gridsterItem.$item)) {
        gridsterItem.$item.x = itemBackup.value[0]
        gridsterItem.$item.cols = itemBackup.value[2]
        left.value = gridster.positionXToPixels(gridsterItem.$item.x)
        setItemLeft(
          gridster.positionXToPixels(gridsterItem.$item.x),
        )
        setItemWidth(
          gridster.positionXToPixels(gridsterItem.$item.cols)
          - unref(margin),
        )
        return
      }
      else {
        gridster.previewStyle()
      }
      pushResize?.checkPushBack()
      push?.checkPushBack()
    }
    setItemLeft(unref(left))
    setItemWidth(unref(width))
  }

  function handleSouth(e: MouseEvent) {
    height.value = e.clientY + unref(offsetTop) - unref(diffBottom) - unref(top)
    if (minHeight > height)
      height.value = unref(minHeight)

    bottom.value = unref(top) + unref(height)
    if (gridster.options.enableBoundaryControl) {
      const _margin = unref(outerMarginBottom) ?? unref(margin)
      const box = getBoundingClientRect(gridster.gridsterElRef)!
      bottom.value = Math.min(
        unref(bottom),
        box.bottom - box.top - 2 * _margin,
      )
      height.value = unref(bottom) - unref(top)
    }
    const marginBottom = gridster.options.pushItems ? 0 : margin
    newPosition.value = gridster.pixelsToPositionY(
      unref(bottom) + unref(marginBottom),
      Math.ceil,
    )
    if (
      gridsterItem.$item.y + gridsterItem.$item.rows
      !== unref(newPosition)
    ) {
      itemBackup.value[3] = gridsterItem.$item.rows
      gridsterItem.$item.rows
        = unref(newPosition) - gridsterItem.$item.y
      pushResize?.pushItems(pushResize.fromNorth)
      push?.pushItems(
        push.fromNorth,
        gridster.$options.disablePushOnResize,
      )
      if (gridster.checkCollision(gridsterItem.$item)) {
        gridsterItem.$item.rows = unref(itemBackup)[3]
        setItemHeight(
          gridster.positionYToPixels(gridsterItem.$item.rows)
          - unref(margin),
        )
        return
      }
      else {
        gridster.previewStyle()
      }
      pushResize?.checkPushBack()
      push?.checkPushBack()
    }
    setItemHeight(unref(height))
  }

  function handleEast(e: MouseEvent) {
    const clientX
      = gridster.$options.dirType === DirEnum.RTL
        ? unref(originalClientX) + (unref(originalClientX) - e.clientX)
        : e.clientX
    width.value = clientX + unref(offsetLeft) - unref(diffRight) - unref(left)

    if (unref(minWidth) > unref(width))
      width.value = unref(minWidth)

    right.value = unref(left) + unref(width)
    if (gridster.options.enableBoundaryControl) {
      const _margin = unref(outerMarginRight) ?? unref(margin)
      const box = getBoundingClientRect(gridster.gridsterElRef)!
      right.value = Math.min(unref(right), box.right - box.left - 2 * _margin)
      width.value = unref(right) - unref(left)
    }
    const marginRight = gridster.options.pushItems ? 0 : margin
    newPosition.value = gridster.pixelsToPositionX(
      unref(right) + unref(marginRight),
      Math.ceil,
    )
    if (
      gridsterItem.$item.x + gridsterItem.$item.cols
      !== unref(newPosition)
    ) {
      itemBackup.value[2] = gridsterItem.$item.cols
      gridsterItem.$item.cols
        = unref(newPosition) - gridsterItem.$item.x
      pushResize?.pushItems(pushResize.fromWest)
      push?.pushItems(
        push.fromWest,
        gridster.$options.disablePushOnResize,
      )
      if (gridster.checkCollision(gridsterItem.$item)) {
        gridsterItem.$item.cols = unref(itemBackup)[2]
        setItemWidth(
          gridster.positionXToPixels(gridsterItem.$item.cols)
          - unref(margin),
        )
        return
      }
      else {
        gridster.previewStyle()
      }
      pushResize?.checkPushBack()
      push?.checkPushBack()
    }
    setItemWidth(unref(width))
  }

  function handleNorthWest(e: MouseEvent) {
    handleNorth(e)
    handleWest(e)
  }

  function handleNorthEast(e: MouseEvent) {
    handleNorth(e)
    handleEast(e)
  }

  function handleSouthWest(e: MouseEvent) {
    handleSouth(e)
    handleWest(e)
  }

  function handleSouthEast(e: MouseEvent) {
    handleSouth(e)
    handleEast(e)
  }

  function toggle(): void {
    resizeEnabled.value = gridsterItem.canBeResized()
    Object.assign(resizableHandles, gridsterItem.getResizableHandles())
  }

  function dragStartDelay(e: MouseEvent | TouchEvent): void {
    checkTouchEvent(e)

    if (!gridster.$options.resizable.delayStart) {
      dragStart(e as MouseEvent)
      return
    }

    const timeout = setTimeout(() => {
      dragStart(e as MouseEvent)
      cancelDrag()
    }, gridster.$options.resizable.delayStart)

    const cancelMouse = listen(document, 'mouseup', cancelDrag)
    const cancelMouseLeave = listen(document, 'mouseleave', cancelDrag)
    const cancelOnBlur = listen(window, 'blur', cancelDrag)
    const cancelTouchMove = listen(document, 'touchmove', cancelMove)
    const cancelTouchEnd = listen(document, 'touchend', cancelDrag)
    const cancelTouchCancel = listen(document, 'touchcancel', cancelDrag)

    function cancelMove(eventMove: MouseEvent): void {
      checkTouchEvent(eventMove)
      if (
        Math.abs(eventMove.clientX - (e as MouseEvent).clientX) > 9
        || Math.abs(eventMove.clientY - (e as MouseEvent).clientY) > 9
      )
        cancelDrag()
    }

    function cancelDrag(): void {
      clearTimeout(timeout)
      cancelOnBlur?.()
      cancelMouse?.()
      cancelMouseLeave?.()
      cancelTouchMove?.()
      cancelTouchEnd?.()
      cancelTouchCancel?.()
    }
  }

  function setItemTop(top: number): void {
    gridster.gridRenderer!.setCellPosition(
      gridsterItem.gridsterItemElRef,
      unref(left),
      top,
    )
  }

  function setItemLeft(left: number): void {
    gridster.gridRenderer!.setCellPosition(
      gridsterItem.gridsterItemElRef,
      left,
      unref(top),
    )
  }

  function setItemHeight(height: number): void {
    setStyleByEl(gridsterItem.gridsterItemElRef, 'height', `${height}px`)
  }

  function setItemWidth(width: number): void {
    setStyleByEl(gridsterItem.gridsterItemElRef, 'width', `${width}px`)
  }

  return {
    destory,
    resizableHandles,
    resizeEnabled,
    toggle,
    dragStartDelay,
  }
}
