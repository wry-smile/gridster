import type { Gridster } from './gridster'
import type { GridsterItem } from './gridsterItem'

export class GridsterSwap {
  private swapedItem: GridsterItem | undefined
  private gridster: Gridster

  constructor(private gridsterItem: GridsterItem) {
    this.gridster = gridsterItem.gridster
  }

  destroy(): void {
    this.gridster = this.gridsterItem = this.swapedItem = null!
  }

  swapItems(): void {
    if (this.gridster.$options().swap) {
      this.checkSwapBack()
      this.checkSwap(this.gridsterItem)
    }
  }

  checkSwapBack(): void {
    if (this.swapedItem) {
      const $item = this.swapedItem.$item.value
      const item = this.swapedItem.item.value
      const x: number = $item.x
      const y: number = $item.y
      $item.x = item.x || 0
      $item.y = item.y || 0
      if (this.gridster.checkCollision($item)) {
        $item.x = x
        $item.y = y
      }
      else {
        this.swapedItem.setSize()
        this.gridsterItem.$item.value.x = this.gridsterItem.item.value.x || 0
        this.gridsterItem.$item.value.y = this.gridsterItem.item.value.y || 0
        this.swapedItem = undefined
      }
    }
  }

  restoreSwapItem(): void {
    if (this.swapedItem) {
      const $item = this.swapedItem.$item.value
      const item = this.swapedItem.item.value
      $item.x = item.x || 0
      $item.y = item.y || 0
      this.swapedItem.setSize()
      this.swapedItem = undefined
    }
  }

  setSwapItem(): void {
    if (this.swapedItem) {
      this.swapedItem.checkItemChanges(this.swapedItem.$item.value, this.swapedItem.item.value)
      this.swapedItem = undefined
    }
  }

  checkSwap(pushedBy: GridsterItem): void {
    const $item = pushedBy.$item.value
    const item = pushedBy.item.value
    let gridsterItemCollision
    if (this.gridster.$options().swapWhileDragging) {
      gridsterItemCollision = this.gridster.checkCollisionForSwaping($item)
    }
    else {
      gridsterItemCollision = this.gridster.checkCollision($item)
    }
    if (gridsterItemCollision && gridsterItemCollision !== true && gridsterItemCollision.canBeDragged()) {
      const gridsterItemCollide: GridsterItem = gridsterItemCollision
      const collide$item = gridsterItemCollide.$item.value
      const copyX = $item.x
      const copyCollisionX = collide$item.x
      const copyCollisionY = collide$item.y
      const copyY = $item.y
      const diffX = copyX - copyCollisionX
      const diffY = copyY - copyCollisionY
      collide$item.x = item.x - diffX
      collide$item.y = item.y - diffY
      $item.x = gridsterItemCollide.item.value.x + diffX
      $item.y = gridsterItemCollide.item.value.y + diffY
      if (this.gridster.checkCollision(collide$item) || this.gridster.checkCollision($item)) {
        $item.x = copyX
        $item.y = copyY
        collide$item.x = copyCollisionX
        collide$item.y = copyCollisionY
      }
      else {
        gridsterItemCollide.setSize()
        this.swapedItem = gridsterItemCollide
        if (this.gridster.$options().swapWhileDragging) {
          this.gridsterItem.checkItemChanges(this.gridsterItem.$item.value, this.gridsterItem.item.value)
          this.setSwapItem()
        }
      }
    }
  }
}
