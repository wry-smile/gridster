import type { Gridster } from '../store/createGridsterStore'
import { GridType } from '../../config/gridsterConfig'

export interface GridsterSubject {
  next: () => void
}

export function useGridsterScheduler(gridster: Gridster) {
  let resizeTimer: ReturnType<typeof setTimeout> | null = null
  let layoutPending = false
  let destroyed = false

  function activate(): void {
    destroyed = false
  }

  function destroy(): void {
    destroyed = true
    layoutPending = false
    if (resizeTimer) {
      clearTimeout(resizeTimer)
      resizeTimer = null
    }
  }

  function isDestroyed(): boolean {
    return destroyed
  }

  function setDestroyed(value: boolean): void {
    if (value) {
      destroy()
    }
    else {
      activate()
    }
  }

  function scheduleLayout(): void {
    if (destroyed || layoutPending) {
      return
    }
    layoutPending = true
    Promise.resolve().then(() => {
      if (destroyed) {
        return
      }
      layoutPending = false
      gridster.calculateLayout()
    })
  }

  function scheduleResizeCheck(): void {
    if (destroyed) {
      return
    }
    if (resizeTimer) {
      clearTimeout(resizeTimer)
    }
    resizeTimer = setTimeout(() => {
      if (destroyed) {
        return
      }
      resizeTimer = null
      let height: number
      let width: number
      if (gridster.config.$options().gridType === GridType.Fit && !gridster.mobile) {
        width = gridster.el.offsetWidth
        height = gridster.el.offsetHeight
      }
      else {
        width = gridster.el.clientWidth
        height = gridster.el.clientHeight
      }
      if ((width !== gridster.curWidth || height !== gridster.curHeight) && gridster.checkIfToResize()) {
        gridster.onResize()
      }
    }, 100)
  }

  return {
    calculateLayout$: {
      next: scheduleLayout,
    } satisfies GridsterSubject,
    resize$: {
      next: scheduleResizeCheck,
    } satisfies GridsterSubject,
    activate,
    destroy,
    isDestroyed,
    setDestroyed,
    scheduleLayout,
    scheduleResizeCheck,
  }
}

export type GridsterScheduler = ReturnType<typeof useGridsterScheduler>
