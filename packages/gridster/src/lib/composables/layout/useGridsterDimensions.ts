import type { Gridster } from '../store/createGridsterStore'
import { GridType } from '../../config/gridsterConfig'

export function getNewArrayLength(length: number, overallSize: number, size: number): number {
  const newLength = Math.max(length, Math.floor(overallSize / size))

  if (newLength < 0) {
    return 0
  }

  if (Number.isFinite(newLength)) {
    return Math.floor(newLength)
  }

  return 0
}

export function useGridsterDimensions(gridster: Gridster) {
  function checkIfToResize(): boolean {
    const clientWidth = gridster.el.clientWidth
    const offsetWidth = gridster.el.offsetWidth
    const scrollWidth = gridster.el.scrollWidth
    const clientHeight = gridster.el.clientHeight
    const offsetHeight = gridster.el.offsetHeight
    const scrollHeight = gridster.el.scrollHeight
    const verticalScrollPresent = clientWidth < offsetWidth && scrollHeight > offsetHeight && scrollHeight - offsetHeight < offsetWidth - clientWidth
    const horizontalScrollPresent
      = clientHeight < offsetHeight && scrollWidth > offsetWidth && scrollWidth - offsetWidth < offsetHeight - clientHeight
    if (verticalScrollPresent) {
      return false
    }
    return !horizontalScrollPresent
  }

  function checkIfMobile(): boolean {
    const $options = gridster.config.$options()
    if ($options.useBodyForBreakpoint) {
      return $options.mobileBreakpoint > document.body.clientWidth
    }
    else {
      return $options.mobileBreakpoint > gridster.curWidth
    }
  }

  function setGridSize(): void {
    const el = gridster.el
    let width: number
    let height: number
    const $options = gridster.config.$options()
    if ($options.setGridSize || ($options.gridType === GridType.Fit && !gridster.mobile)) {
      width = el.offsetWidth
      height = el.offsetHeight
    }
    else {
      width = el.clientWidth
      height = el.clientHeight
    }
    gridster.curWidth = width
    gridster.curHeight = height
  }

  function setGridDimensions(): void {
    setGridSize()
    if (!gridster.mobile && checkIfMobile()) {
      gridster.mobile = !gridster.mobile
      gridster.render.addClass('mobile')
    }
    else if (gridster.mobile && !checkIfMobile()) {
      gridster.mobile = !gridster.mobile
      gridster.render.removeClass('mobile')
    }
    const $options = gridster.config.$options()
    let rows = $options.minRows
    let columns = $options.minCols

    for (let i = gridster.runtime.grid.length - 1; i >= 0; i--) {
      const widget = gridster.runtime.grid[i]
      if (!widget.notPlaced) {
        const $item = widget.$item()
        rows = Math.max(rows, $item.y + $item.rows)
        columns = Math.max(columns, $item.x + $item.cols)
      }
    }
    rows += $options.addEmptyRowsCount
    if (gridster.columns !== columns || gridster.rows !== rows) {
      gridster.columns = columns
      gridster.rows = rows
      gridster.config.options().gridSizeChangedCallback?.(gridster)
      gridster.events.hooks.gridSizeChanged.trigger({ gridster })
    }
    syncLayoutState()
  }

  function syncLayoutState(): void {
    const nextState = {
      columnsLength: gridster.gridColumns.length,
      rowsLength: gridster.gridRows.length,
      mobile: gridster.mobile,
      dragInProgress: gridster.dragInProgress,
    }
    const currentState = gridster.layoutState.value
    if (
      currentState.columnsLength === nextState.columnsLength
      && currentState.rowsLength === nextState.rowsLength
      && currentState.mobile === nextState.mobile
      && currentState.dragInProgress === nextState.dragInProgress
    ) {
      return
    }
    gridster.layoutState.value = nextState
  }

  return {
    checkIfToResize,
    checkIfMobile,
    setGridSize,
    setGridDimensions,
    syncLayoutState,
    getNewArrayLength,
  }
}

export type GridsterDimensions = ReturnType<typeof useGridsterDimensions>
