import { onMounted, onUnmounted, reactive, ref, shallowRef, toRaw, unref, watch } from "vue";
import { GridsterItemType, GridsterItemPropsType } from "../types/props";
import { useGridsterDraggable } from "./useGridsterDraggable";
import { Nullable } from "@wry-smile/utils";
import { merge, setStyleByEl } from "../../Gridster/utils";
import { GirdsterItemEmits, getDefaultGridsterItemProps } from "../props";
import { useGridsterContext } from "../../Gridster/hooks/useGridsterContext";
import { GridsterItemComponentInterface } from "../types/gridsterItem";
import { useGridsterResizable } from "./useGridsterResizable";

export function useGridsterItemInstance(props: GridsterItemPropsType, emits: GirdsterItemEmits): GridsterItemComponentInterface {

  const gridster = useGridsterContext()
  const gridsterItemElRef = shallowRef<Nullable<HTMLDivElement>>()

  const $item = reactive<GridsterItemType>({
    cols: -1,
    rows: -1,
    x: -1,
    y: -1
  })

  const top = ref(0)
  const left = ref(0)
  const width = ref(0)
  const height = ref(0)

  let drag = null

  let resize = null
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
    updateItem
  }

  instance.drag = useGridsterDraggable(instance, gridster)
  instance.resize = useGridsterResizable(instance, gridster)

  function updateOptions() {
    Object.assign($item, merge(toRaw($item), props.item, getDefaultGridsterItemProps()))
  }

  function itemChanged() {
    const itemProps = toRaw($item)
    if (unref(gridster.options).itemChangeCallback) {
      unref(gridster.options).itemChangeCallback?.(itemProps, instance)
    }
    emits('itemChange', itemProps, instance)
  }

  function setSize() {
    setStyleByEl(gridsterItemElRef, 'display', unref(notPlaced) ? '' : 'block')
    gridster.gridRenderer.updateItem(gridsterItemElRef, unref($item))
    updateItemSize()
  }

  function updateItemSize() {

    const _top = $item.x * unref(gridster.currentRowHeight)
    const _left = $item.x * unref(gridster.currentColWidth)
    const width =
      $item.cols * unref(gridster.currentColWidth) - unref(gridster.$options).margin
    const height =
      $item.rows * unref(gridster.currentRowHeight) - unref(gridster.$options).margin

    top.value = _top
    left.value = _left

    if (!unref(init) && width > 0 && height > 0) {
      init.value = true


    }

  }


  function checkItemChanges(newValue: GridsterItemType, oldValue: GridsterItemType) {

  }

  function canBeDragged(): boolean {
    return true
   }

  function canBeResized(): boolean {
    return true
  }

  function getResizableHandles() {
    const gridResizableHandles = gridster.$options.resizable.handles;
    const itemResizableHandles = $item.resizableHandles;
    // use grid settings if no settings are provided for the item.
    if (itemResizableHandles === undefined) {
      return gridResizableHandles;
    }
    // else merge the settings
    return {
      ...gridResizableHandles,
      ...itemResizableHandles
    };
  }

  function bringToFront(offset: number) {

  }

  function sendToBack(v: number) {

  }

  watch(
    () => props.item,
    () => {
      updateOptions()

      // TODO
      if (!unref(init))
        gridster.calculateLayout()

      setSize()
    }
  )

  function initial() {
    gridster.addItem(instance)
  }

  function destory() {
    gridster.removeItem(instance)
  }

  onMounted(() => {
    initial()
  })

  onUnmounted(() => {
    destory()
  })

  function updateItem(item: Partial<GridsterItemType>) {
    let _item = toRaw(props.item)
    _item = merge(_item, item, _item) as GridsterItemType

    console.log({ _item, item, props: toRaw(props.item) })
    emits('update:item', _item)
  }

  return instance
}
