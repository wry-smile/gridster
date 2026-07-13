import type { GridsterDomRenderer } from '../adapters/domRenderer'
import type { Gridster } from './gridster'
import type { GridsterItemConfig } from './gridsterItemConfig'
import type { CommonGridStyle, GridColumnCachedStyle, GridRowCachedStyle } from './gridsterRendererTypes'
import { DirTypes, GridType } from './gridsterConfig'

export class GridsterRenderer {
  private lastGridColumnStyles: Record<number, GridColumnCachedStyle> = {}
  private lastGridRowStyles: Record<number, GridRowCachedStyle> = {}

  constructor(private gridster: Gridster) {}

  updateItem(el: Element, item: GridsterItemConfig, renderer: GridsterDomRenderer): void {
    const $options = this.gridster.$options()
    if (this.gridster.mobile) {
      this.clearCellPosition(renderer, el)
      if ($options.keepFixedHeightInMobile) {
        renderer.setStyle(el, 'height', `${(item.rows - 1) * $options.margin + item.rows * $options.fixedRowHeight}px`)
      }
      else {
        renderer.setStyle(el, 'height', `${(item.rows * this.gridster.curWidth) / item.cols}px`)
      }
      if ($options.keepFixedWidthInMobile) {
        renderer.setStyle(el, 'width', `${$options.fixedColWidth}px`)
      }
      else {
        renderer.setStyle(el, 'width', '')
      }

      renderer.setStyle(el, 'margin-bottom', `${$options.margin}px`)
      renderer.setStyle(el, DirTypes.LTR ? 'margin-right' : 'margin-left', '')
    }
    else {
      const x = Math.round(this.gridster.curColWidth * item.x)
      const y = Math.round(this.gridster.curRowHeight * item.y)
      const width = this.gridster.curColWidth * item.cols - $options.margin
      const height = this.gridster.curRowHeight * item.rows - $options.margin
      this.setCellPosition(renderer, el, x, y)
      renderer.setStyle(el, 'width', `${width}px`)
      renderer.setStyle(el, 'height', `${height}px`)
      let marginBottom: string | null = null
      let marginRight: string | null = null
      if ($options.outerMargin) {
        if (this.gridster.rows === item.rows + item.y) {
          marginBottom = `${$options.outerMarginBottom !== null ? $options.outerMarginBottom : $options.margin}px`
        }
        if (this.gridster.columns === item.cols + item.x) {
          marginRight = `${$options.outerMarginBottom !== null ? $options.outerMarginRight : $options.margin}px`
        }
      }

      renderer.setStyle(el, 'margin-bottom', marginBottom)
      renderer.setStyle(el, $options.dirType === DirTypes.LTR ? 'margin-right' : 'margin-left', marginRight)
    }
  }

  updateGridster(): void {
    const $options = this.gridster.$options()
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
      this.gridster.curRowHeight = this.gridster.curColWidth * $options.rowHeightRatio
      addClass = GridType.ScrollVertical
      removeClass1 = GridType.Fit
      removeClass2 = GridType.ScrollHorizontal
      removeClass3 = GridType.Fixed
    }
    else if ($options.gridType === GridType.ScrollHorizontal) {
      const widthRatio = $options.rowHeightRatio
      const calWidthRatio = widthRatio >= 1 ? widthRatio : widthRatio + 1
      this.gridster.curColWidth = this.gridster.curRowHeight * calWidthRatio
      addClass = GridType.ScrollHorizontal
      removeClass1 = GridType.Fit
      removeClass2 = GridType.ScrollVertical
      removeClass3 = GridType.Fixed
    }
    else if ($options.gridType === GridType.Fixed) {
      this.gridster.curColWidth = $options.fixedColWidth + ($options.ignoreMarginInRow ? 0 : $options.margin)
      this.gridster.curRowHeight = $options.fixedRowHeight + ($options.ignoreMarginInRow ? 0 : $options.margin)
      addClass = GridType.Fixed
      removeClass1 = GridType.Fit
      removeClass2 = GridType.ScrollVertical
      removeClass3 = GridType.ScrollHorizontal
    }
    else if ($options.gridType === GridType.VerticalFixed) {
      this.gridster.curRowHeight = $options.fixedRowHeight + ($options.ignoreMarginInRow ? 0 : $options.margin)
      addClass = GridType.ScrollVertical
      removeClass1 = GridType.Fit
      removeClass2 = GridType.ScrollHorizontal
      removeClass3 = GridType.Fixed
    }
    else if ($options.gridType === GridType.HorizontalFixed) {
      this.gridster.curColWidth = $options.fixedColWidth + ($options.ignoreMarginInRow ? 0 : $options.margin)
      addClass = GridType.ScrollHorizontal
      removeClass1 = GridType.Fit
      removeClass2 = GridType.ScrollVertical
      removeClass3 = GridType.Fixed
    }

