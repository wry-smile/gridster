import type { Nullable } from '@wry-smile/utils'
import type { GirdsterItemEmits } from '../props'
import type { GridsterItemComponentInterface, ResizableHandlesType } from '../types/gridsterItem'
import type { GridsterItemPropsType, GridsterItemType } from '../types/props'
import type { GridsterDraggable } from './useGridsterDraggable'
import type { GridsterResizable } from './useGridsterResizable'
import { isDef, isUnDef } from '@wry-smile/utils'
import { onMounted, onUnmounted, reactive, ref, toRaw, unref, useTemplateRef, watch } from 'vue'
import { merge, setStyleByEl } from '@/utils'
import { useGridsterContext } from '../../Gridster/hooks/useGridsterContext'
import { getDefaultGridsterItemProps } from '../props'
import { useGridsterDraggable } from './useGridsterDraggable'
import { useGridsterResizable } from './useGridsterResizable'

export function useGridsterItemInstance(props: GridsterItemPropsType, emits: GirdsterItemEmits): GridsterItemComponentInterface {
  const gridster = useGridsterContext()
  const gridsterItemElRef = useTemplateRef<Nullable<HTMLDivElement>>('gridster-item-el-ref')

  const $item = reactive<GridsterItemType>({
    cols: -1,
    rows: -1,
    x: -1,
    y: -1,
  })

  const top = ref(0)
  const left = ref(0)
  const width = ref(0)
  const height = ref(0)

  const drag: Nullable<GridsterDraggable> = null

  const resize: Nullable<GridsterResizable> = null
  const notPlaced = ref(false)
  const init = ref(false)

  const instance: GridsterItemComponentInterface = {
    gridsterItemElRef,
    item: props.item,
    $item,
    top,
    left,
    width,
    height,
    drag,
    resize,
    notPlaced,
    updateOptions,
    itemChanged,
    setSize,
    checkItemChanges,
    canBeDragged,
    canBeResized,
    getResizableHandles,
    bringToFront,
    sendToBack,
    updateItem,
  }

  instance.drag = useGridsterDraggable(instance, gridster)
  instance.resize = useGridsterResizable(instance, gridster)

  function updateOptions() {
    Object.assign($item, merge(toRaw($item), props.item, getDefaultGridsterItemProps()))
  }

  function destory() {
    gridster.removeItem(instance)
    drag?.destory?.()
    resize?.destory?.()
  }

  function setSize() {
    setStyleByEl(gridsterItemElRef, 'display', unref(notPlaced) ? '' : 'block')
    gridster.gridRenderer!.updateItem(gridsterItemElRef, unref($item))
    updateItemSize()
  }

  function updateItemSize() {
    const _top = $item.y * unref(gridster.currentRowHeight)
    const _left = $item.x * unref(gridster.currentColWidth)
    const _width
      = $item.cols * unref(gridster.currentColWidth) - unref(gridster.$options).margin
    const _height
      = $item.rows * unref(gridster.currentRowHeight) - unref(gridster.$options).margin

    top.value = _top
    left.value = _left

    if (!unref(init) && _width > 0 && _height > 0) {
      init.value = true
      if (props.item.initCallback)
        props.item.initCallback(toRaw(props.item), instance)

      if (gridster.options.itemInitCallback)
        gridster.options.itemInitCallback(toRaw(props.item), instance)

      emits('itemInit', toRaw(props.item), instance)
    }

    if (_width !== unref(width) || _height !== unref(height)) {
      width.value = _width
      height.value = _height

      if (gridster.options.itemRemovedCallback)
        gridster.options.itemRemovedCallback(toRaw(props.item), instance)

      emits('itemResize', toRaw(props.item), instance)
    }
  }

  function itemChanged() {
    const itemProps = toRaw($item)
    if (unref(gridster.options).itemChangeCallback)
      unref(gridster.options).itemChangeCallback?.(itemProps, instance)

    emits('itemChange', itemProps, instance)
  }

  function checkItemChanges(newValue: GridsterItemType, oldValue: GridsterItemType) {
    if (
      newValue.rows === oldValue.rows
      && newValue.cols === oldValue.cols
      && newValue.x === oldValue.x
      && newValue.y === oldValue.y
    ) {
      return
    }

    if (gridster.checkCollision($item)) {
      $item.x = oldValue.x || 0
      $item.y = oldValue.y || 0
      $item.cols = oldValue.cols || 1
      $item.rows = oldValue.rows || 1
      setSize()
    }
    else {
      updateItem({
        cols: $item.cols,
        rows: $item.rows,
        x: $item.x,
        y: $item.y,
      })
      gridster.calculateLayoutDebounce?.()
      itemChanged()
    }
  }

  function canBeDragged(): boolean {
    const gridDragEnabled = gridster.$options.draggable.enabled
    const itemDragEnabled = isUnDef($item.dragEnabled) ? gridDragEnabled : $item.dragEnabled
    return !!(!unref(gridster.mobile) && gridDragEnabled && itemDragEnabled)
  }

  function canBeResized(): boolean {
    const gridResizable = gridster.$options.resizable.enabled
    const itemResizable = isUnDef($item.resizeEnabled) ? gridResizable : $item.resizeEnabled
    return !!(!unref(gridster.mobile) && gridResizable && itemResizable)
  }

  function getResizableHandles(): ResizableHandlesType {
    const gridResizableHandles = gridster.$options.resizable.handles
    const itemResizableHandles = $item.resizableHandles
    // use grid settings if no settings are provided for the item.
    if (isUnDef(itemResizableHandles))
      return gridResizableHandles as ResizableHandlesType

    // else merge the settings
    return {
      ...gridResizableHandles,
      ...itemResizableHandles,
    } as ResizableHandlesType
  }

  function bringToFront(offset: number) {
    if (offset && offset <= 0)
      return

    const layerIndex = getLayerIndex()
    const topIndex = gridster.$options.maxLayerIndex
    if (layerIndex < topIndex) {
      const targetIndex = offset ? layerIndex + offset : topIndex
      $item.layerIndex = targetIndex > topIndex ? topIndex : targetIndex
      updateItem({ layerIndex: $item.layerIndex })
    }
  }

  function sendToBack(offset: number) {
    if (offset && offset <= 0)
      return

    const layerIndex = getLayerIndex()
    if (layerIndex > 0) {
      const targetIndex = offset ? layerIndex - offset : 0
      $item.layerIndex = targetIndex < 0 ? 0 : targetIndex
      updateItem({ layerIndex: $item.layerIndex })
    }
  }

  watch(
    props.item,
    (target, prevTarget) => {
      updateOptions()

      // TODO
      if (!unref(init))
        gridster.calculateLayoutDebounce?.()

      if (target && prevTarget)
        setSize()
    },
    {
      immediate: true,
    },
  )

  function initial() {
    gridster.addItem(instance)
  }

  onMounted(() => {
    initial()
  })

  onUnmounted(() => {
    destory()
  })

  function getLayerIndex() {
    if (isDef(props.item.layerIndex))
      return props.item.layerIndex

    if (isDef(gridster.$options.defaultLayerIndex))
      return gridster.$options.defaultLayerIndex
    return 0
  }

  function updateItem(item: Partial<GridsterItemType>) {
    let _item = toRaw(props.item)
    _item = merge(_item, item, _item) as GridsterItemType

    emits('update:item', _item)
  }

  return instance
}
