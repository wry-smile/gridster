import type { Nullable } from '@wry-smile/utils'
import type { CSSProperties, Ref } from 'vue'
import type { GridsterComponentBase } from '../types/girdster'
import type { GridColumnCachedStyle, GridRowCachedStyle } from '../types/props'
import type { GridsterItemType } from '@/GridsterItem/types/props'
import { isNull } from '@wry-smile/utils'
import { shallowReactive, unref } from 'vue'
import { DirEnum, GridTypeEnum } from '@/enums'
import { addClassByEl, removeClassByEl, setStyleByEl } from '@/utils'

export interface GridsterRenderer {
  updateItem: (el: HTMLElement | Ref<Nullable<HTMLElement>>, item: GridsterItemType) => void
  updateGridster: () => void
  getGridColumnStyle: (i: number) => CSSProperties
  getGridRowStyle: (i: number) => CSSProperties
  setCellPosition: (el: HTMLElement | Ref<Nullable<HTMLElement>>, x: number, y: number) => void
  getLeftMargin: () => number
  getTopMargin: () => number
}

export function useGridsterRenderer({
  $options,
  currentColWidth,
  currentRowHeight,
  currentWidth,
  columns,
  rows,
  gridRows,
  gridColumns,
  mobile,
  gridsterElRef,
}: GridsterComponentBase): GridsterRenderer {
  const lastGridColumnStyles = shallowReactive<Record<number, GridColumnCachedStyle>>({})
  const lastGridRowStyles = shallowReactive<Record<number, GridRowCachedStyle>>({})

  function updateItem(el: HTMLElement | Ref<Nullable<HTMLElement>>, item: GridsterItemType) {
    if (unref(mobile)) {
      clearCellPosition(el)

      if ($options.keepFixedHeightInMobile) {
        const height
          = (item.rows - 1) * $options.margin
            + item.rows * $options.fixedRowHeight

        setStyleByEl(el, 'height', `${height}px`)
      }
      else {
        const height
          = (item.rows * unref(currentWidth)) / item.cols

        setStyleByEl(el, 'height', `${height}px`)
      }

      if ($options.keepFixedWidthInMobile)
        setStyleByEl(el, 'width', `${$options.fixedColWidth}}px`)
      else
        setStyleByEl(el, 'width', '')

      setStyleByEl(el, 'margin-bottom', `${$options.margin}px`)
      // setStyleByEl(el, $options.dirType === DirEnum.LTR ? 'marginRight' : 'marginLeft', '')
      setStyleByEl(el, $options.dirType === DirEnum.LTR ? 'margin-right' : 'margin-left', '')
    }
    else {
      const x = Math.round(unref(currentColWidth) * item.x)
      const y = Math.round(unref(currentRowHeight) * item.y)

      const width = unref(currentColWidth) * item.cols - $options.margin
      const height = unref(currentRowHeight) * item.rows - $options.margin
      setCellPosition(el, x, y)

      setStyleByEl(el, 'width', `${width}px`)
      setStyleByEl(el, 'height', `${height}px`)

      let marginBottom: string | null = null
      let marginRight: string | null = null

      if ($options.outerMargin) {
        if (unref(rows) === item.rows + item.y) {
          if (!isNull($options.outerMarginBottom))
            marginBottom = `${$options.outerMarginBottom}px`
          else
            marginBottom = `${$options.margin}px`
        }

        if (unref(columns) === item.cols + item.x) {
          if (~isNull($options.outerMarginBottom))
            marginRight = `${$options.outerMarginRight}px`
          else
            marginRight = `${$options.margin}px`
        }
      }

      setStyleByEl(el, 'margin-bottom', marginBottom)
      // setStyleByEl(el,  DirEnum.LTR ? 'margin-right' : 'margin-left', marginRight)
      setStyleByEl(el, $options.dirType === DirEnum.LTR ? 'margin-right' : 'margin-left', marginRight)
    }
  }

  function updateGridster() {
    let addClass = ''
    let removeClass1 = ''
    let removeClass2 = ''
    let removeClass3 = ''

    if ($options.gridType === GridTypeEnum.Fit) {
      addClass = GridTypeEnum.Fit
      removeClass1 = GridTypeEnum.ScrollVertical
      removeClass2 = GridTypeEnum.ScrollHorizontal
      removeClass3 = GridTypeEnum.Fixed
    }
    else if ($options.gridType === GridTypeEnum.ScrollVertical) {
      currentRowHeight.value = unref(currentColWidth) * $options.rowHeightRatio
      addClass = GridTypeEnum.ScrollVertical
      removeClass1 = GridTypeEnum.Fit
      removeClass2 = GridTypeEnum.ScrollHorizontal
      removeClass3 = GridTypeEnum.Fixed
    }
    else if ($options.gridType === GridTypeEnum.ScrollHorizontal) {
      const widthRatio = $options.rowHeightRatio
      const calWidthRatio = widthRatio >= 1 ? widthRatio : widthRatio + 1
      currentColWidth.value = unref(currentRowHeight) * calWidthRatio
      addClass = GridTypeEnum.ScrollHorizontal
      removeClass1 = GridTypeEnum.Fit
      removeClass2 = GridTypeEnum.ScrollVertical
      removeClass3 = GridTypeEnum.Fixed
    }
    else if ($options.gridType === GridTypeEnum.Fixed) {
      currentColWidth.value
        = $options.fixedColWidth
          + ($options.ignoreMarginInRow
            ? 0
            : $options.margin)
      currentRowHeight.value
        = $options.fixedRowHeight
          + ($options.ignoreMarginInRow
            ? 0
            : $options.margin)
      addClass = GridTypeEnum.Fixed
      removeClass1 = GridTypeEnum.Fit
      removeClass2 = GridTypeEnum.ScrollVertical
      removeClass3 = GridTypeEnum.ScrollHorizontal
    }
    else if ($options.gridType === GridTypeEnum.VerticalFixed) {
      currentRowHeight.value
        = $options.fixedRowHeight
          + ($options.ignoreMarginInRow
            ? 0
            : $options.margin)
      addClass = GridTypeEnum.ScrollVertical
      removeClass1 = GridTypeEnum.Fit
      removeClass2 = GridTypeEnum.ScrollHorizontal
      removeClass3 = GridTypeEnum.Fixed
    }
    else if ($options.gridType === GridTypeEnum.HorizontalFixed) {
      currentColWidth.value
        = $options.fixedColWidth
          + ($options.ignoreMarginInRow
            ? 0
            : $options.margin)
      addClass = GridTypeEnum.ScrollHorizontal
      removeClass1 = GridTypeEnum.Fit
      removeClass2 = GridTypeEnum.ScrollVertical
      removeClass3 = GridTypeEnum.Fixed
    }

    if (unref(mobile) || ($options.setGridSize && $options.gridType !== GridTypeEnum.Fit))
      removeClassByEl(gridsterElRef, addClass)
    else
      addClassByEl(gridsterElRef, addClass)

    removeClassByEl(gridsterElRef, [removeClass1, removeClass2, removeClass3])
  }

  function getGridColumnStyle(i: number): CSSProperties {
    const _currentColWidth = unref(currentColWidth)
    const { margin } = $options

    const newPosition: GridColumnCachedStyle = {
      left: _currentColWidth * i,
      width: _currentColWidth - margin,
      height: unref(gridRows).length * unref(currentRowHeight) - margin,
      style: {},
    }

    newPosition.style = {
      ...getLeftPosition(newPosition.left),
      width: `${newPosition.width}px`,
      height: `${newPosition.height}px`,
    }

    const last = lastGridColumnStyles[i]

    if (
      last
      && last.left === newPosition.left
      && last.width === newPosition.width
      && last.height === newPosition.height
    ) {
      return last.style
    }

    lastGridColumnStyles[i] = newPosition

    return newPosition.style
  }

  function getGridRowStyle(i: number): CSSProperties {
    const _currentRowHeight = unref(currentRowHeight)
    const { margin } = $options
    const newPosition: GridRowCachedStyle = {
      top: _currentRowHeight * i,
      width: unref(gridColumns).length * unref(currentColWidth) + margin,
      height: _currentRowHeight - margin,
      style: {},
    }

    newPosition.style = {
      ...getTopPosition(newPosition.top),
      width: `${newPosition.width}px`,
      height: `${newPosition.height}px`,
    }

    const last = lastGridRowStyles[i]

    if (
      last
      && last.top === newPosition.top
      && last.width === newPosition.width
      && last.height === newPosition.height
    ) {
      return last.style
    }

    lastGridRowStyles[i] = newPosition

    return newPosition.style
  }

  function getLeftMargin() {
    const { outerMargin, outerMarginLeft, margin } = $options

    if (!outerMargin)
      return 0

    if (outerMarginLeft !== null)
      return outerMarginLeft

    return margin
  }

  function getTopMargin() {
    const { outerMargin, outerMarginTop, margin } = $options
    if (!outerMargin)
      return 0

    if (outerMarginTop !== null)
      return outerMarginTop

    return margin
  }

  function clearCellPosition(el: HTMLElement | Ref<Nullable<HTMLElement>>) {
    if ($options.useTransformPositioning) {
      setStyleByEl(el, 'transform', '')
    }
    else {
      setStyleByEl(el, 'top', '')
      setStyleByEl(el, 'left', '')
    }
  }

  function setCellPosition(el: HTMLElement | Ref<Nullable<HTMLElement>>, x: number, y: number) {
    const xPosition = $options.dirType === DirEnum.RTL ? -x : x
    if ($options.useTransformPositioning) {
      const transform = `translate3d(${xPosition}px, ${y}px, 0)`
      setStyleByEl(el, 'transform', transform)
    }
    else {
      setStyleByEl(el, 'left', `${getLeftMargin() + xPosition}px`)
      setStyleByEl(el, 'left', `${getTopMargin() + y}px`)
    }
  }

  function getLeftPosition(d: number): CSSProperties {
    const { dirType, useTransformPositioning } = $options
    const dPosition = dirType === DirEnum.RTL ? -d : d

    if (useTransformPositioning)
      return { transform: `translateX(${dPosition}px)` }
    return { left: `${getLeftMargin() + dPosition}px` }
  }

  function getTopPosition(d: number): CSSProperties {
    const { useTransformPositioning } = $options

    if (useTransformPositioning)
      return { transform: `translateY(${d}px)` }

    return { top: `${getTopMargin() + d}px` }
  }
  return {
    updateItem,
    updateGridster,
    getGridColumnStyle,
    getGridRowStyle,
    setCellPosition,
    getLeftMargin,
    getTopMargin,
  }
}
