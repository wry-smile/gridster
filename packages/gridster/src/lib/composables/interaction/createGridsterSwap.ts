import type { GridsterItem } from '../items/createGridsterItem'
import type { Gridster } from '../store/createGridsterStore'

export interface GridsterSwap {
  destroy: () => void
  swapItems: () => void
  checkSwapBack: () => void
  restoreSwapItem: () => void
  setSwapItem: () => void
  checkSwap: (pushedBy: GridsterItem) => void
}

export function createGridsterSwap(gridsterItem: GridsterItem): GridsterSwap {
  let swapedItem: GridsterItem | undefined
  let currentGridster: Gridster = gridsterItem.gridster
  let currentGridsterItem: GridsterItem = gridsterItem

  function destroy(): void {
    currentGridster = currentGridsterItem = swapedItem = null!
  }

  function checkSwapBack(): void {
    if (swapedItem) {
      const $item = swapedItem.$item()
      const item = swapedItem.item()
      const x: number = $item.x
      const y: number = $item.y
      $item.x = item.x || 0
      $item.y = item.y || 0
      if (currentGridster.checkCollision($item)) {
        $item.x = x
        $item.y = y
      }
      else {
        swapedItem.setSize()
        currentGridsterItem.$item().x = currentGridsterItem.item().x || 0
        currentGridsterItem.$item().y = currentGridsterItem.item().y || 0
        swapedItem = undefined
      }
    }
  }

  function restoreSwapItem(): void {
    if (swapedItem) {
      const $item = swapedItem.$item()
      const item = swapedItem.item()
      $item.x = item.x || 0
      $item.y = item.y || 0
      swapedItem.setSize()
      swapedItem = undefined
    }
  }

  function setSwapItem(): void {
    if (swapedItem) {
      swapedItem.checkItemChanges(swapedItem.$item(), swapedItem.item())
      swapedItem = undefined
    }
  }

  function checkSwap(pushedBy: GridsterItem): void {
    const $item = pushedBy.$item()
    const item = pushedBy.item()
    let gridsterItemCollision
    if (currentGridster.config.$options().swapWhileDragging) {
      gridsterItemCollision = currentGridster.checkCollisionForSwaping($item)
    }
    else {
      gridsterItemCollision = currentGridster.checkCollision($item)
    }
    if (gridsterItemCollision && gridsterItemCollision !== true && gridsterItemCollision.canBeDragged()) {
      const gridsterItemCollide: GridsterItem = gridsterItemCollision
      const collide$item = gridsterItemCollide.$item()
      const copyX = $item.x
      const copyCollisionX = collide$item.x
      const copyCollisionY = collide$item.y
      const copyY = $item.y
      const diffX = copyX - copyCollisionX
      const diffY = copyY - copyCollisionY
      collide$item.x = item.x - diffX
      collide$item.y = item.y - diffY
      $item.x = gridsterItemCollide.item().x + diffX
      $item.y = gridsterItemCollide.item().y + diffY
      if (currentGridster.checkCollision(collide$item) || currentGridster.checkCollision($item)) {
        $item.x = copyX
        $item.y = copyY
        collide$item.x = copyCollisionX
        collide$item.y = copyCollisionY
      }
      else {
        gridsterItemCollide.setSize()
        swapedItem = gridsterItemCollide
        if (currentGridster.config.$options().swapWhileDragging) {
          currentGridsterItem.checkItemChanges(currentGridsterItem.$item(), currentGridsterItem.item())
          setSwapItem()
        }
      }
    }
  }

  function swapItems(): void {
    if (currentGridster.config.$options().swap) {
      checkSwapBack()
      checkSwap(currentGridsterItem)
    }
  }

  return {
    destroy,
    swapItems,
    checkSwapBack,
    restoreSwapItem,
    setSwapItem,
    checkSwap,
  }
}
