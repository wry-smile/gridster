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
    const style: CommonGridStyle = {}
    if ($options.outerMargin) {
      let marginWidth = -$options.margin
      if ($options.outerMarginLeft !== null) {
        marginWidth += $options.outerMarginLeft
        style['padding-left'] = `${$options.outerMarginLeft}px`
        gridster.render.setStyle('padding-left', `${$options.outerMarginLeft}px`)
      }
      else {
        marginWidth += $options.margin
        style['padding-left'] = `${$options.margin}px`
        gridster.render.setStyle('padding-left', `${$options.margin}px`)
      }
      if ($options.outerMarginRight !== null) {
        marginWidth += $options.outerMarginRight
        style['padding-right'] = `${$options.outerMarginRight}px`
        gridster.render.setStyle('padding-right', `${$options.outerMarginRight}px`)
      }
      else {
        marginWidth += $options.margin
        style['padding-right'] = `${$options.margin}px`
        gridster.render.setStyle('padding-right', `${$options.margin}px`)
      }
      gridster.curColWidth = (gridster.curWidth - marginWidth) / gridster.columns
      let marginHeight = -$options.margin
      if ($options.outerMarginTop !== null) {
        marginHeight += $options.outerMarginTop
        style['padding-top'] = `${$options.outerMarginTop}px`
        gridster.render.setStyle('padding-top', `${$options.outerMarginTop}px`)
      }
      else {
        marginHeight += $options.margin
        style['padding-top'] = `${$options.margin}px`
        gridster.render.setStyle('padding-top', `${$options.margin}px`)
      }
      if ($options.outerMarginBottom !== null) {
        marginHeight += $options.outerMarginBottom
        style['padding-bottom'] = `${$options.outerMarginBottom}px`
        gridster.render.setStyle('padding-bottom', `${$options.outerMarginBottom}px`)
      }
      else {
        marginHeight += $options.margin
        style['padding-bottom'] = `${$options.margin}px`
        gridster.render.setStyle('padding-bottom', `${$options.margin}px`)
      }
      gridster.curRowHeight = ((gridster.curHeight - marginHeight) / gridster.rows) * $options.rowHeightRatio
    }
    else {
      gridster.curColWidth = (gridster.curWidth + $options.margin) / gridster.columns
      gridster.curRowHeight = ((gridster.curHeight + $options.margin) / gridster.rows) * $options.rowHeightRatio
      style['padding-left'] = '0px'
      style['padding-right'] = '0px'
      style['padding-top'] = '0px'
      style['padding-bottom'] = '0px'
      gridster.render.setStyle('padding-left', '0px')
      gridster.render.setStyle('padding-right', '0px')
      gridster.render.setStyle('padding-top', '0px')
      gridster.render.setStyle('padding-bottom', '0px')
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
    gridster.notifyGridChange()
  }

  return {
    calculateLayout,
    updateGrid,
  }
}

export type GridsterLayout = ReturnType<typeof useGridsterLayout>
