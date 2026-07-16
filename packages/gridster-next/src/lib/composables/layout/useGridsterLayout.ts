import type { CommonGridStyle } from '../rendering/useGridsterRendererTypes'
import type { Gridster } from '../store/createGridsterStore'
import { getNewArrayLength } from './useGridsterDimensions'

export function useGridsterLayout(gridster: Gridster) {
  function calculateLayout(): void {
    if (gridster.modules.compact) {
      gridster.modules.compact.checkCompact()
    }

    gridster.setGridDimensions()
    const $options = gridster.config.$options()
    const { style, marginWidth, marginHeight } = getGridsterMarginStyle()
    if ($options.outerMargin) {
      gridster.curColWidth = (gridster.curWidth - marginWidth) / gridster.columns
      gridster.curRowHeight = ((gridster.curHeight - marginHeight) / gridster.rows) * $options.rowHeightRatio
    }
    else {
      gridster.curColWidth = (gridster.curWidth + $options.margin) / gridster.columns
      gridster.curRowHeight = ((gridster.curHeight + $options.margin) / gridster.rows) * $options.rowHeightRatio
    }
    gridster.modules.gridRenderer.updateGridster()

    if ($options.setGridSize) {
      gridster.render.addClass('gridSize')
      if (!gridster.mobile) {
        style.width = `${gridster.columns * gridster.curColWidth + $options.margin}px`
        style.height = `${gridster.rows * gridster.curRowHeight + $options.margin}px`
        gridster.render.setStyle('width', `${gridster.columns * gridster.curColWidth + $options.margin}px`)
        gridster.render.setStyle('height', `${gridster.rows * gridster.curRowHeight + $options.margin}px`)
      }
    }
    else {
      style.width = ''
      style.height = ''
      gridster.render.removeClass('gridSize')
      gridster.render.setStyle('width', '')
      gridster.render.setStyle('height', '')
    }
    gridster.render.setStyles(style)
    updateGrid()

    for (let i = gridster.runtime.grid.length - 1; i >= 0; i--) {
      const widget = gridster.runtime.grid[i]
      widget.setSize()
      widget.drag.toggle()
      widget.resize.toggle()
    }

    gridster.modules.scheduler.resize$.next()
  }

  function updateGrid(): void {
    const $options = gridster.config.$options()
    gridster.render.setStyles(getGridsterMarginStyle().style)
    if ($options.displayGrid === 'always' && !gridster.mobile) {
      gridster.render.addClass('display-grid')
    }
    else if ($options.displayGrid === 'onDrag&Resize' && gridster.dragInProgress) {
      gridster.render.addClass('display-grid')
    }
    else if ($options.displayGrid === 'none' || !gridster.dragInProgress || gridster.mobile) {
      gridster.render.removeClass('display-grid')
    }
    gridster.setGridDimensions()
    gridster.gridColumns.length = getNewArrayLength(gridster.columns, gridster.curWidth, gridster.curColWidth)
    gridster.gridRows.length = getNewArrayLength(gridster.rows, gridster.curHeight, gridster.curRowHeight)
    gridster.syncLayoutState()
    resetHiddenFitScroll(gridster)
    gridster.notifyGridChange()
  }

  function getGridsterMarginStyle(): { style: CommonGridStyle, marginWidth: number, marginHeight: number } {
    const $options = gridster.config.$options()
    const style: CommonGridStyle = {}

    if (!$options.outerMargin) {
      style['padding-left'] = '0px'
      style['padding-right'] = '0px'
      style['padding-top'] = '0px'
      style['padding-bottom'] = '0px'
      return {
        style,
        marginWidth: 0,
        marginHeight: 0,
      }
    }

    const left = $options.outerMarginLeft !== null ? $options.outerMarginLeft : $options.margin
    const right = $options.outerMarginRight !== null ? $options.outerMarginRight : $options.margin
    const top = $options.outerMarginTop !== null ? $options.outerMarginTop : $options.margin
    const bottom = $options.outerMarginBottom !== null ? $options.outerMarginBottom : $options.margin

    style['padding-left'] = `${left}px`
    style['padding-right'] = `${right}px`
    style['padding-top'] = `${top}px`
    style['padding-bottom'] = `${bottom}px`

    return {
      style,
      marginWidth: -$options.margin + left + right,
      marginHeight: -$options.margin + top + bottom,
    }
  }

  return {
    calculateLayout,
    updateGrid,
    getGridsterMarginStyle,
  }
}

export type GridsterLayout = ReturnType<typeof useGridsterLayout>

export function resetHiddenFitScroll(gridster: Gridster): void {
  const $options = gridster.config.$options()
  if ($options.gridType !== 'fit' || gridster.mobile || gridster.dragInProgress) {
    return
  }

  gridster.el.scrollLeft = 0
  gridster.el.scrollTop = 0
}
