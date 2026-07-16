import type { GridsterRender } from '../../adapters/vueRenderer'
import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterRendererState } from '../store/createGridsterState'
import type { CommonGridStyle, GridColumnCachedStyle, GridRowCachedStyle } from './useGridsterRendererTypes'
import { DirTypes, GridType } from '../../config/gridsterConfig'

export function useGridsterRenderer(gridster: GridsterRendererState) {
  const lastGridColumnStyles: Record<number, GridColumnCachedStyle> = {}
  const lastGridRowStyles: Record<number, GridRowCachedStyle> = {}

  function updateItem(render: GridsterRender, item: GridsterItemConfig, hidden = false): void {
    render.setStyles(getItemStyle(item, hidden))
  }

  function getItemStyle(item: GridsterItemConfig, hidden = false): CommonGridStyle {
    const $options = gridster.config.$options()
    if (gridster.mobile) {
      const style: CommonGridStyle = {
        'display': hidden ? '' : 'block',
        ...getClearedCellPositionStyle(),
        'margin-bottom': `${$options.margin}px`,
      }
      if ($options.keepFixedHeightInMobile) {
        style.height = `${(item.rows - 1) * $options.margin + item.rows * $options.fixedRowHeight}px`
      }
      else {
        style.height = `${(item.rows * gridster.curWidth) / item.cols}px`
      }
      if ($options.keepFixedWidthInMobile) {
        style.width = `${$options.fixedColWidth}px`
      }
      else {
        style.width = ''
      }
      style[$options.dirType === DirTypes.LTR ? 'margin-right' : 'margin-left'] = ''
      return style
    }

    const x = Math.round(gridster.curColWidth * item.x)
    const y = Math.round(gridster.curRowHeight * item.y)
    const width = gridster.curColWidth * item.cols - $options.margin
    const height = gridster.curRowHeight * item.rows - $options.margin
    const style: CommonGridStyle = {
      display: hidden ? '' : 'block',
      ...getCellPositionStyle(x, y),
      width: `${width}px`,
      height: `${height}px`,
    }
    let marginBottom: string | null = null
    let marginRight: string | null = null
    if ($options.outerMargin) {
      if (gridster.rows === item.rows + item.y) {
        marginBottom = `${$options.outerMarginBottom !== null ? $options.outerMarginBottom : $options.margin}px`
      }
      if (gridster.columns === item.cols + item.x) {
        marginRight = `${$options.outerMarginRight !== null ? $options.outerMarginRight : $options.margin}px`
      }
    }

    style['margin-bottom'] = marginBottom ?? ''
    style[$options.dirType === DirTypes.LTR ? 'margin-right' : 'margin-left'] = marginRight ?? ''
    return style
  }

  function updateGridster(): void {
    const $options = gridster.config.$options()
    let addClass = ''
    let removeClass1 = ''
    let removeClass2 = ''
    let removeClass3 = ''
    if ($options.gridType === GridType.Fit) {
      addClass = GridType.Fit
      removeClass1 = GridType.ScrollVertical
      removeClass2 = GridType.ScrollHorizontal
      removeClass3 = GridType.Fixed
    }
    else if ($options.gridType === GridType.ScrollVertical) {
      gridster.curRowHeight = gridster.curColWidth * $options.rowHeightRatio
      addClass = GridType.ScrollVertical
      removeClass1 = GridType.Fit
      removeClass2 = GridType.ScrollHorizontal
      removeClass3 = GridType.Fixed
    }
    else if ($options.gridType === GridType.ScrollHorizontal) {
      const widthRatio = $options.rowHeightRatio
      const calWidthRatio = widthRatio >= 1 ? widthRatio : widthRatio + 1
      gridster.curColWidth = gridster.curRowHeight * calWidthRatio
      addClass = GridType.ScrollHorizontal
      removeClass1 = GridType.Fit
      removeClass2 = GridType.ScrollVertical
      removeClass3 = GridType.Fixed
    }
    else if ($options.gridType === GridType.Fixed) {
      gridster.curColWidth = $options.fixedColWidth + ($options.ignoreMarginInRow ? 0 : $options.margin)
      gridster.curRowHeight = $options.fixedRowHeight + ($options.ignoreMarginInRow ? 0 : $options.margin)
      addClass = GridType.Fixed
      removeClass1 = GridType.Fit
      removeClass2 = GridType.ScrollVertical
      removeClass3 = GridType.ScrollHorizontal
    }
    else if ($options.gridType === GridType.VerticalFixed) {
      gridster.curRowHeight = $options.fixedRowHeight + ($options.ignoreMarginInRow ? 0 : $options.margin)
      addClass = GridType.ScrollVertical
      removeClass1 = GridType.Fit
      removeClass2 = GridType.ScrollHorizontal
      removeClass3 = GridType.Fixed
    }
    else if ($options.gridType === GridType.HorizontalFixed) {
      gridster.curColWidth = $options.fixedColWidth + ($options.ignoreMarginInRow ? 0 : $options.margin)
      addClass = GridType.ScrollHorizontal
      removeClass1 = GridType.Fit
      removeClass2 = GridType.ScrollVertical
      removeClass3 = GridType.Fixed
    }

    if (gridster.mobile || ($options.setGridSize && $options.gridType !== GridType.Fit)) {
      gridster.render.removeClass(addClass)
    }
    else {
      gridster.render.addClass(addClass)
    }
    gridster.render.toggleClass(
      GridType.VerticalFixed,
      $options.gridType === GridType.VerticalFixed && !gridster.mobile && !$options.setGridSize,
    )
    gridster.render.toggleClass(
      GridType.HorizontalFixed,
      $options.gridType === GridType.HorizontalFixed && !gridster.mobile && !$options.setGridSize,
    )
    gridster.render.removeClass(removeClass1)
    gridster.render.removeClass(removeClass2)
    gridster.render.removeClass(removeClass3)
  }

  function getGridColumnStyle(i: number): CommonGridStyle {
    const $options = gridster.config.$options()
    const margin = $options.margin
    const newPos: GridColumnCachedStyle = {
      dirType: $options.dirType,
      left: gridster.curColWidth * i,
      leftMargin: getLeftMargin(),
      useTransformPositioning: $options.useTransformPositioning,
      width: gridster.curColWidth - margin,
      height: gridster.gridRows.length * gridster.curRowHeight - margin,
      style: {},
    }
    newPos.style = {
      ...getLeftPosition(newPos.left),
      width: `${newPos.width}px`,
      height: `${newPos.height}px`,
    }

    const last = lastGridColumnStyles[i]
    if (
      last
      && last.dirType === newPos.dirType
      && last.left === newPos.left
      && last.leftMargin === newPos.leftMargin
      && last.useTransformPositioning === newPos.useTransformPositioning
      && last.width === newPos.width
      && last.height === newPos.height
    ) {
      return last.style
    }

    lastGridColumnStyles[i] = newPos
    return newPos.style
  }

  function getGridRowStyle(i: number): CommonGridStyle {
    const $options = gridster.config.$options()
    const margin = $options.margin
    const newPos: GridRowCachedStyle = {
      top: gridster.curRowHeight * i,
      topMargin: getTopMargin(),
      useTransformPositioning: $options.useTransformPositioning,
      width: gridster.gridColumns.length * gridster.curColWidth + margin,
      height: gridster.curRowHeight - margin,
      style: {},
    }
    newPos.style = {
      ...getTopPosition(newPos.top),
      width: `${newPos.width}px`,
      height: `${newPos.height}px`,
    }

    const last = lastGridRowStyles[i]
    if (
      last
      && last.top === newPos.top
      && last.topMargin === newPos.topMargin
      && last.useTransformPositioning === newPos.useTransformPositioning
      && last.width === newPos.width
      && last.height === newPos.height
    ) {
      return last.style
    }

    lastGridRowStyles[i] = newPos
    return newPos.style
  }

  function getLeftPosition(d: number): { left: string } | { left: string, transform: string } {
    const $options = gridster.config.$options()
    const dPosition = $options.dirType === DirTypes.RTL ? -d : d
    if ($options.useTransformPositioning) {
      return {
        left: `${getLeftMargin()}px`,
        transform: `translateX(${dPosition}px)`,
      }
    }
    else {
      return {
        left: `${getLeftMargin() + dPosition}px`,
      }
    }
  }

  function getTopPosition(d: number): { top: string } | { top: string, transform: string } {
    if (gridster.config.$options().useTransformPositioning) {
      return {
        top: `${getTopMargin()}px`,
        transform: `translateY(${d}px)`,
      }
    }
    else {
      return {
        top: `${getTopMargin() + d}px`,
      }
    }
  }

  function getClearedCellPositionStyle(): CommonGridStyle {
    if (gridster.config.$options().useTransformPositioning) {
      return { top: '', left: '', transform: '' }
    }
    else {
      return { top: '', left: '' }
    }
  }

  function clearCellPosition(render: GridsterRender): void {
    render.setStyles(getClearedCellPositionStyle())
  }

  function getCellPositionStyle(x: number, y: number): CommonGridStyle {
    const $options = gridster.config.$options()
    const xPosition = $options.dirType === DirTypes.RTL ? -x : x
    if ($options.useTransformPositioning) {
      return {
        left: `${getLeftMargin()}px`,
        top: `${getTopMargin()}px`,
        transform: `translate3d(${xPosition}px, ${y}px, 0)`,
      }
    }
    else {
      return {
        left: `${getLeftMargin() + xPosition}px`,
        top: `${getTopMargin() + y}px`,
      }
    }
  }

  function setCellPosition(render: GridsterRender, x: number, y: number): void {
    render.setStyles(getCellPositionStyle(x, y))
  }

  function getLeftMargin(): number {
    const $options = gridster.config.$options()
    if ($options.outerMargin) {
      if ($options.outerMarginLeft !== null) {
        return $options.outerMarginLeft
      }
      else {
        return $options.margin
      }
    }
    else {
      return 0
    }
  }

  function getTopMargin(): number {
    const $options = gridster.config.$options()
    if ($options.outerMargin) {
      if ($options.outerMarginTop !== null) {
        return $options.outerMarginTop
      }
      else {
        return $options.margin
      }
    }
    else {
      return 0
    }
  }

  return {
    updateItem,
    getItemStyle,
    updateGridster,
    getGridColumnStyle,
    getGridRowStyle,
    getLeftPosition,
    getTopPosition,
    getClearedCellPositionStyle,
    clearCellPosition,
    getCellPositionStyle,
    setCellPosition,
    getLeftMargin,
    getTopMargin,
  }
}

export type GridsterRenderer = ReturnType<typeof useGridsterRenderer>
