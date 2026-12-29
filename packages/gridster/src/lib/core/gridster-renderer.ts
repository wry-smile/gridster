import type { Gridster } from './gridster'

import type { GridsterItemConfig } from './gridster-item-config'
import type {
  CommonGridStyle,
  GridColumnCachedStyle,
  GridRowCachedStyle,
} from './gridster-renderer-types'
import { DirTypes, GridType } from './gridster-config'

export class GridsterRenderer {
  /**
   * Caches the last grid column styles.
   * This improves the grid responsiveness by caching and reusing the last style object instead of creating a new one.
   */
  private lastGridColumnStyles: Record<number, GridColumnCachedStyle> = {}

  /**
   * Caches the last grid column styles.
   * This improves the grid responsiveness by caching and reusing the last style object instead of creating a new one.
   */
  private lastGridRowStyles: Record<number, GridRowCachedStyle> = {}

  constructor(private gridster: Gridster) {}

  clearLineCache(): void {
    this.lastGridColumnStyles = {}
    this.lastGridRowStyles = {}
  }

  getItemStyle(item: GridsterItemConfig): Record<string, string> {
    const options = this.gridster.$options()
    const side = options.dirType === DirTypes.LTR ? 'margin-right' : 'margin-left'
    if (!this.gridster.mobile) {
      const { curColWidth, curRowHeight } = this.gridster
      return {
        [side]: '',
        'margin-bottom': '',
        ...this.positionStyle(Math.round(curColWidth * item.x), Math.round(curRowHeight * item.y)),
        width: `${curColWidth * item.cols - options.margin}px`,
        height: `${curRowHeight * item.rows - options.margin}px`,
      }
    }
    const rowIncludesGap =
      options.ignoreMarginInRow &&
      (options.gridType === GridType.Fixed || options.gridType === GridType.VerticalFixed)
    let height = (item.rows * this.gridster.curWidth) / item.cols
    if (options.keepFixedHeightInMobile) {
      height = rowIncludesGap
        ? item.rows * options.fixedRowHeight - options.margin
        : (item.rows - 1) * options.margin + item.rows * options.fixedRowHeight
    }
    const style: Record<string, string> = {
      height: `${height}px`,
      width: options.keepFixedWidthInMobile ? `${options.fixedColWidth}px` : '',
      [side]: '',
      'margin-bottom': `${options.margin}px`,
    }
    // Leave order zero for application content and cap the unbounded column count.
    if (options.keepOrderInMobile)
      style.order = String(1 + item.y * Math.min(options.maxCols, 10000) + item.x)
    return style
  }

  updateGridster(): void {
    const $options = this.gridster.$options()
    const { gridType, rowHeightRatio, ignoreMarginInRow, margin, fixedColWidth, fixedRowHeight } =
      $options
    const gap = ignoreMarginInRow ? 0 : margin
    if (gridType === GridType.ScrollVertical) {
      this.gridster.curRowHeight = this.gridster.curColWidth * rowHeightRatio
    } else if (gridType === GridType.ScrollHorizontal) {
      this.gridster.curColWidth =
        this.gridster.curRowHeight * (rowHeightRatio >= 1 ? rowHeightRatio : rowHeightRatio + 1)
    }
    if (gridType === GridType.Fixed || gridType === GridType.HorizontalFixed)
      this.gridster.curColWidth = fixedColWidth + gap
    if (gridType === GridType.Fixed || gridType === GridType.VerticalFixed)
      this.gridster.curRowHeight = fixedRowHeight + gap
  }

  getGridColumnStyle(i: number): CommonGridStyle {
    const margin = this.gridster.$options().margin
    // generates the new style
    const newPos: GridColumnCachedStyle = {
      left: this.gridster.curColWidth * i,
      width: this.gridster.curColWidth - margin,
      height: this.gridster.gridRows.length * this.gridster.curRowHeight - margin,
      style: {},
    }
    newPos.style = {
      ...this.getLeftPosition(newPos.left),
      width: `${newPos.width}px`,
      height: `${newPos.height}px`,
    }

    // use the last cached style if it has same values as the generated one
    const last = this.lastGridColumnStyles[i]
    if (
      last &&
      last.left === newPos.left &&
      last.width === newPos.width &&
      last.height === newPos.height
    ) {
      return last.style
    }

    // cache and set new style
    this.lastGridColumnStyles[i] = newPos
    return newPos.style
  }

