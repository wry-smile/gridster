import { reactive, ref, shallowRef, toRaw, unref } from "vue";
import { addClassByEl, checkContentClassForEvent, checkTouchEvent, getBoundingClientRect, isHTMLEl, listen, removeClassByEl } from "../../Gridster/utils";
import { Nullable, at, isNullOrUnDef } from "@wry-smile/utils";
import { Position, cancelScroll, useScroll } from "./useGridsterScroll";
import { DirEnum } from "../../Gridster/enum";
import { GridsterPush, useGridsterPush } from "./useGridsterPush";
import { GridsterItemComponentInterface } from "../types/gridsterItem";
import { GridsterComponentInterface } from "../../Gridster/types/girdster";
import { GridsterSwap, useGridsterSwap } from "./useGridsterSwap";

enum Direction {
  UP = 'UP',
  DOWN = 'DOWN',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT'
}

export type GridsterDraggable = ReturnType<typeof useGridsterDraggable>
export interface UseGridsterDraggable {

}

const GRIDSTER_ITEM_RESIZABLE_HANDLER_CLASS = 'gridster-item-resizable-handler';

export function useGridsterDraggable(
  gridsterItem: GridsterItemComponentInterface,
  gridster: GridsterComponentInterface
) {

  const lastMouse = reactive({ clientX: 0, clientY: 0 })
  const offsetLeft = ref(0)
  const offsetTop = ref(0)
  const margin = ref<number>(0)
  const outerMarginTop = ref<Nullable<number>>(null)
  const outerMarginLeft = ref<Nullable<number>>(null)
  const outerMarginRight = ref<Nullable<number>>(null)
  const outerMarginBottom = ref<Nullable<number>>(null)
  const diffLeft = ref(0)
  const diffTop = ref(0)
  const originalClientX = ref(0)
  const originalClientY = ref(0)
  const left = ref(0)
  const top = ref(0)
  const width = ref(0)
  const height = ref(0)
  const positionX = ref(0)
  const positionY = ref(0)
  const positionXBackup = ref(0)
  const positionYBackUp = ref(0)
  const enabled = ref(false)
  const push = shallowRef<Nullable<GridsterPush>>()
  const swap = shallowRef<Nullable<GridsterSwap>>()
  const path = ref<Record<'x' | 'y', number>[]>([])
  const collision = shallowRef<boolean | GridsterItemComponentInterface>(false)

  let mousemove: (() => void) | undefined
  let mouseup: (() => void) | undefined
  let mouseleave: (() => void) | undefined
  let cancelOnBlur: (() => void) | undefined
  let touchmove: (() => void) | undefined
  let touchend: (() => void) | undefined
  let touchcancel: (() => void) | undefined
  let mousedown: (() => void) | undefined
  let touchstart: (() => void) | undefined

  function destory() {
    if (gridster.previewStyle) {
      gridster.previewStyle(true)
    }
    if (mousedown) {
      mousedown?.()
      touchstart?.()
    }
  }

  function dragStart(e: MouseEvent) {
    if (e.button && e.button !== 0)
      return

    if (
      gridster.options.draggable &&
      gridster.options.draggable.start
    ) {
      gridster.options.draggable.start(toRaw(gridsterItem.item), toRaw(gridsterItem), e)
    }

    e.stopPropagation()
    e.preventDefault()

    mousemove = listen(document, 'mousemove', dragMove)
    touchmove = listen(gridster.gridsterElRef, 'touchmove', dragMove)
    mouseup = listen(document, 'mouseup', dragStop)
    mouseleave = listen(document, 'mouseleave', dragStop)
    cancelOnBlur = listen(window, 'blur', dragStop)
    touchend = listen(document, 'touchend', dragStop)
    touchcancel = listen(document, 'touchcancel', dragStop)

    addClassByEl(gridsterItem.gridsterItemElRef, 'gridster-item-moving')


    const $options = gridster.$options
    const gridsterEl = unref(gridster.gridsterElRef)!
    margin.value = $options.margin
    outerMarginTop.value = $options.outerMarginTop
    outerMarginRight.value = $options.outerMarginRight
    outerMarginBottom.value = $options.outerMarginBottom
    outerMarginLeft.value = $options.outerMarginLeft
    offsetLeft.value = gridsterEl.scrollLeft - gridsterEl.offsetLeft
    offsetTop.value = gridsterEl.scrollTop - gridsterEl.offsetTop
    left.value = unref(gridsterItem.left) - unref(margin)
    top.value = unref(gridsterItem.top) - unref(margin)
    originalClientX.value = e.clientX
    originalClientY.value = e.clientY
    width.value = unref(gridsterItem.width)
    height.value = unref(gridsterItem.height)

    if ($options.dirType == DirEnum.RTL) {
      diffLeft.value = e.clientX - gridsterEl.scrollWidth + unref(gridsterItem.left)
    } else {
      diffLeft.value = e.clientX + unref(offsetLeft) - unref(margin) - unref(left)
    }

    diffTop.value = e.clientY + unref(offsetTop) - unref(margin) - unref(top)
    gridster.movingItem.value = gridsterItem.$item
    gridster.previewStyle(true)
    push.value = useGridsterPush(gridsterItem, gridster)
    swap.value = useGridsterSwap(gridsterItem, gridster)
    gridster.dragInProgress.value = true
    gridster.updateGrid()
    path.value.push({
      x: gridsterItem.item.x || 0,
      y: gridsterItem.item.y || 0
    })
  }

  function dragMove(e: MouseEvent) {
    e.stopPropagation()
    e.preventDefault()
    checkTouchEvent(e)
    let directions = getDirections(e)

    if (gridster.options.enableBoundaryControl) {
      if (!isHTMLEl(gridsterItem.gridsterItemElRef) || !isHTMLEl(gridster.gridsterElRef)) return

      if (
        directions.includes(Direction.UP) &&
        getBoundingClientRect(gridsterItem.gridsterItemElRef).top < getBoundingClientRect(gridster.gridsterElRef).top +
        (unref(outerMarginTop) ?? unref(margin))
      ) {
        directions = directions.filter(direction => direction !== Direction.UP)
        e = new MouseEvent(e.type, { clientX: e.clientX, clientY: lastMouse.clientY })
      }

      if (
        directions.includes(Direction.LEFT) &&
        getBoundingClientRect(gridsterItem.gridsterItemElRef).left < getBoundingClientRect(gridster.gridsterElRef).left +
        (unref(outerMarginLeft) ?? unref(margin))
      ) {
        directions = directions.filter(
          direction => direction != Direction.LEFT
        );
        e = new MouseEvent(e.type, {
          clientX: lastMouse.clientX,
          clientY: e.clientY
        });
      }

      if (
        directions.includes(Direction.RIGHT) &&
        getBoundingClientRect(gridsterItem.gridsterItemElRef).right > getBoundingClientRect(gridster.gridsterElRef).right +
        (unref(outerMarginRight) ?? unref(margin))
      ) {
        directions = directions.filter(
          direction => direction != Direction.RIGHT
        );
        e = new MouseEvent(e.type, {
          clientX: lastMouse.clientX,
          clientY: e.clientY
        });
      }

      if (
        directions.includes(Direction.DOWN) &&
        getBoundingClientRect(gridsterItem.gridsterItemElRef).bottom > getBoundingClientRect(gridster.gridsterElRef).bottom +
        (unref(outerMarginBottom) ?? unref(margin))
      ) {
        directions = directions.filter(
          direction => direction != Direction.DOWN
        );
        e = new MouseEvent(e.type, {
          clientX: e.clientX,
          clientY: lastMouse.clientY
        });
      }
    }


    if (directions.length) {
      if (!isHTMLEl(gridster.gridsterElRef)) return
      const girdsterEl = unref(gridster.gridsterElRef)!
      offsetLeft.value = girdsterEl.scrollLeft - girdsterEl.offsetLeft
      offsetTop.value = girdsterEl.scrollTop - girdsterEl.offsetTop
      useScroll(
        gridster,
        unref(left),
        unref(top),
        unref(width),
        unref(height),
        e,
        lastMouse,
        calculateItemPositionFromMousePosition
      )
      calculateItemPositionFromMousePosition(e)
    }
  }

  function calculateItemPositionFromMousePosition(e: Position) {
    if (gridster.options.scale) {
      calculateItemPositionWithScale(e, gridster.options.scale)
    } else {
      calculateItemPositionWithoutScale(e)
    }

    calculateItemPosition()
    lastMouse.clientX = e.clientX
    lastMouse.clientY = e.clientY

    // TODO
    gridster.updateGrid()
  }

  function calculateItemPositionWithScale(e: Position, scale: number) {

    if (gridster.$options.dirType === DirEnum.RTL) {
      left.value =
        unref(gridster.gridsterElRef)!.scrollWidth -
        unref(originalClientX) +
        (e.clientX - unref(originalClientY)) / scale +
        unref(diffLeft)
    } else {
      left.value =
        unref(originalClientX) +
        (e.clientX - unref(originalClientX)) / scale +
        unref(offsetLeft) -
        unref(diffLeft)
    }

    top.value =
      unref(originalClientY) +
      (e.clientY - unref(originalClientY)) / scale +
      unref(offsetTop) -
      unref(diffTop)
  }

  function calculateItemPositionWithoutScale(e: Position) {
    if (gridster.$options.dirType === DirEnum.RTL) {
      left.value = unref(gridster.gridsterElRef)!.scrollWidth - e.clientX + unref(diffLeft)
    } else {
      left.value = e.clientX + unref(offsetLeft) - unref(diffLeft)
    }

    top.value = e.clientY + unref(offsetTop) - unref(diffTop)
  }

  function dragStop(e: MouseEvent) {
    e.stopPropagation()
    e.preventDefault()

    cancelScroll()
    cancelOnBlur?.()
    mousemove?.()
    mouseup?.()
    mouseleave?.()
    touchmove?.()
    touchend?.()
    touchcancel?.()

    removeClassByEl(gridsterItem.gridsterItemElRef, 'gridster-item-moving')

    gridster.dragInProgress.value = false
    gridster.updateGrid()
    path.value = []

    if (
      gridster.options.draggable &&
      gridster.options.draggable.stop
    ) {
      Promise.resolve(
        gridster.options.draggable.stop(
          toRaw(gridsterItem.item),
          toRaw(gridsterItem),
          e
        )
      ).then(makeDrag, cancelDrag)
    } else {
      makeDrag()
    }

    setTimeout(() => {
      if (gridster) {
        gridster.movingItem.value = null
        gridster.previewStyle(true)
      }
    });
  }

  function cancelDrag() {
    gridsterItem.$item.x = gridsterItem.item.x || 0
    gridsterItem.$item.y = gridsterItem.item.y || 0
    gridsterItem.setSize()

    if (unref(push)) {
      push.value?.restoreItems()
    }

    if (unref(swap)) {
      swap.value?.restoreSwapItem()
    }

    if (unref(push)) {
      push.value = null
    }

    if (unref(swap)) {
      push.value = null
    }
  }

  function makeDrag() {
    if (
      gridster.$options.draggable.dropOverItems &&
      gridster.options.draggable &&
      gridster.options.draggable.dropOverItemsCallback &&
      unref(collision) &&
      unref(collision) !== true &&
      (unref(collision) as GridsterItemComponentInterface).$item
    ) {
      gridster.options.draggable.dropOverItemsCallback(
        toRaw(gridsterItem.item),
        toRaw((unref(collision) as GridsterItemComponentInterface).item),
        gridster
      )
    }

    collision.value = false
    gridsterItem.setSize()

    gridsterItem.checkItemChanges(
      gridsterItem.$item,
      gridsterItem.item
    )

    if (unref(push)) {
      push.value?.setPushedItems()
    }

    if (unref(swap)) {
      swap.value?.setSwapItem()
    }

    if (unref(push)) {
      push.value = null
    }

    if (unref(swap)) {
      push.value = null
    }
  }

  function calculateItemPosition() {
    gridster.movingItem.value = gridsterItem.$item
    positionX.value = gridster.pixelsToPositionX(unref(left), Math.round)
    positionY.value = gridster.pixelsToPositionY(unref(top), Math.round)
    positionXBackup.value = gridsterItem.$item.x
    positionYBackUp.value = gridsterItem.$item.y
    gridsterItem.$item.x = unref(positionX)
    if (gridster.checkGridCollision(gridsterItem.$item)) {
      gridsterItem.$item.x = unref(positionXBackup)
    }
    gridsterItem.$item.y = unref(positionY)
    if (gridster.checkGridCollision(gridsterItem.$item)) {
      gridsterItem.$item.y = unref(positionYBackUp)
    }
    
    gridster.gridRenderer.setCellPosition(
      gridsterItem.gridsterItemElRef,
      unref(left),
      unref(top)
    )

    if (
      unref(positionXBackup) !== gridsterItem.$item.x ||
      unref(positionYBackUp) !== gridsterItem.$item.y
    ) {
      const lastPosition = at(unref(path), -1)
      let direction = ''

      const _push = unref(push)
      if (isNullOrUnDef(_push)) return

      if (lastPosition.x < gridsterItem.$item.x) {
        direction = _push.fromWest
      } else if (lastPosition.x > gridsterItem.$item.x) {
        direction = _push.fromEast
      } else if (lastPosition.y < gridsterItem.$item.y) {
        direction = _push.fromNorth
      } else if (lastPosition.y > gridsterItem.$item.y) {
        direction = _push.fromSouth
      }

      _push.pushItems(direction, gridster.$options.disablePushOnDrag)
      swap.value?.swapItems()
      collision.value = gridster.checkCollision(gridsterItem.$item)

      if (unref(collision)) {
        gridsterItem.$item.x = unref(positionXBackup)
        gridsterItem.$item.y = unref(positionYBackUp)

        if (
          gridster.$options.draggable.dropOverItems &&
          unref(collision) !== true &&
          (unref(collision) as GridsterItemComponentInterface).$item
        ) {
          gridster.movingItem.value = null
        }
      } else {
        path.value.push({
          x: gridsterItem.$item.x,
          y: gridsterItem.$item.y,
        })
      }
      _push.checkPushBack()
    } else {
      collision.value = false
    }
    gridster.previewStyle(true)
  }

  function toggle() {
    const enableDrag = gridsterItem.canBeDragged()
    if (!unref(enabled) && enableDrag) {
      enabled.value = !unref(enabled)
      mousedown = listen(gridsterItem.gridsterItemElRef, 'mousedown', dragStartDelay)
      touchstart = listen(gridsterItem.gridsterItemElRef, 'touchstart', dragStartDelay)
    } else if (unref(enabled) && !enableDrag) {
      enabled.value = !unref(enabled)
      mousedown?.()
      touchstart?.()
    }

  }

  function dragStartDelay(e: MouseEvent) {
    const target = e.target as HTMLElement

    if (target.classList.contains(GRIDSTER_ITEM_RESIZABLE_HANDLER_CLASS))
      return

    if (checkContentClassForEvent(gridster, e))
      return

    checkTouchEvent(e)

    if (!gridster.$options.draggable.delayStart) {
      dragStart(e)
      return
    }

    const timeout = setTimeout(() => {
      dragStart(e)
      cancelDrag()
    }, gridster.$options.draggable.delayStart);

    const cancelMouse = listen(document, 'mouseup', cancelDrag)
    const cancelMouseLeave = listen(document, 'mouseleave', cancelDrag)
    const cancelOnBlur = listen(window, 'blur', cancelDrag)
    const cancelTouchMove = listen(document, 'touchmove', cancelMove)
    const cancelTouchEnd = listen(document, 'touchend', cancelDrag)
    const cancelTouchCancel = listen(document, 'touchcancel', cancelDrag)

    function cancelMove(eventMouse: MouseEvent) {
      checkTouchEvent(eventMouse)

      if (
        Math.abs(eventMouse.clientX - e.clientX) > 9 ||
        Math.abs(eventMouse.clientY - e.clientY) > 9
      ) {
        cancelDrag()
      }
    }

    function cancelDrag() {
      clearTimeout(timeout)
      cancelOnBlur?.()
      cancelMouse?.()
      cancelMouseLeave?.()
      cancelTouchMove?.()
      cancelTouchEnd?.()
      cancelTouchCancel?.()
    }
  }

  function getDirections(e: MouseEvent) {
    const directions: Direction[] = []

    const { clientX, clientY } = e
    if (lastMouse.clientX === 0 && lastMouse.clientY === 0) {
      lastMouse.clientX = clientX
      lastMouse.clientY = clientY
    }

    if (lastMouse.clientY > clientY) {
      directions.push(Direction.UP)
    }

    if (lastMouse.clientY < clientY) {
      directions.push(Direction.DOWN)
    }

    if (lastMouse.clientX < clientX) {
      directions.push(Direction.RIGHT)
    }

    if (lastMouse.clientX > clientX) {
      directions.push(Direction.LEFT)
    }

    return directions
  }

  return {
    toggle,
    dragStart,
    destory
  }
}
