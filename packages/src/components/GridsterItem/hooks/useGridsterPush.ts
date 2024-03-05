import { ref, shallowRef, unref } from "vue";
import { at } from "@wry-smile/utils";
import { GridsterItemComponentInterface } from "../types/gridsterItem";
import { GridsterComponentInterface } from "../../Gridster/types/girdster";

export type GridsterPush = ReturnType<typeof useGridsterPush>

interface TryPatternType {
  fromEast: ((
    gridsterItemCollide: GridsterItemComponentInterface,
    gridsterItem: GridsterItemComponentInterface
  ) => boolean)[]
  fromWest: ((
    gridsterItemCollide: GridsterItemComponentInterface,
    gridsterItem: GridsterItemComponentInterface
  ) => boolean)[]
  fromNorth: ((
    gridsterItemCollide: GridsterItemComponentInterface,
    gridsterItem: GridsterItemComponentInterface
  ) => boolean)[]
  fromSouth: ((
    gridsterItemCollide: GridsterItemComponentInterface,
    gridsterItem: GridsterItemComponentInterface
  ) => boolean)[]
}

export function useGridsterPush(gridsterItem: GridsterItemComponentInterface, gridster: GridsterComponentInterface,) {
  const pushedItems = shallowRef<GridsterItemComponentInterface[]>([])
  const pushedItemsTemp = shallowRef<GridsterItemComponentInterface[]>([])
  const pushedItemsTempPath = shallowRef<{ x: number, y: number }[][]>([])
  const pushedItemsPath = shallowRef<{ x: number, y: number }[][]>([])
  const pushedItemsOrder = shallowRef<GridsterItemComponentInterface[]>([])
  const tryPattern: TryPatternType = {
    fromEast: [tryEast, trySouth, tryNorth, tryEast],
    fromWest: [tryEast, trySouth, tryNorth, tryWest],
    fromNorth: [trySouth, tryEast, tryWest, tryNorth],
    fromSouth: [tryNorth, tryEast, tryEast, trySouth]
  }

  const fromSouth = 'fromSouth';
  const fromNorth = 'fromNorth';
  const fromEast = 'fromEast';
  const fromWest = 'fromWest';

  const iteration = ref(0)

  function pushItems(direction: string, disabled?: boolean) {
    if (gridster.$options.pushItems && !disabled) {
      pushedItemsOrder.value = []
      iteration.value = 0
      const pushed = push(gridsterItem, direction)

      if (!pushed) {
        restoreTempItems()
      }

      pushedItemsOrder.value = []
      pushedItemsTemp.value = []
      pushedItemsTempPath.value = []

      return pushed
    }
    return false
  }

  function restoreTempItems() {
    let i = unref(pushedItemsTemp).length - 1
    for (; i > -1; i--) {
      removeFromPushedItem(at(unref(pushedItemsTemp), i))
    }
  }

  function restoreItems() {
    let i = 0
    const l: number = unref(pushedItems).length
    let pushedItem: GridsterItemComponentInterface
    for (; i < l; i++) {
      pushedItem = at(unref(pushedItems), i)
      pushedItem.$item.x = pushedItem.item.x || 0
      pushedItem.$item.y = pushedItem.item.y || 0
      pushedItem.setSize()
    }

    pushedItems.value = []
    pushedItemsPath.value = []
  }

  function setPushedItems() {
    let i = 0
    let l = unref(pushedItems).length
    let pushedItem: GridsterItemComponentInterface
    for (; i < l; i++) {
      pushedItem = at(unref(pushedItems), i)
      pushedItem.checkItemChanges(pushedItem.$item, pushedItem.item)
    }

    pushedItems.value = []
    pushedItemsPath.value = []
  }

  function checkPushBack() {
    let i = unref(pushedItems).length - 1
    let change = false
    
    for (; i > -1; i--) {
      if (checkPushedItem(unref(pushedItems)[i], i)) {
        change = true
      }
    }
    if (change)
      checkPushBack()
  }


  function push(gridsterItem: GridsterItemComponentInterface, direction: string) {
    if (unref(iteration) > 100) {
      console.warn('max iteration reached')
      return false
    }

    if (gridster.checkGridCollision(gridsterItem.$item)) {
      return false
    }

    if (direction === '') {
      return false
    }

    const conflicts: GridsterItemComponentInterface[] =
      gridster.findItemsWithItem(gridsterItem.$item)

    const invert = direction === fromNorth || direction === fromWest

    conflicts.sort((a, b) => {
      if (invert) {
        return b.$item.y - a.$item.y || b.$item.x - a.$item.x
      } else {
        return a.$item.y - b.$item.y || a.$item.x - b.$item.x;
      }
    })

    let i = 0
    let itemCollision: GridsterItemComponentInterface
    let makePush = true
    const pushedItems: GridsterItemComponentInterface[] = []
    for (; i < conflicts.length; i++) {
      itemCollision = conflicts[i]
      if (itemCollision === gridsterItem)
        continue

      if (!itemCollision.canBeDragged()) {
        makePush = false
        break
      }

      const p = unref(pushedItemsTemp).indexOf(itemCollision)
      if (p > -1 && unref(pushedItemsTempPath)[p].length > 10) {
        makePush = false
        break
      }

      if (
        tryPattern[direction as keyof TryPatternType][0].call(null, itemCollision, gridsterItem)
      ) {
        pushedItemsOrder.value.push(itemCollision)
        pushedItems.push(itemCollision)
      } else if (
        tryPattern[direction as keyof TryPatternType][1].call(null, itemCollision, gridsterItem)
      ) {
        pushedItemsOrder.value.push(itemCollision)
        pushedItems.push(itemCollision)
      } else if (
        tryPattern[direction as keyof TryPatternType][2].call(null, itemCollision, gridsterItem)
      ) {
        pushedItemsOrder.value.push(itemCollision)
        pushedItems.push(itemCollision)
      } else if (
        tryPattern[direction as keyof TryPatternType][3].call(null, itemCollision, gridsterItem)
      ) {
        pushedItemsOrder.value.push(itemCollision)
        pushedItems.push(itemCollision)
      } else {
        makePush = false
        break
      }
    }

    if (!makePush) {
      i = unref(pushedItemsOrder).lastIndexOf(pushedItems[0])
      if (i > -1) {
        let j = unref(pushedItemsOrder).length - 1

        for (; j >= i; j--) {
          itemCollision = unref(pushedItemsOrder)[j]
          pushedItemsOrder.value.pop()
          removeFromTempPushed(itemCollision)
          removeFromPushedItem(itemCollision)
        }
      }
    }

    iteration.value++

    return makePush
  }


  function trySouth(gridsterItemCollide: GridsterItemComponentInterface, gridsterItem: GridsterItemComponentInterface) {
    if (!gridster.$options.pushDirections.south)
      return false

    addToTempPushed(gridsterItemCollide)
    gridsterItemCollide.$item.y = gridsterItem.$item.y + gridsterItem.$item.rows

    if (push(gridsterItemCollide, fromNorth)) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      return true
    } else {
      removeFromTempPushed(gridsterItemCollide)
    }

    return false
  }

  function tryNorth(gridsterItemCollide: GridsterItemComponentInterface, gridsterItem: GridsterItemComponentInterface) {
    if (!gridster.$options.pushDirections.north) {
      return false
    }

    addToTempPushed(gridsterItemCollide)

    gridsterItemCollide.$item.y =
      gridsterItem.$item.y - gridsterItemCollide.$item.rows

    if (push(gridsterItemCollide, fromSouth)) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      return true
    } else {
      removeFromTempPushed(gridsterItemCollide)
    }

    return false
  }

  function tryEast(gridsterItemCollide: GridsterItemComponentInterface, gridsterItem: GridsterItemComponentInterface) {
    if (!gridster.$options.pushDirections.east)
      return false

    addToTempPushed(gridsterItemCollide)
    gridsterItemCollide.$item.x = gridsterItem.$item.x + gridsterItem.$item.cols

    if (push(gridsterItemCollide, fromWest)) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      return true
    } else {
      removeFromTempPushed(gridsterItemCollide)
    }
    return false
  }

  function tryWest(gridsterItemCollide: GridsterItemComponentInterface, gridsterItem: GridsterItemComponentInterface) {
    if (!gridster.$options.pushDirections.west)
      return false

    addToTempPushed(gridsterItemCollide)
    gridsterItemCollide.$item.x = gridsterItem.$item.x - gridsterItem.$item.cols

    if (push(gridsterItemCollide, fromEast)) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      return true
    } else {
      removeFromTempPushed(gridsterItemCollide)
    }
    return false
  }

  function addToTempPushed(gridsterItem: GridsterItemComponentInterface) {
    let i = unref(pushedItemsTemp).indexOf(gridsterItem)

    if (i === -1) {
      i = unref(pushedItemsTemp).push(gridsterItem) - 1
      unref(pushedItemsTempPath)[i] = []
    }

    unref(pushedItemsTempPath)[i].push({
      x: gridsterItem.$item.y,
      y: gridsterItem.$item.y
    })
  }

  function removeFromTempPushed(gridsterItem: GridsterItemComponentInterface) {
    const i = unref(pushedItemsTemp).indexOf(gridsterItem)
    const tempPosition = unref(pushedItemsTempPath)[i].pop()
    if (!tempPosition)
      return
    gridsterItem.$item.x = tempPosition.x
    gridsterItem.$item.y = tempPosition.y
    gridsterItem.setSize()
    if (!unref(pushedItemsTempPath)[i].length) {
      pushedItemsTemp.value.splice(i, 1)
      pushedItemsTempPath.value.splice(i, 1)
    }
  }

  function addToPushed(gridsterItem: GridsterItemComponentInterface) {


    if (pushedItems.value.indexOf(gridsterItem) < 0) {
      pushedItems.value.push(gridsterItem)
      pushedItemsPath.value.push([
        { x: gridsterItem.item.x || 0, y: gridsterItem.item.y || 0 },
        { x: gridsterItem.$item.x, y: gridsterItem.$item.y },
      ])
    } else {
      const i = pushedItems.value.indexOf(gridsterItem)
      pushedItemsPath.value[i].push({
        x: gridsterItem.$item.x,
        y: gridsterItem.$item.y
      })
    }
  }

  function removeFromPushed(i: number) {
    if (i > -1) {
      pushedItems.value.splice(i, 1)
      pushedItemsPath.value.splice(i, 1)
    }
  }

  function removeFromPushedItem(gridsterItem: GridsterItemComponentInterface) {
    const i = pushedItems.value.indexOf(gridsterItem)

    if (i > -1) {
      unref(pushedItemsPath)[i].pop()
      if (!unref(pushedItemsPath).length) {
        pushedItems.value.splice(i, 1)
        pushedItemsPath.value.splice(i, 1)
      }
    }
  }

  function checkPushedItem(pushedItem: GridsterItemComponentInterface, i: number) {
    const path = unref(pushedItemsPath)[i]
    let j = path.length - 2
    let lastPosition
    let x
    let y
    let change = false

    for (; j > -1; j--) {
      lastPosition = path[j]
      x = pushedItem.$item.x
      y = pushedItem.$item.y
      pushedItem.$item.x = lastPosition.x
      pushedItem.$item.y = lastPosition.y

      if (!unref(gridster).findItemWithItem(pushedItem.$item)) {
        pushedItem.setSize()
        path.splice(j + 1, path.length - j - 1)
        change = true
      } else {
        pushedItem.$item.x = x
        pushedItem.$item.y = y
      }

    }
    if (path.length < 2) {
      removeFromPushed(i)
    }

    return change
  }

  return {
    fromWest,
    fromEast,
    fromNorth,
    fromSouth,
    push,
    pushItems,
    checkPushBack,
    restoreItems,
    setPushedItems
  }
}
