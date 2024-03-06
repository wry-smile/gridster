import type { ShallowRef, UnwrapNestedRefs } from 'vue'
import { unref } from 'vue'
import { CompactTypeEnum } from '../enum'
import type { Gridster$OptionsType } from '../types/options'
import type { GridsterItemComponentInterface } from '@/components/GridsterItem/types/gridsterItem'
import type { GridsterItemType } from '@/components/GridsterItem/types/props'

interface UseGridsterCompactParamsType {
  $options: UnwrapNestedRefs<Gridster$OptionsType>
  grids: ShallowRef<GridsterItemComponentInterface[]>
  checkCollision: (item: GridsterItemType) => GridsterItemComponentInterface | boolean
}

export type GridsterCompact = ReturnType<typeof useGridsterCompact>

export function useGridsterCompact({ $options, grids, checkCollision }: UseGridsterCompactParamsType) {
  function checkCompact() {
    const { compactType } = $options
    if (compactType !== CompactTypeEnum.None) {
      if (compactType === CompactTypeEnum.CompactUp) {
        checkCompactMovement('y', -1)
      }
      else if (compactType === CompactTypeEnum.CompactLeft) {
        checkCompactMovement('x', -1)
      }
      else if (compactType === CompactTypeEnum.CompactUpAndLeft) {
        checkCompactMovement('y', -1)
        checkCompactMovement('x', -1)
      }
      else if (compactType === CompactTypeEnum.CompactLeftAndUp) {
        checkCompactMovement('y', -1)
        checkCompactMovement('x', -1)
      }
      else if (compactType === CompactTypeEnum.CompactRight) {
        checkCompactMovement('x', 1)
      }
      else if (compactType === CompactTypeEnum.CompactUpAndRight) {
        checkCompactMovement('y', -1)
        checkCompactMovement('x', 1)
      }
      else if (compactType === CompactTypeEnum.CompactRightAndUp) {
        checkCompactMovement('y', -1)
        checkCompactMovement('x', 1)
      }
      else if (compactType === CompactTypeEnum.CompactDown) {
        checkCompactMovement('y', 1)
      }
      else if (compactType === CompactTypeEnum.CompactDownAndLeft) {
        checkCompactMovement('y', 1)
        checkCompactMovement('x', -1)
      }
      else if (compactType === CompactTypeEnum.CompactLeftAndDown) {
        checkCompactMovement('y', 1)
        checkCompactMovement('x', -1)
      }
      else if (compactType === CompactTypeEnum.CompactDownAndRight) {
        checkCompactMovement('y', 1)
        checkCompactMovement('x', 1)
      }
      else if (compactType === CompactTypeEnum.CompactRightAndDown) {
        checkCompactMovement('y', 1)
        checkCompactMovement('x', 1)
      }
    }
  }

  function checkCompactItem(item: GridsterItemType) {
    const { compactType } = $options
    if (compactType !== CompactTypeEnum.None) {
      if (compactType === CompactTypeEnum.CompactUp) {
        moveTillCollision(item, 'y', -1)
      }
      else if (compactType === CompactTypeEnum.CompactLeft) {
        moveTillCollision(item, 'x', -1)
      }
      else if (compactType === CompactTypeEnum.CompactUpAndLeft) {
        moveTillCollision(item, 'y', -1)
        moveTillCollision(item, 'x', -1)
      }
      else if (compactType === CompactTypeEnum.CompactLeftAndUp) {
        moveTillCollision(item, 'y', -1)
        moveTillCollision(item, 'x', -1)
      }
      else if (compactType === CompactTypeEnum.CompactUpAndRight) {
        moveTillCollision(item, 'y', -1)
        moveTillCollision(item, 'x', 1)
      }
      else if (compactType === CompactTypeEnum.CompactRightAndUp) {
        moveTillCollision(item, 'y', -1)
        moveTillCollision(item, 'x', 1)
      }
      else if (compactType === CompactTypeEnum.CompactDown) {
        moveTillCollision(item, 'y', 1)
      }
      else if (compactType === CompactTypeEnum.CompactDownAndLeft) {
        moveTillCollision(item, 'y', 1)
        moveTillCollision(item, 'x', -1)
      }
      else if (compactType === CompactTypeEnum.CompactLeftAndDown) {
        moveTillCollision(item, 'y', 1)
        moveTillCollision(item, 'x', -1)
      }
      else if (compactType === CompactTypeEnum.CompactDownAndRight) {
        moveTillCollision(item, 'y', 1)
        moveTillCollision(item, 'x', 1)
      }
      else if (compactType === CompactTypeEnum.CompactRightAndDown) {
        moveTillCollision(item, 'y', 1)
        moveTillCollision(item, 'x', 1)
      }
    }
  }

  function checkCompactMovement(direction: 'x' | 'y', delta: number) {
    let widgetMoved = false
    unref(grids).forEach((widget) => {
      if (widget.$item.compactEnabled !== false) {
        const moved = moveTillCollision(widget.$item, direction, delta)

        if (moved) {
          widgetMoved = true
          widget.updateItem({ [direction]: widget.$item[direction] })
          widget.itemChanged()
        }
      }
    })

    if (widgetMoved)
      checkCompact()
  }

  function moveTillCollision(item: GridsterItemType, direction: 'x' | 'y', delta: number) {
    item[direction] += delta
    if (checkCollision(item)) {
      item[direction] -= delta
      return false
    }
    else {
      moveTillCollision(item, direction, delta)
      return true
    }
  }

  return {
    checkCompact,
    checkCompactItem,
  }
}
