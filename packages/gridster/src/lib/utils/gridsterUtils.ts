import type { Gridster } from '../composables/store/createGridsterStore'

export function merge(obj1: any, obj2: any, properties: any): any {
  for (const p in obj2) {
    if (obj2[p] !== void 0 && Object.hasOwn(properties, p)) {
      if (typeof obj2[p] === 'object') {
        if (!(p in obj1)) {
          obj1[p] = {}
        }
        obj1[p] = merge(obj1[p], obj2[p], properties[p])
      }
      else {
        obj1[p] = obj2[p]
      }
    }
  }

  return obj1
}

export function checkTouchEvent(e: any): void {
  if (e.clientX === undefined && e.touches) {
    if (e.touches && e.touches.length) {
      e.clientX = e.touches[0].clientX
      e.clientY = e.touches[0].clientY
    }
    else if (e.changedTouches && e.changedTouches.length) {
      e.clientX = e.changedTouches[0].clientX
      e.clientY = e.changedTouches[0].clientY
    }
  }
}

export function checkContentClassForEvent(gridster: Gridster, e: MouseEvent): boolean {
  const $options = gridster.config.$options()
  if ($options.draggable.ignoreContent) {
    if (
      !checkDragHandleClass(
        e.target as HTMLElement,
        e.currentTarget as HTMLElement,
        $options.draggable.dragHandleClass,
        $options.draggable.ignoreContentClass,
      )
    ) {
      return true
    }
  }
  else {
    if (checkContentClass(e.target as HTMLElement, e.currentTarget as HTMLElement, $options.draggable.ignoreContentClass)) {
      return true
    }
  }
  return false
}

export function checkContentClassForEmptyCellClickEvent(gridster: Gridster, e: MouseEvent): boolean {
  const $options = gridster.config.$options()
  return (
    checkContentClass(e.target as HTMLElement, e.currentTarget as HTMLElement, $options.draggable.ignoreContentClass)
    || checkContentClass(e.target as HTMLElement, e.currentTarget as HTMLElement, $options.draggable.dragHandleClass)
  )
}

export function checkDragHandleClass(target: HTMLElement, current: HTMLElement, dragHandleClass: string, ignoreContentClass: string): boolean {
  if (!target || target === current) {
    return false
  }
  if (target.hasAttribute('class')) {
    const classnames = target.getAttribute('class')!.split(' ')
    if (classnames.includes(dragHandleClass)) {
      return true
    }
    if (classnames.includes(ignoreContentClass)) {
      return false
    }
  }
  return checkDragHandleClass(target.parentNode as HTMLElement, current, dragHandleClass, ignoreContentClass)
}

export function checkContentClass(target: HTMLElement, current: HTMLElement, contentClass: string): boolean {
  if (!target || target === current) {
    return false
  }
  if (target.hasAttribute('class') && target.getAttribute('class')!.split(' ').includes(contentClass)) {
    return true
  }
  else {
    return checkContentClass(target.parentNode as HTMLElement, current, contentClass)
  }
}

export function compareItems(a: { x: number, y: number }, b: { x: number, y: number }): number {
  if (a.y > b.y) {
    return -1
  }
  else if (a.y < b.y) {
    return 1
  }
  else if (a.x > b.x) {
    return -1
  }
  else {
    return 1
  }
}
