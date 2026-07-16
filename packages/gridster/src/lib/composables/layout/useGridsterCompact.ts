import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterItem } from '../items/createGridsterItem'
import type { GridsterCompactState } from '../store/createGridsterState'
import { CompactType } from '../../config/gridsterConfig'

export function useGridsterCompact(gridster: GridsterCompactState) {
  function destroy(): void {
    // Kept for compatibility with the old service lifecycle.
  }

  function checkCompact(): void {
    const $options = gridster.config.$options()
    if ($options.compactType !== CompactType.None) {
      if ($options.compactType === CompactType.CompactUp) {
        checkCompactMovement('y', -1)
      }
      else if ($options.compactType === CompactType.CompactLeft) {
        checkCompactMovement('x', -1)
      }
      else if ($options.compactType === CompactType.CompactUpAndLeft) {
        checkCompactMovement('y', -1)
        checkCompactMovement('x', -1)
      }
      else if ($options.compactType === CompactType.CompactLeftAndUp) {
        checkCompactMovement('x', -1)
        checkCompactMovement('y', -1)
      }
      else if ($options.compactType === CompactType.CompactRight) {
        checkCompactMovement('x', 1)
      }
      else if ($options.compactType === CompactType.CompactUpAndRight) {
        checkCompactMovement('y', -1)
        checkCompactMovement('x', 1)
      }
      else if ($options.compactType === CompactType.CompactRightAndUp) {
        checkCompactMovement('x', 1)
        checkCompactMovement('y', -1)
      }
      else if ($options.compactType === CompactType.CompactDown) {
        checkCompactMovement('y', 1)
      }
      else if ($options.compactType === CompactType.CompactDownAndLeft) {
        checkCompactMovement('y', 1)
        checkCompactMovement('x', -1)
      }
      else if ($options.compactType === CompactType.CompactDownAndRight) {
        checkCompactMovement('y', 1)
        checkCompactMovement('x', 1)
      }
      else if ($options.compactType === CompactType.CompactLeftAndDown) {
        checkCompactMovement('x', -1)
        checkCompactMovement('y', 1)
      }
      else if ($options.compactType === CompactType.CompactRightAndDown) {
        checkCompactMovement('x', 1)
        checkCompactMovement('y', 1)
      }
      else if ($options.compactType === CompactType.CompactGrid) {
        checkCompactGrid()
      }
    }
  }

  function checkCompactItem(item: GridsterItemConfig): void {
    const $options = gridster.config.$options()
    if ($options.compactType !== CompactType.None) {
      if ($options.compactType === CompactType.CompactUp) {
        moveTillCollision(item, 'y', -1)
      }
      else if ($options.compactType === CompactType.CompactLeft) {
        moveTillCollision(item, 'x', -1)
      }
      else if ($options.compactType === CompactType.CompactUpAndLeft) {
        moveTillCollision(item, 'y', -1)
        moveTillCollision(item, 'x', -1)
      }
      else if ($options.compactType === CompactType.CompactLeftAndUp) {
        moveTillCollision(item, 'x', -1)
        moveTillCollision(item, 'y', -1)
      }
      else if ($options.compactType === CompactType.CompactUpAndRight) {
        moveTillCollision(item, 'y', -1)
        moveTillCollision(item, 'x', 1)
      }
      else if ($options.compactType === CompactType.CompactDown) {
        moveTillCollision(item, 'y', 1)
      }
      else if ($options.compactType === CompactType.CompactDownAndLeft) {
        moveTillCollision(item, 'y', 1)
        moveTillCollision(item, 'x', -1)
      }
      else if ($options.compactType === CompactType.CompactLeftAndDown) {
        moveTillCollision(item, 'x', -1)
        moveTillCollision(item, 'y', 1)
      }
      else if ($options.compactType === CompactType.CompactDownAndRight) {
        moveTillCollision(item, 'y', 1)
        moveTillCollision(item, 'x', 1)
      }
      else if ($options.compactType === CompactType.CompactRightAndDown) {
        moveTillCollision(item, 'x', 1)
        moveTillCollision(item, 'y', 1)
      }
      else if ($options.compactType === CompactType.CompactGrid) {
        moveToGridPosition(item)
      }
    }
  }

  function checkCompactMovement(direction: 'x' | 'y', delta: number): void {
    let widgetMoved = false
    gridster.runtime.grid.forEach((widget: GridsterItem) => {
      if (widget.$item().compactEnabled !== false) {
        const moved = moveTillCollision(widget.$item(), direction, delta)
        if (moved) {
          widgetMoved = true
          widget.item()[direction] = widget.$item()[direction]
          widget.itemChanged()
        }
      }
    })
    if (widgetMoved) {
      checkCompact()
    }
  }

  function moveTillCollision(item: GridsterItemConfig, direction: 'x' | 'y', delta: number): boolean {
    item[direction] += delta
    if (gridster.checkCollision(item)) {
      item[direction] -= delta
      return false
    }
    else {
      moveTillCollision(item, direction, delta)
      return true
    }
  }

  function checkCompactGrid(): void {
    const sortedItems = gridster.runtime.grid
      .filter((widget: GridsterItem) => widget.$item().compactEnabled !== false)
      .sort((a: GridsterItem, b: GridsterItem) => {
        if (a.$item().y !== b.$item().y) {
          return a.$item().y - b.$item().y
        }
        return a.$item().x - b.$item().x
      })

    let currentY = 0
    let currentX = 0
    let maxYInRow = 0

    sortedItems.forEach((widget: GridsterItem) => {
      const item = widget.$item()

      if (currentX + item.cols > gridster.columns) {
        currentY = maxYInRow
        currentX = 0
        maxYInRow = currentY
      }

      const oldX = item.x
      const oldY = item.y
      item.x = currentX
      item.y = currentY

      if (oldX !== item.x || oldY !== item.y) {
        widget.item().x = item.x
        widget.item().y = item.y
        widget.itemChanged()
      }

      currentX += item.cols
      maxYInRow = Math.max(maxYInRow, currentY + item.rows)
    })
  }

  function moveToGridPosition(item: GridsterItemConfig): void {
    let currentY = 0
    let currentX = 0
    let maxYInRow = 0

    const sortedItems = gridster.runtime.grid
      .filter((widget: GridsterItem) => widget.$item() !== item)
      .sort((a: GridsterItem, b: GridsterItem) => {
        if (a.$item().y !== b.$item().y) {
          return a.$item().y - b.$item().y
        }
        return a.$item().x - b.$item().x
      })

    for (const widget of sortedItems) {
      const existingItem = widget.$item()

      if (currentX + existingItem.cols > gridster.columns) {
        currentY = maxYInRow
        currentX = 0
        maxYInRow = currentY
      }

      if (
        currentY < existingItem.y + existingItem.rows
        && currentY + item.rows > existingItem.y
        && currentX < existingItem.x + existingItem.cols
        && currentX + item.cols > existingItem.x
      ) {
        currentX = existingItem.x + existingItem.cols
        currentY = existingItem.y
        maxYInRow = Math.max(maxYInRow, currentY + existingItem.rows)
      }
      else {
        currentX += existingItem.cols
        maxYInRow = Math.max(maxYInRow, currentY + existingItem.rows)
      }
    }

    if (currentX + item.cols > gridster.columns) {
      currentY = maxYInRow
      currentX = 0
    }

    item.x = currentX
    item.y = currentY
  }

  return {
    destroy,
    checkCompact,
    checkCompactItem,
    checkCompactMovement,
    moveTillCollision,
    checkCompactGrid,
    moveToGridPosition,
  }
}

export type GridsterCompact = ReturnType<typeof useGridsterCompact>
