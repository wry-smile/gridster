import type { Fn, Nullable } from '@wry-smile/utils'
import type { CSSProperties } from 'vue'
import type { GridsterComponentBase, GridsterComponentInterface } from '../types/girdster'
import type { Gridster$OptionsType } from '../types/options'
import type { GridsterPropsType } from '../types/props'
import type { GridsterItemComponentInterface } from '@/GridsterItem/types/gridsterItem'
import type { GridsterItemType } from '@/GridsterItem/types/props'
import type GridsterPreview from '@/GridsterPreview/index.vue'
import { at, isNull, isUnDef } from '@wry-smile/utils'
import { onMounted, onUnmounted, reactive, ref, shallowRef, toRaw, unref, useTemplateRef, watch } from 'vue'
import { DisplayGridEnum, GridTypeEnum } from '@/enums'
import { addClassByEl, compareItems, getNewArrayLength, listen, merge, removeClassByEl, setStyleByEl, useDebounceFn } from '@/utils'
import { getDefaultGridsterProps } from '../props'
import { useGridsterCompact } from './useGridsterCompact'
import { useGridsterEmptyCell } from './useGridsterEmptyCell'
import { useGridsterRenderer } from './useGridsterRenderer'

export function useGridsterInstance(props: { options: GridsterPropsType }) {
  const gridsterElRef = useTemplateRef<Nullable<HTMLDivElement>>('gridster-el-ref')
  const previewStyleElRef = useTemplateRef<InstanceType<typeof GridsterPreview>>('preview-style-el-ref')

  const rows = ref(0)
  const columns = ref(0)

  const grids = shallowRef<GridsterItemComponentInterface[]>([])

  const gridRows = ref([])
  const gridColumns = ref([])

  const mobile = ref(false)

  const currentWidth = ref(0)
  const currentHeight = ref(0)

  const currentRowHeight = ref(0)
  const currentColWidth = ref(0)

  let windowResize: Nullable<Fn>
  let resizeDebounce: Nullable<Fn>
  let calculateLayoutDebounce: Nullable<Fn>

  const dragInProgress = ref(false)

  const movingItem = shallowRef<GridsterItemType | null>(null)

  const $options = reactive<Gridster$OptionsType>(getDefaultGridsterProps())

  // Create a base instance without dependent properties
  const baseInstance: GridsterComponentBase = {
    $options,
    grids,
    checkCollision,
    checkCollisionForSwaping,
    positionXToPixels,
    pixelsToPositionX,
    positionYToPixels,
    pixelsToPositionY,
    findItemWithItem,
    findItemsWithItem,
    checkGridCollision,
    checkCollisionTwoItems,
    getItemComponent,
    gridsterElRef,
    options: props.options,
    calculateLayout,
    calculateLayoutDebounce,
    updateGrid,
    movingItem,
    addItem,
    removeItem,
    previewStyle,
    mobile,
    currentWidth,
    currentHeight,
    columns,
    rows,
    currentColWidth,
    currentRowHeight,
    windowResize,
    setGridDimensions,
    dragInProgress,
    gridRows,
    gridColumns,
  }

  // Create a factory function to safely create the instance
  const createInstance = (base: GridsterComponentBase): GridsterComponentInterface => {
    const gridRenderer = useGridsterRenderer(base)
    const baseWithRenderer = {
      ...base,
      gridRenderer,
    }
    const compact = useGridsterCompact(baseWithRenderer)
    const emptyCell = useGridsterEmptyCell(baseWithRenderer as GridsterComponentInterface)

    return {
      ...baseWithRenderer,
      compact,
      emptyCell,
    }
  }

  // Initialize the instance using the factory
  const gridster = createInstance(baseInstance)

  function checkCollisionTwoItemsForSwapping(item: GridsterItemType, item2: GridsterItemType) {
    const horizontalBoundaryItem1 = item.cols === 1 ? 0 : 1
    const horizontalBoundaryItem2 = item2.cols === 1 ? 0 : 1
    const verticalBoundaryItem1 = item.rows === 1 ? 0 : 1
    const verticalBoundaryItem2 = item2.rows === 1 ? 0 : 1
    return (
      item.x + horizontalBoundaryItem1 < item2.x + item2.cols
      && item.x + item.cols > item2.x + horizontalBoundaryItem2
      && item.y + verticalBoundaryItem1 < item2.y + item2.rows
      && item.y + item.rows > item2.y + verticalBoundaryItem2
    )
  }

  function checkCollisionTwoItems(item: GridsterItemType, item2: GridsterItemType) {
    const collision
      = item.x < item2.x + item2.cols
        && item.x + item.cols > item2.x
        && item.y < item2.y + item2.rows
        && item.y + item.rows > item2.y

    if (!collision)
      return false

    const { allowMultiLayer, defaultLayerIndex } = $options
    if (!allowMultiLayer)
      return true

    const layerIndex = isUnDef(item.layerIndex) ? defaultLayerIndex : item.layerIndex
    const layerIndex2 = isUnDef(item2.layerIndex) ? defaultLayerIndex : item2.layerIndex

    return layerIndex === layerIndex2
  }

  function resize() {
    let height
    let width
    if ($options.gridType === GridTypeEnum.Fit && !unref(mobile)) {
      width = unref(gridsterElRef)?.offsetWidth
      height = unref(gridsterElRef)?.offsetHeight
    }
    else {
      width = unref(gridsterElRef)?.clientWidth
      height = unref(gridsterElRef)?.clientHeight
    }

    if ((width !== unref(currentWidth) || height !== unref(currentHeight)) && checkIfToResize())
      onResize()
  }

  function setOptions() {
    merge($options, props.options, unref($options)) as Gridster$OptionsType

    if (!$options.disableWindowResize && !windowResize) {
      windowResize = listen(window, 'resize', onResize)
    }
    else if ($options.disableWindowResize && windowResize) {
      windowResize?.()
      windowResize = null
    }

    gridster.emptyCell.updateOptions()
  }

  function optionsChanged() {
    setOptions()
    let widgetsIndex: number = unref(grids).length - 1
    let widget: GridsterItemComponentInterface

    for (; widgetsIndex >= 0; widgetsIndex--) {
      widget = unref(grids)[widgetsIndex]
      widget.updateOptions()
    }

    calculateLayoutDebounce?.()
  }

  function onResize() {
    if (unref(gridsterElRef)?.clientWidth) {
      if ($options.setGridSize) {
        setGridsterElStyle('width', '')
        setGridsterElStyle('height', '')
      }
      setGridSize()
      calculateLayoutDebounce?.()
    }
  }

  function checkIfToResize() {
    const el = unref(gridsterElRef)

    if (!el)
      return false

    const { clientWidth, offsetWidth, scrollWidth, clientHeight, offsetHeight, scrollHeight } = el

    const verticalScrollPresent
      = clientWidth < offsetWidth
        && scrollHeight > offsetHeight
        && scrollHeight - offsetHeight < offsetWidth - clientWidth

    const horizontalScrollpresent
      = clientHeight < offsetHeight
        && scrollWidth > offsetWidth
        && scrollWidth - offsetWidth < offsetHeight - clientHeight

    if (verticalScrollPresent)
      return false

    return !horizontalScrollpresent
  }

  function checkIfMobile() {
    if ($options.useBodyForBreakpoint)
      return $options.mobileBreakpoint > document.body.clientWidth
    else
      return $options.mobileBreakpoint > unref(currentWidth)
  }

  function setGridSize() {
    const el = unref(gridsterElRef)

    if (!el)
      return

    let width
    let height

    if ($options.setGridSize
      || ($options.gridType === GridTypeEnum.Fit && !unref(mobile))
    ) {
      width = el!.offsetWidth
      height = el!.offsetHeight
    }
    else {
      width = el!.clientWidth
      height = el!.clientHeight
    }

    currentWidth.value = width
    currentHeight.value = height
  }

  function setGridDimensions() {
    setGridSize()

    if (!unref(mobile) && checkIfMobile()) {
      mobile.value = !unref(mobile)
      addClassByEl(gridsterElRef, 'mobile')
    }
    else if (unref(mobile) && !checkIfMobile()) {
      mobile.value = !unref(mobile)
      removeClassByEl(gridsterElRef, 'mobile')
    }

    let minRows = $options.minRows
    let minColumns = $options.minCols

    let widgetsIndex = unref(grids).length - 1
    let widget

    for (; widgetsIndex >= 0; widgetsIndex--) {
      widget = unref(grids)[widgetsIndex]

      if (!unref(widget.notPlaced)) {
        minRows = Math.max(minRows, widget.$item.y + widget.$item.rows)
        minColumns = Math.max(minColumns, widget.$item.x + widget.$item.cols)
      }
    }

    minRows += $options.addEmptyRowsCount

    if (unref(columns) !== minColumns || unref(rows) !== minRows) {
      columns.value = minColumns
      rows.value = minRows

      if (props.options.gridSizeChangedCallback)
        props.options.gridSizeChangedCallback(gridster)
    }
  }

  function calculateLayout() {
    if (!unref(gridsterElRef))
      return

    if (unref(gridster.compact))
      unref(gridster.compact).checkCompact()

    setGridDimensions()

    if ($options.outerMargin) {
      let marginWidth = -$options.margin

      if (!isNull($options.outerMarginLeft)) {
        marginWidth += $options.outerMarginLeft
        setGridsterElStyle('padding-left', `${$options.outerMarginLeft}px`)
      }
      else {
        marginWidth += $options.margin
        setGridsterElStyle('padding-left', `${$options.margin}px`)
      }

      if (!isNull($options.outerMarginRight)) {
        marginWidth += $options.outerMarginRight
        setGridsterElStyle('padding-right', `${$options.outerMarginRight}px`)
      }
      else {
        marginWidth += $options.margin
        setGridsterElStyle('padding-right', `${$options.margin}px`)
      }

      currentColWidth.value = (unref(currentWidth) - marginWidth) / unref(columns)
      let marginHeight = -$options.margin

      if (!isNull($options.outerMarginTop)) {
        marginHeight += $options.outerMarginTop
        setGridsterElStyle('padding-top', `${$options.outerMarginTop}px`)
      }
      else {
        marginHeight += $options.margin
        setGridsterElStyle('padding-top', `${$options.margin}px`)
      }

      if (!isNull($options.outerMarginBottom)) {
        marginHeight += $options.outerMarginBottom
        setGridsterElStyle('padding-bottom', `${$options.outerMarginBottom}px`)
      }
      else {
        marginHeight += $options.margin
        setGridsterElStyle('padding-bottom', `${$options.margin}px`)
      }
      currentRowHeight.value = ((unref(currentHeight) - marginHeight) / unref(rows)) * $options.rowHeightRatio
    }
    else {
      currentColWidth.value = (unref(currentWidth) + $options.margin) / unref(columns)
      currentRowHeight.value = ((unref(currentHeight) + $options.margin) / unref(rows)) * $options.rowHeightRatio
      setGridsterElStyle('padding-left', '0px')
      setGridsterElStyle('padding-right', '0px')
      setGridsterElStyle('padding-top', '0px')
      setGridsterElStyle('padding-bottom', '0px')
    }

    unref(gridster.gridRenderer)?.updateGridster()

    if ($options.setGridSize) {
      addClassByEl(gridsterElRef, 'gridSize')
      if (!unref(mobile)) {
        setGridsterElStyle('width', `${unref(columns) * unref(currentColWidth) + $options.margin}px`)
        setGridsterElStyle('height', `${unref(rows) * unref(currentRowHeight) + $options.margin}px`)
      }
    }
    else {
      removeClassByEl(gridsterElRef, 'gridSize')
      setGridsterElStyle('width', '')
      setGridsterElStyle('height', '')
    }

    updateGrid()

    let widgetsIndex = unref(grids).length - 1
    let widget: GridsterItemComponentInterface
    for (; widgetsIndex >= 0; widgetsIndex--) {
      widget = at(unref(grids), widgetsIndex)
      widget.setSize()
      widget.drag?.toggle()
      widget.resize?.toggle()
    }
    resizeDebounce?.()
  }

  function updateGrid() {
    if ($options.displayGrid === DisplayGridEnum.Always && !unref(mobile))
      addClassByEl(gridsterElRef, 'display-grid')
    else if ($options.displayGrid === DisplayGridEnum.OnDragAndResize && unref(dragInProgress))
      addClassByEl(gridsterElRef, 'display-grid')
    else if ($options.displayGrid === DisplayGridEnum.None || !unref(dragInProgress) || unref(mobile))
      removeClassByEl(gridsterElRef, 'display-grid')

    setGridDimensions()

    gridColumns.value.length = getNewArrayLength(unref(columns), unref(currentWidth), unref(currentColWidth))
    gridRows.value.length = getNewArrayLength(unref(rows), unref(currentHeight), unref(currentRowHeight))
    // TODO
  }

  function addItem(itemComponent: GridsterItemComponentInterface) {
    if (isUnDef(itemComponent.$item.cols)) {
      itemComponent.$item.cols = $options.defaultItemCols
      itemComponent.updateItem({ cols: itemComponent.$item.cols })
      itemComponent.itemChanged()
    }

    if (isUnDef(itemComponent.$item.rows)) {
      itemComponent.$item.rows = $options.defaultItemRows
      itemComponent.updateItem({ rows: itemComponent.$item.rows })
      itemComponent.itemChanged()
    }

    if (itemComponent.$item.x === -1 || itemComponent.$item.y === -1) {
      autoPositionItem(itemComponent)
    }
    else if (checkCollision(itemComponent.$item)) {
      if (!$options.disableWarnings) {
        itemComponent.notPlaced.value = true
        console.warn(
          `Can't be placed in the bounds of the dashboard, trying to auto position!/n${JSON.stringify(itemComponent.item, ['cols', 'rows', 'x', 'y'])}`,
        )
      }
      if (!$options.disableAutoPositionOnConflict)
        autoPositionItem(itemComponent)
      else
        itemComponent.notPlaced.value = true
    }
    unref(grids).push(itemComponent)
    calculateLayoutDebounce?.()
  }

  function removeItem(itemComponent: GridsterItemComponentInterface) {
    unref(grids).splice(unref(grids).indexOf(itemComponent), 1)
    calculateLayoutDebounce?.()
    if (props.options.itemRemovedCallback)
      props.options.itemRemovedCallback(itemComponent.item, itemComponent)
  }

  function checkCollision(item: GridsterItemType): GridsterItemComponentInterface | boolean {
    let collision: GridsterItemComponentInterface | boolean = false

    if (props.options.itemValidateCallback)
      collision = !props.options.itemValidateCallback(toRaw(item))

    if (!collision && checkGridCollision(item))
      collision = true

    if (!collision) {
      const c = findItemWithItem(item)
      if (c)
        collision = c
    }

    return collision
  }

  function checkGridCollision(item: GridsterItemType): boolean {
    const noNegativePosition = item.y > -1 && item.x > -1

    const maxGridCols = item.cols + item.x <= $options.maxCols
    const maxGridRows = item.rows + item.y <= $options.maxRows

    const maxItemCols = isUnDef(item.maxItemCols) ? $options.maxItemCols : item.maxItemCols
    const minItemCols = isUnDef(item.minItemCols) ? $options.minItemCols : item.minItemCols

    const maxItemRows = isUnDef(item.maxItemRows) ? $options.maxItemRows : item.maxItemRows
    const minItemRows = isUnDef(item.minItemRows) ? $options.minItemRows : item.minItemRows

    const inColsLimits = item.cols <= maxItemCols && item.cols >= minItemCols
    const inRowsLimits = item.rows <= maxItemRows && item.rows >= minItemRows

    const minAreaLimit = isUnDef(item.minItemArea) ? $options.minItemArea : item.minItemArea
    const maxAreaLimit = isUnDef(item.maxItemArea) ? $options.maxItemArea : item.maxItemArea

    const area = item.cols * item.rows
    const inMinArea = minAreaLimit <= area
    const inMaxArea = maxAreaLimit >= area

    return !(
      noNegativePosition
      && maxGridCols
      && maxGridRows
      && inColsLimits
      && inRowsLimits
      && inMinArea
      && inMaxArea
    )
  }

  function findItemWithItem(item: GridsterItemType) {
    let widgetsIndex = 0
    let widget: GridsterItemComponentInterface
    for (; widgetsIndex < unref(grids).length; widgetsIndex++) {
      widget = at(unref(grids), widgetsIndex)
      if (widget.$item !== item && checkCollisionTwoItems(widget.$item, item))
        return widget
    }
    return false
  }

  function findItemsWithItem(item: GridsterItemType) {
    const array: GridsterItemComponentInterface[] = []
    let widgetsIndex = 0
    let widget: GridsterItemComponentInterface
    for (; widgetsIndex < unref(grids).length; widgetsIndex++) {
      widget = unref(grids)[widgetsIndex]
      if (widget.$item !== item && checkCollisionTwoItems(widget.$item, item))
        array.push(widget)
    }

    return array
  }

  function autoPositionItem(itemComponent: GridsterItemComponentInterface) {
    if (getNextPossiblePosition(itemComponent.$item)) {
      itemComponent.notPlaced.value = false
      itemComponent.updateItem({ x: itemComponent.$item.x, y: itemComponent.$item.y })
      itemComponent.itemChanged()
    }
    else {
      itemComponent.notPlaced.value = true
      if (!$options.disableWarnings) {
        console.warn(
          `Can't be placed in the bounds of the dashboard!/n${JSON.stringify(itemComponent.item, ['cols', 'rows', 'x', 'y'])}`,
        )
      }
    }
  }

  function getNextPossiblePosition(newItem: GridsterItemType, startingFrom: { y?: number, x?: number } = {}) {
    if (newItem.cols === -1)
      newItem.cols = $options.defaultItemCols

    if (newItem.rows === -1)
      newItem.rows = $options.defaultItemRows

    setGridDimensions()
    let rowIndex = startingFrom.y || 0
    let colsIndex
    for (; rowIndex < unref(rows); rowIndex++) {
      newItem.y = rowIndex
      colsIndex = startingFrom.x || 0
      for (; colsIndex < unref(columns); colsIndex++) {
        newItem.x = colsIndex
        if (!checkCollision(newItem))
          return true
      }
    }

    const { maxRows, maxCols } = $options
    const canAddToRows = maxRows >= unref(rows) + newItem.rows
    const canAddToColumns = maxCols >= unref(columns) + newItem.cols

    const addToRows = unref(rows) <= unref(columns) && canAddToRows

    if (!addToRows && canAddToColumns) {
      newItem.x = unref(columns)
      newItem.y = 0
      return true
    }
    else if (canAddToRows) {
      newItem.y = unref(rows)
      newItem.x = 0
      return true
    }

    return false
  }

  function getFirstPossiblePosition(item: GridsterItemType) {
    const tempItem = Object.assign({}, item)
    getNextPossiblePosition(tempItem)
    return tempItem
  }

  function getLastPossiblePosition(item: GridsterItemType) {
    let fathersItem = { x: 0, y: 0 }

    fathersItem = unref(grids).reduce((prev, next) => {
      const currentCoords = {
        x: next.$item.x + next.$item.cols - 1,
        y: next.$item.y + next.$item.rows - 1,
      }

      if (compareItems(prev, currentCoords) === -1)
        return currentCoords
      else
        return prev
    }, fathersItem)

    const tempItem = Object.assign({}, item)

    getNextPossiblePosition(tempItem, fathersItem)

    return tempItem
  }

  function pixelsToPositionX(x: number, roundingMethod: (x: number) => number, noLimit?: boolean) {
    const position = roundingMethod(x / unref(currentColWidth))

    if (noLimit)
      return position
    else
      return Math.max(position, 0)
  }

  function pixelsToPositionY(y: number, roundingMethod: (y: number) => number, noLimit?: boolean) {
    const position = roundingMethod(y / unref(currentRowHeight))
    if (noLimit)
      return position
    else
      return Math.max(position, 0)
  }

  function positionXToPixels(x: number) {
    return x * unref(currentColWidth)
  }

  function positionYToPixels(y: number) {
    return y * unref(currentRowHeight)
  }

  function getItemComponent(item: GridsterItemType) {
    return unref(grids).find(temp => temp.item.value === item)
  }

  function checkCollisionForSwaping(item: GridsterItemType) {
    let collision: boolean | GridsterItemComponentInterface = false
    if (props.options.itemValidateCallback)
      collision = !props.options.itemValidateCallback(item)

    if (!collision && checkGridCollision(item))
      collision = true

    if (!collision) {
      const c = findItemWithItemForSwapping(item)
      if (c)
        collision = c
    }

    return collision
  }

  function findItemWithItemForSwapping(item: GridsterItemType) {
    let widgetsIndex = unref(grids).length - 1
    let widget: GridsterItemComponentInterface
    for (; widgetsIndex > -1; widgetsIndex--) {
      widget = unref(grids)[widgetsIndex]
      if (widget.$item !== item && checkCollisionTwoItemsForSwapping(widget.$item, item))
        return widget
    }

    return false
  }

  function setGridsterElStyle(properties: keyof CSSProperties, value: any) {
    setStyleByEl(gridsterElRef, properties, value)
  }

  function previewStyle(drag = false) {
    if (unref(movingItem)) {
      if (unref(gridster.compact) && drag)
        unref(gridster.compact).checkCompactItem(unref(movingItem)!)

      unref(previewStyleElRef)?.previewStyle(unref(movingItem))
    }
    else {
      unref(previewStyleElRef)?.previewStyle(null)
    }
  }

  watch(
    props.options,
    (target) => {
      if (target) {
        setOptions()
        $options.api = {
          optionsChanged,
          resize: onResize,
          getNextPossiblePosition,
          getFirstPossiblePosition,
          getLastPossiblePosition,
          getItemComponent,
        }
        const { minRows, minCols, addEmptyRowsCount } = $options
        columns.value = minCols
        rows.value = minRows + addEmptyRowsCount
        setGridSize()
        calculateLayout?.()
      }
    },
    {
      immediate: true,
    },
  )

  function initial() {
    if (props.options.initCallback) {
      props.options.initCallback(gridster)
    }

    calculateLayoutDebounce = useDebounceFn(calculateLayout, 0)
    resizeDebounce = useDebounceFn(resize, 100)
    gridster.calculateLayoutDebounce = calculateLayoutDebounce
    setGridSize()
    calculateLayoutDebounce()
  }

  function destory() {
    if (props.options && props.options.destroyCallback)
      props.options.destroyCallback(gridster)

    window.removeEventListener('resize', onResize)
    unref(windowResize)?.()
    gridster.emptyCell.destroy()
  }

  onMounted(() => {
    initial()
  })

  onUnmounted(() => {
    destory()
  })

  return {
    gridsterElRef,
    previewStyleElRef,
    gridColumns,
    gridRows,
    gridster,
  }
}
