import type { Fn, Nullable } from '@wry-smile/utils'
import type { CSSProperties, Ref, ShallowRef } from 'vue'
import type { GridsterComponentInterface } from '..'
import type { GridsterComponentBase } from '@/Gridster/types/girdster'
import { isArray, isNullOrUnDef } from '@wry-smile/utils'
import { unref } from 'vue'

export function merge(obj1: Record<string, any>, obj2: Record<string, any>, properties: Record<string, any>) {
  for (const p in obj2) {
    if (obj2[p] !== void 0 && Object.prototype.hasOwnProperty.call(properties, p)) {
      if (typeof obj2[p] === 'object') {
        if (!(p in obj1))
          obj1[p] = {}
        obj1[p] = merge(obj1[p], obj2[p], properties[p])
      }
      else {
        obj1[p] = obj2[p]
      }
    }
  }

  return obj1
}

export function checkContentClassForEvent(gridster: GridsterComponentInterface, e: MouseEvent) {
  if (gridster.$options.draggable.ignoreContent) {
    if (
      checkDragHandleClass(
        e.target as HTMLElement,
        e.currentTarget as HTMLElement,
        gridster.$options.draggable.dragHandleClass!,
        gridster.$options.draggable.ignoreContentClass!,
      )
    ) {
      return true
    }
  }
  else {
    if (
      checkContentClass(
        e.target as HTMLElement,
        e.currentTarget as HTMLElement,
        gridster.$options.draggable.ignoreContentClass!,
      )
    ) {
      return true
    }
  }
  return false
}

export function checkDragHandleClass(
  target: HTMLElement,
  current: HTMLElement,
  dragHandleClass: string,
  ignoreContentClass: string,
): boolean {
  if (!target || target === current)
    return false

  if (target.hasAttribute('class')) {
    const classnames = target.getAttribute('class')!.split(' ')

    if (classnames?.indexOf(dragHandleClass) > -1)
      return true

    if (classnames.includes(ignoreContentClass))
      return false
  }

  return checkDragHandleClass(
    target.parentNode as HTMLElement,
    current,
    dragHandleClass,
    ignoreContentClass,
  )
}

export function checkContentClass(
  target: HTMLElement,
  current: HTMLElement,
  contentClass: string,
) {
  if (!target || target === current)
    return false

  if (
    target.hasAttribute('class')
    && target.getAttribute('class')!.split(' ').includes(contentClass)
  ) { return true }
  else {
    checkContentClass(
      target.parentNode as HTMLElement,
      current,
      contentClass,
    )
  }
}

export function checkContentClassForEmptyCellClickEvent(gridster: GridsterComponentBase, e: MouseEvent) {
  return (
    checkContentClass(
      e.target as HTMLElement,
      e.currentTarget as HTMLElement,
      gridster.$options.draggable.ignoreContentClass!,
    )
    || checkContentClass(
      e.target as HTMLElement,
      e.currentTarget as HTMLElement,
      gridster.$options.draggable.dragHandleClass!,
    )
  )
}

export function checkTouchEvent(event: any): void {
  if ((event as MouseEvent).clientX === undefined && (event as TouchEvent).touches) {
    if ((event as TouchEvent).touches && (event as TouchEvent).touches.length) {
      event.clientX = (event as TouchEvent).touches[0].clientX
      event.clientY = (event as TouchEvent).touches[0].clientY
    }
    else if ((event as TouchEvent).changedTouches && (event as TouchEvent).changedTouches.length) {
      event.clientX = (event as TouchEvent).changedTouches[0].clientX
      event.clientY = (event as TouchEvent).changedTouches[0].clientY
    }
  }
}

export function compareItems(a: Record<'x' | 'y', number>, b: Record<'x' | 'y', number>) {
  if (a.y > b.y)
    return -1
  else if (a.y < b.y)
    return 1
  else if (a.x > b.x)
    return -1
  else
    return 1
}

export function setStyleByEl(el: HTMLElement | Ref<Nullable<HTMLElement>>, properties: keyof CSSProperties, value: string | null) {
  if (unref(el))
    unref(el)?.style.setProperty(properties, value)
}

export function removeClassByEl(el: HTMLElement | Ref<Nullable<HTMLElement>>, removeClass: string | string[]) {
  if (unref(el)) {
    removeClass = isArray(removeClass) ? removeClass : [removeClass]
    unref(el)?.classList.remove(...removeClass)
  }
}

export function addClassByEl(el: HTMLElement | Ref<Nullable<HTMLElement>>, addClass: string | string[]) {
  if (unref(el)) {
    addClass = isArray(addClass) ? addClass : [addClass]
    unref(el)?.classList.add(...addClass)
  }
}

export function getNewArrayLength(length: number, overallSize: number, size: number) {
  const newLength = Math.max(length, Math.floor(overallSize / size))

  if (newLength < 0)
    return 0

  if (Number.isFinite(newLength))
    return Math.floor(newLength)

  return 0
}

/* istanbul ignore next */
function resizeHandler(entries: any[]) {
  for (const entry of entries) {
    const listeners = entry.target.__resizeListeners__ || []
    if (listeners.length) {
      listeners.forEach((fn: () => any) => {
        fn()
      })
    }
  }
}

/* istanbul ignore next */
export function addResizeListener(element: any, fn: () => any) {
  if (!element.__resizeListeners__) {
    element.__resizeListeners__ = []
    element.__ro__ = new ResizeObserver(resizeHandler)
    element.__ro__.observe(element)
  }
  element.__resizeListeners__.push(fn)
}

/* istanbul ignore next */
export function removeResizeListener(element: any, fn: () => any) {
  if (!element || !element.__resizeListeners__)
    return
  element.__resizeListeners__.splice(element.__resizeListeners__.indexOf(fn), 1)
  if (!element.__resizeListeners__.length)
    element.__ro__.disconnect()
}

export function listen<K extends keyof HTMLElementEventMap>(el: HTMLElement | Document | Window | Ref<Nullable<HTMLElement>>, eventType: K, callback: (event: any) => boolean | void, options?: boolean | AddEventListenerOptions) {
  if (unref(el)) {
    unref(el)!.addEventListener(eventType, callback, options)
    return () => unref(el)!.removeEventListener(eventType, callback)
  }
}

export function getBoundingClientRect(el: HTMLElement | Ref<HTMLElement> | ShallowRef<Nullable<HTMLElement>>) {
  return unref(el)?.getBoundingClientRect()
}

export function isHTMLEl(el: HTMLElement | Ref<Nullable<HTMLElement>>): el is HTMLElement {
  return !isNullOrUnDef(unref(el))
}

export function useTimeout(callback: TimerHandler, timer: number) {
  let timeout: Nullable<number> = setTimeout(callback, timer)
  return () => {
    clearTimeout(timeout!)
    timeout = null
  }
}

export function useDebounceFn(callback: (...rest: any[]) => any, wait: number) {
  let timeout: Nullable<Fn>
  return (...args: any[]) => {
    if (timeout)
      timeout()

    timeout = useTimeout(() => {
      callback(...args)
    }, wait)
  }
}
