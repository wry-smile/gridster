import type { GridsterComponentInterface } from '@/Gridster/types/girdster'
import type { GridsterResizeEventType } from '@/Gridster/types/resizeEvent'
import { unref } from 'vue'
import { isHTMLEl } from '@/utils'

export type Position = Pick<MouseEvent, 'clientX' | 'clientY'>
export type CalculatePosition = (position: Position) => void

let scrollSensitivity: number
let scrollSpeed: number
const intervalDuration = 50
let gridsterElement: HTMLElement | null
let resizeEvent: boolean | undefined
let resizeEventType: GridsterResizeEventType | undefined
let intervalE: number | null = null
let intervalW: number | null = null
let intervalN: number | null = null
let intervalS: number | null = null

export function useScroll(
  gridster: GridsterComponentInterface,
  left: number,
  top: number,
  width: number,
  height: number,
  event: MouseEvent,
  lastMouse: Position,
  calculateItemPosition: CalculatePosition,
  resize?: boolean,
  resizeEventScrollType?: GridsterResizeEventType,
) {
  if (!isHTMLEl(gridster.gridsterElRef))
    return

  const _$options = unref(gridster.$options)

  scrollSensitivity = _$options.scrollSensitivity
  scrollSpeed = _$options.scrollSpeed
  gridsterElement = unref(gridster.gridsterElRef)!
  resizeEvent = resize
  resizeEventType = resizeEventScrollType

  const { offsetWidth, offsetHeight, scrollLeft: offsetLeft, scrollTop: offsetTop } = gridsterElement
  const elemTopOffset = top - offsetTop
  const elemBottomOffset = offsetHeight + offsetTop - top - height

  const { clientX, clientY } = event

  if (!_$options.disableScrollVertical) {
    if (lastMouse.clientY < clientY && elemBottomOffset < scrollSensitivity) {
      cancelN()

      if ((resizeEvent && resizeEventType && !resizeEventType.south) || intervalS)
        return

      intervalS = startVertical(1, calculateItemPosition, lastMouse)
    }
    else if (
      lastMouse.clientY > clientY
      && offsetTop > 0
      && elemTopOffset < scrollSensitivity
    ) {
      cancelS()

      if ((resizeEvent && resizeEventType && !resizeEventType.north) || intervalN)
        return

      intervalN = startVertical(-1, calculateItemPosition, lastMouse)
    }
    else if (lastMouse.clientY !== clientY) {
      cancelVertical()
    }
  }

  const elemRightOffset = offsetLeft + offsetWidth - left - width
  const elemLeftOffset = left - offsetLeft

  if (!_$options.disableScrollHorizontal) {
    if (lastMouse.clientX < clientX && elemRightOffset <= scrollSensitivity) {
      cancelW()
      if (
        (resizeEvent && resizeEventType && !resizeEventType.east)
        || intervalE
      ) {
        return
      }

      intervalE = startHorizontal(1, calculateItemPosition, lastMouse)
    }
    else if (
      lastMouse.clientX > clientX
      && offsetLeft > 0
      && elemLeftOffset < scrollSensitivity
    ) {
      cancelE()
      if (
        (resizeEvent && resizeEventType && !resizeEventType.west)
        || intervalW
      ) {
        return
      }

      intervalW = startHorizontal(-1, calculateItemPosition, lastMouse)
    }
    else if (lastMouse.clientX !== clientX) {
      cancelHorizontal()
    }
  }
}

function startVertical(sign: number, calculateItemPosition: CalculatePosition, lastMouse: Position) {
  let clientY = lastMouse.clientY

  return setInterval(() => {
    if (!gridsterElement || (sign === -1 && gridsterElement.scrollTop - scrollSpeed < 0))
      cancelVertical()

    gridsterElement!.scrollTop += sign * scrollSpeed
    clientY += sign * scrollSpeed
    calculateItemPosition({ clientX: lastMouse.clientX, clientY })
  }, intervalDuration)
}

function startHorizontal(sign: number, calculateItemPosition: CalculatePosition, lastMouse: Position) {
  let clientX = lastMouse.clientX

  return setInterval(() => {
    if (
      !gridsterElement
      || (sign === -1 && gridsterElement.scrollLeft - scrollSpeed < 0)) {
      cancelHorizontal()
    }

    gridsterElement!.scrollLeft += sign * scrollSpeed
    clientX += sign * scrollSpeed
    calculateItemPosition({ clientX, clientY: lastMouse.clientY })
  }, intervalDuration)
}

export function cancelScroll(): void {
  cancelHorizontal()
  cancelVertical()
  gridsterElement = null
}

function cancelHorizontal() {
  cancelE()
  cancelW()
}

function cancelVertical() {
  cancelN()
  cancelS()
}

function cancelE() {
  if (intervalE) {
    clearInterval(intervalE)
    intervalE = null
  }
}

function cancelW() {
  if (intervalW) {
    clearInterval(intervalW)
    intervalW = null
  }
}

function cancelS() {
  if (intervalS) {
    clearInterval(intervalS)
    intervalS = null
  }
}

function cancelN() {
  if (intervalN) {
    clearInterval(intervalN)
    intervalN = null
  }
}
