import { ref, unref } from "vue"; 
import { Nullable } from "@wry-smile/utils";
import { GridsterItemComponentInterface } from "../../GridsterItem/types/gridsterItem";
import { GridsterComponentInterface } from "../../Gridster/types/girdster";

export type GridsterSwap = ReturnType<typeof useGridsterSwap>

export function useGridsterSwap(gridsterItem: GridsterItemComponentInterface, gridster: GridsterComponentInterface) {
  const swapedItem = ref<Nullable<GridsterItemComponentInterface>>()

  function swapItems() {
    if (unref(gridster.$options).swap) {
      checkSwapBack()
      checkSwap(gridsterItem)
    }
  }

  function checkSwapBack() {
    if (unref(swapedItem)) {
      const x = unref(swapedItem)!.$item.x
      const y = unref(swapedItem)!.$item.y

      swapedItem.value!.$item.x = unref(swapedItem)?.item.x || 0
      swapedItem.value!.$item.y = unref(swapedItem)?.item.y || 0

      if (gridster.checkCollision(unref(swapedItem)!.$item)) {
        swapedItem.value!.$item.x = x
        swapedItem.value!.$item.y = y
      } else {
        swapedItem.value?.setSize()
        gridsterItem.$item.x = gridsterItem.item.x || 0
        gridsterItem.$item.y = gridsterItem.item.y || 0
        swapedItem.value = undefined
      }
    }
  }

  function restoreSwapItem() {
    if (unref(swapedItem)) {
      swapedItem.value!.$item.x = unref(swapedItem)?.item.x || 0
      swapedItem.value!.$item.y = unref(swapedItem)?.item.y || 0
      swapedItem.value?.setSize()
      swapedItem.value = undefined
    }
  }

  function setSwapItem() {
    if (unref(swapedItem)) {
      swapedItem.value?.checkItemChanges(
        unref(swapedItem)!.$item,
        unref(swapedItem)!.item
      )

      swapedItem.value = undefined
    }
  }

  function checkSwap(pushedBy: GridsterItemComponentInterface) {
    let gridsterItemCollision;

    if (unref(gridster.$options).swapWhileDragging) {
      gridsterItemCollision = gridster.checkCollisionForSwaping(pushedBy.$item)
    } else {
      gridsterItemCollision = gridster.checkCollision(pushedBy.$item)
    }

    if (
      gridsterItemCollision &&
      gridsterItemCollision !== true &&
      gridsterItemCollision.canBeDragged()
    ) {
      const gridsterItemCollide: GridsterItemComponentInterface =
        gridsterItemCollision

      const copyCollisionX = gridsterItemCollide.$item.x
      const copyCollisionY = gridsterItemCollide.$item.y
      const copyX = pushedBy.$item.x
      const copyY = pushedBy.$item.y
      const diffX = copyX - copyCollisionX
      const diffY = copyY - copyCollisionY
      
      gridsterItemCollide.$item.x = pushedBy.item.x - diffX
      gridsterItemCollide.$item.y = pushedBy.item.y - diffY
      
      pushedBy.$item.x = gridsterItemCollide.item.x + diffX
      pushedBy.$item.y = gridsterItemCollide.item.y + diffY

      if (
        gridster.checkCollision(gridsterItemCollide.$item) ||
        gridster.checkCollision(pushedBy.$item)
      ) {
        pushedBy.$item.x = copyX
        pushedBy.$item.y = copyY

        gridsterItemCollide.$item.x = copyCollisionX
        gridsterItemCollide.$item.y = copyCollisionY
      } else {
        gridsterItemCollide.setSize()
        swapedItem.value = gridsterItemCollide

        if (unref(gridster.$options).swapWhileDragging) {
          gridsterItem.checkItemChanges(
            gridsterItem.$item,
            gridsterItem.item
          )
          
          setSwapItem()
        }
      }
    }
  }

  return {
    setSwapItem,
    swapItems,
    restoreSwapItem
  }
}