  getGridRowStyle(i: number): CommonGridStyle {
    const margin = this.gridster.$options().margin
    // generates the new style
    const newPos: GridRowCachedStyle = {
      top: this.gridster.curRowHeight * i,
      // rows start at the first column and end with the last one, which is a margin short of its cell
      width: this.gridster.gridColumns.length * this.gridster.curColWidth - margin,
      height: this.gridster.curRowHeight - margin,
      style: {},
    }
    newPos.style = {
      ...this.getTopPosition(newPos.top),
      width: `${newPos.width}px`,
      height: `${newPos.height}px`,
    }

    // use the last cached style if it has same values as the generated one
    const last = this.lastGridRowStyles[i]
    if (
      last &&
      last.top === newPos.top &&
      last.width === newPos.width &&
      last.height === newPos.height
    ) {
      return last.style
    }

    // cache and set new style
    this.lastGridRowStyles[i] = newPos
    return newPos.style
  }

  getLeftPosition(d: number): { left: string } | { right: string } | { transform: string } {
    const $options = this.gridster.$options()
    const isRTL = $options.dirType === DirTypes.RTL
    if ($options.useTransformPositioning) {
      return {
        transform: `translateX(${isRTL ? -d : d}px)`,
      }
    }
    // in RTL the first column is on the right: measure from the right edge
    return isRTL
      ? { right: `${this.getRightMargin() + d}px` }
      : { left: `${this.getLeftMargin() + d}px` }
  }

  getTopPosition(d: number): { top: string } | { transform: string } {
    if (this.gridster.$options().useTransformPositioning) {
      return {
        transform: `translateY(${d}px)`,
      }
    } else {
      return {
        top: `${this.getTopMargin() + d}px`,
      }
    }
  }

  positionStyle(x: number, y: number): Record<string, string> {
    const options = this.gridster.$options()
    const rtl = options.dirType === DirTypes.RTL
    if (options.useTransformPositioning)
      return { transform: `translate3d(${rtl ? -x : x}px, ${y}px, 0)` }
    return {
      [rtl ? 'right' : 'left']: `${(rtl ? this.getRightMargin() : this.getLeftMargin()) + x}px`,
      [rtl ? 'left' : 'right']: '',
      top: `${this.getTopMargin() + y}px`,
    }
  }

  /**
   * Style of an invisible box as large as the grid with its outer margins, on the axes the grid scrolls
   * along. Items are positioned absolutely, and the padding of a scroll container does not extend its
   * scrollable area past them, so without it the outer margin after the last row and column was missing
   * and rows without items (minRows, addEmptyRowsCount) could not be scrolled to.
   */
  getSpacerStyle(): Record<string, string> {
    const $options = this.gridster.$options()
    const type = $options.gridType
    // also a grid that fits, where its cells have their smallest size: minColWidth, minRowHeight
    const scrollsX =
      type === GridType.Fixed ||
      type === GridType.ScrollHorizontal ||
      type === GridType.HorizontalFixed ||
      this.gridster.minSized.x
    const scrollsY =
      type === GridType.Fixed ||
      type === GridType.ScrollVertical ||
      type === GridType.VerticalFixed ||
      this.gridster.minSized.y
    // a grid that sets its own size, or does not scroll, has no scrollable area to extend
    if (this.gridster.mobile || $options.setGridSize || (!scrollsX && !scrollsY)) {
      return { display: 'none' }
    }
    const width = scrollsX
      ? this.getLeftMargin() +
        this.gridster.columns * this.gridster.curColWidth -
        $options.margin +
        this.getRightMargin()
      : 1
    const height = scrollsY
      ? this.getTopMargin() +
        this.gridster.rows * this.gridster.curRowHeight -
        $options.margin +
        this.getBottomMargin()
      : 1
    return {
      display: 'block',
      width: `${width}px`,
      height: `${height}px`,
      // in RTL the first column is on the right, and the grid scrolls to the left
      left: $options.dirType === DirTypes.RTL ? 'auto' : '0',
      right: $options.dirType === DirTypes.RTL ? '0' : 'auto',
    }
  }

  getRightMargin(): number {
    const $options = this.gridster.$options()
    if (!$options.outerMargin) {
      return 0
    }
    return $options.outerMarginRight !== null ? $options.outerMarginRight : $options.margin
  }

  getBottomMargin(): number {
    const $options = this.gridster.$options()
    if (!$options.outerMargin) {
      return 0
    }
    return $options.outerMarginBottom !== null ? $options.outerMarginBottom : $options.margin
  }

  getLeftMargin(): number {
    const $options = this.gridster.$options()
    if ($options.outerMargin) {
      if ($options.outerMarginLeft !== null) {
        return $options.outerMarginLeft
      } else {
        return $options.margin
      }
    } else {
      return 0
    }
  }

  getTopMargin(): number {
    const $options = this.gridster.$options()
    if ($options.outerMargin) {
      if ($options.outerMarginTop !== null) {
        return $options.outerMarginTop
      } else {
        return $options.margin
      }
    } else {
      return 0
    }
  }
}