    if (this.gridster.mobile || ($options.setGridSize && $options.gridType !== GridType.Fit)) {
      this.gridster.renderer.removeClass(this.gridster.el, addClass)
    }
    else {
      this.gridster.renderer.addClass(this.gridster.el, addClass)
    }
    this.gridster.renderer.removeClass(this.gridster.el, removeClass1)
    this.gridster.renderer.removeClass(this.gridster.el, removeClass2)
    this.gridster.renderer.removeClass(this.gridster.el, removeClass3)
  }

  getGridColumnStyle(i: number): CommonGridStyle {
    const $options = this.gridster.$options()
    const margin = $options.margin
    const newPos: GridColumnCachedStyle = {
      dirType: $options.dirType,
      left: this.gridster.curColWidth * i,
      leftMargin: this.getLeftMargin(),
      useTransformPositioning: $options.useTransformPositioning,
      width: this.gridster.curColWidth - margin,
      height: this.gridster.gridRows.length * this.gridster.curRowHeight - margin,
      style: {},
    }
    newPos.style = {
      ...this.getLeftPosition(newPos.left),
      width: `${newPos.width}px`,
      height: `${newPos.height}px`,
    }

    const last = this.lastGridColumnStyles[i]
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

    this.lastGridColumnStyles[i] = newPos
    return newPos.style
  }

  getGridRowStyle(i: number): CommonGridStyle {
    const $options = this.gridster.$options()
    const margin = $options.margin
    const newPos: GridRowCachedStyle = {
      top: this.gridster.curRowHeight * i,
      topMargin: this.getTopMargin(),
      useTransformPositioning: $options.useTransformPositioning,
      width: this.gridster.gridColumns.length * this.gridster.curColWidth + margin,
      height: this.gridster.curRowHeight - margin,
      style: {},
    }
    newPos.style = {
      ...this.getTopPosition(newPos.top),
      width: `${newPos.width}px`,
      height: `${newPos.height}px`,
    }

    const last = this.lastGridRowStyles[i]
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

    this.lastGridRowStyles[i] = newPos
    return newPos.style
  }

  getLeftPosition(d: number): { left: string } | { transform: string } {
    const $options = this.gridster.$options()
    const dPosition = $options.dirType === DirTypes.RTL ? -d : d
    if ($options.useTransformPositioning) {
      return {
        transform: `translateX(${dPosition}px)`,
      }
    }
    else {
      return {
        left: `${this.getLeftMargin() + dPosition}px`,
      }
    }
  }

  getTopPosition(d: number): { top: string } | { transform: string } {
    if (this.gridster.$options().useTransformPositioning) {
      return {
        transform: `translateY(${d}px)`,
      }
    }
    else {
      return {
        top: `${this.getTopMargin() + d}px`,
      }
    }
  }

  clearCellPosition(renderer: GridsterDomRenderer, el: Element): void {
    if (this.gridster.$options().useTransformPositioning) {
      renderer.setStyle(el, 'transform', '')
    }
    else {
      renderer.setStyle(el, 'top', '')
      renderer.setStyle(el, 'left', '')
    }
  }

  setCellPosition(renderer: GridsterDomRenderer, el: Element, x: number, y: number): void {
    const $options = this.gridster.$options()
    const xPosition = $options.dirType === DirTypes.RTL ? -x : x
    if ($options.useTransformPositioning) {
      renderer.setStyle(el, 'transform', `translate3d(${xPosition}px, ${y}px, 0)`)
    }
    else {
      renderer.setStyle(el, 'left', `${this.getLeftMargin() + xPosition}px`)
      renderer.setStyle(el, 'top', `${this.getTopMargin() + y}px`)
    }
  }

  getLeftMargin(): number {
    const $options = this.gridster.$options()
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

  getTopMargin(): number {
    const $options = this.gridster.$options()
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
}
