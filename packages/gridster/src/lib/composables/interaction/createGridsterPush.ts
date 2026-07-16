import type { GridsterItem } from '../items/createGridsterItem'
import type { Gridster } from '../store/createGridsterStore'

interface GridsterPushPosition {
  x: number
  y: number
}

export interface GridsterPush {
  fromSouth: string
  fromNorth: string
  fromEast: string
  fromWest: string
  destroy: () => void
  pushItems: (direction: string, disable?: boolean) => boolean
  restoreTempItems: () => void
  restoreItems: () => void
  setPushedItems: () => void
  checkPushBack: () => void
}

export function createGridsterPush(gridsterItem: GridsterItem): GridsterPush {
  const fromSouth = 'fromSouth'
  const fromNorth = 'fromNorth'
  const fromEast = 'fromEast'
  const fromWest = 'fromWest'
  let pushedItems: GridsterItem[] = []
  let pushedItemsTemp: GridsterItem[] = []
  let pushedItemsTempPath: GridsterPushPosition[][] = []
  let pushedItemsPath: GridsterPushPosition[][] = []
  let currentGridster: Gridster = gridsterItem.gridster
  let currentGridsterItem: GridsterItem = gridsterItem
  let pushedItemsOrder: GridsterItem[] = []
  let iteration = 0

  const tryPattern = {
    fromEast: [tryWest, trySouth, tryNorth],
    fromWest: [tryEast, trySouth, tryNorth],
    fromNorth: [trySouth, tryEast, tryWest],
    fromSouth: [tryNorth, tryEast, tryWest],
  }

  function destroy(): void {
    currentGridster = currentGridsterItem = null!
  }

  function pushItems(direction: string, disable?: boolean): boolean {
    if (currentGridster.config.$options().pushItems && !disable) {
      pushedItemsOrder = []
      iteration = 0
      const pushed = push(currentGridsterItem, direction)
      if (!pushed) {
        restoreTempItems()
      }
      pushedItemsOrder = []
      pushedItemsTemp = []
      pushedItemsTempPath = []
      return pushed
    }
    else {
      return false
    }
  }

  function restoreTempItems(): void {
    let i = pushedItemsTemp.length - 1
    for (; i > -1; i--) {
      removeFromTempPushed(pushedItemsTemp[i])
    }
  }

  function restoreItems(): void {
    let i = 0
    const l: number = pushedItems.length
    let pushedItem: GridsterItem
    for (; i < l; i++) {
      pushedItem = pushedItems[i]
      pushedItem.$item().x = pushedItem.item().x || 0
      pushedItem.$item().y = pushedItem.item().y || 0
      pushedItem.setSize()
    }
    pushedItems = []
    pushedItemsPath = []
  }

  function setPushedItems(): void {
    let i = 0
    const l: number = pushedItems.length
    let pushedItem: GridsterItem
    for (; i < l; i++) {
      pushedItem = pushedItems[i]
      pushedItem.checkItemChanges(pushedItem.$item(), pushedItem.item())
    }
    pushedItems = []
    pushedItemsPath = []
  }

  function checkPushBack(): void {
    let i: number = pushedItems.length - 1
    let change = false
    for (; i > -1; i--) {
      if (checkPushedItem(pushedItems[i], i)) {
        change = true
      }
    }
    if (change) {
      checkPushBack()
    }
  }

  function push(item: GridsterItem, direction: string): boolean {
    if (iteration > 100) {
      console.warn('max iteration reached')
      return false
    }
    if (currentGridster.checkGridCollision(item.$item())) {
      return false
    }
    if (direction === '') {
      return false
    }
    const conflicts: GridsterItem[] = currentGridster.findItemsWithItem(item.$item())
    const invert = direction === fromNorth || direction === fromWest
    conflicts.sort((a, b) => {
      if (invert) {
        return b.$item().y - a.$item().y || b.$item().x - a.$item().x
      }
      else {
        return a.$item().y - b.$item().y || a.$item().x - b.$item().x
      }
    })
    let i = 0
    let itemCollision: GridsterItem
    let makePush = true
    const pushedItemsLocal: GridsterItem[] = []
    for (; i < conflicts.length; i++) {
      itemCollision = conflicts[i]
      if (itemCollision === currentGridsterItem) {
        continue
      }
      if (!itemCollision.canBeDragged()) {
        makePush = false
        break
      }
      const p = pushedItemsTemp.indexOf(itemCollision)
      if (p > -1 && pushedItemsTempPath[p].length > 10) {
        makePush = false
        break
      }
      const pattern = tryPattern[direction as keyof typeof tryPattern]
      if (pattern[0](itemCollision, item)) {
        pushedItemsOrder.push(itemCollision)
        pushedItemsLocal.push(itemCollision)
      }
      else if (pattern[1](itemCollision, item)) {
        pushedItemsOrder.push(itemCollision)
        pushedItemsLocal.push(itemCollision)
      }
      else if (pattern[2](itemCollision, item)) {
        pushedItemsOrder.push(itemCollision)
        pushedItemsLocal.push(itemCollision)
      }
      else {
        makePush = false
        break
      }
    }
    if (!makePush) {
      i = pushedItemsOrder.lastIndexOf(pushedItemsLocal[0])
      if (i > -1) {
        let j = pushedItemsOrder.length - 1
        for (; j >= i; j--) {
          itemCollision = pushedItemsOrder[j]
          pushedItemsOrder.pop()
          removeFromTempPushed(itemCollision)
          removeFromPushedItem(itemCollision)
        }
      }
    }
    iteration++
    return makePush
  }

  function trySouth(gridsterItemCollide: GridsterItem, item: GridsterItem): boolean {
    if (!currentGridster.config.$options().pushDirections.south) {
      return false
    }
    addToTempPushed(gridsterItemCollide)
    gridsterItemCollide.$item().y = item.$item().y + item.$item().rows
    if (push(gridsterItemCollide, fromNorth)) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      return true
    }
    else {
      removeFromTempPushed(gridsterItemCollide)
    }
    return false
  }

  function tryNorth(gridsterItemCollide: GridsterItem, item: GridsterItem): boolean {
    if (!currentGridster.config.$options().pushDirections.north) {
      return false
    }
    addToTempPushed(gridsterItemCollide)
    gridsterItemCollide.$item().y = item.$item().y - gridsterItemCollide.$item().rows
    if (push(gridsterItemCollide, fromSouth)) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      return true
    }
    else {
      removeFromTempPushed(gridsterItemCollide)
    }
    return false
  }

  function tryEast(gridsterItemCollide: GridsterItem, item: GridsterItem): boolean {
    if (!currentGridster.config.$options().pushDirections.east) {
      return false
    }
    addToTempPushed(gridsterItemCollide)
    gridsterItemCollide.$item().x = item.$item().x + item.$item().cols
    if (push(gridsterItemCollide, fromWest)) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      return true
    }
    else {
      removeFromTempPushed(gridsterItemCollide)
    }
    return false
  }

  function tryWest(gridsterItemCollide: GridsterItem, item: GridsterItem): boolean {
    if (!currentGridster.config.$options().pushDirections.west) {
      return false
    }
    addToTempPushed(gridsterItemCollide)
    gridsterItemCollide.$item().x = item.$item().x - gridsterItemCollide.$item().cols
    if (push(gridsterItemCollide, fromEast)) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      return true
    }
    else {
      removeFromTempPushed(gridsterItemCollide)
    }
    return false
  }

  function addToTempPushed(item: GridsterItem): void {
    let i = pushedItemsTemp.indexOf(item)
    if (i === -1) {
      i = pushedItemsTemp.push(item) - 1
      pushedItemsTempPath[i] = []
    }
    pushedItemsTempPath[i].push({
      x: item.$item().x,
      y: item.$item().y,
    })
  }

  function removeFromTempPushed(item: GridsterItem): void {
    const i = pushedItemsTemp.indexOf(item)
    const tempPosition = pushedItemsTempPath[i].pop()
    if (!tempPosition) {
      return
    }
    item.$item().x = tempPosition.x
    item.$item().y = tempPosition.y
    item.setSize()
    if (!pushedItemsTempPath[i].length) {
      pushedItemsTemp.splice(i, 1)
      pushedItemsTempPath.splice(i, 1)
    }
  }

  function addToPushed(item: GridsterItem): void {
    if (!pushedItems.includes(item)) {
      pushedItems.push(item)
      pushedItemsPath.push([
        { x: item.item().x || 0, y: item.item().y || 0 },
        { x: item.$item().x, y: item.$item().y },
      ])
    }
    else {
      const i = pushedItems.indexOf(item)
      pushedItemsPath[i].push({
        x: item.$item().x,
        y: item.$item().y,
      })
    }
  }

  function removeFromPushed(i: number): void {
    if (i > -1) {
      pushedItems.splice(i, 1)
      pushedItemsPath.splice(i, 1)
    }
  }

  function removeFromPushedItem(item: GridsterItem): void {
    const i = pushedItems.indexOf(item)
    if (i > -1) {
      pushedItemsPath[i].pop()
      if (!pushedItemsPath.length) {
        pushedItems.splice(i, 1)
        pushedItemsPath.splice(i, 1)
      }
    }
  }

  function checkPushedItem(pushedItem: GridsterItem, i: number): boolean {
    const path = pushedItemsPath[i]
    let j = path.length - 2
    let lastPosition
    let x
    let y
    let change = false
    for (; j > -1; j--) {
      lastPosition = path[j]
      x = pushedItem.$item().x
      y = pushedItem.$item().y
      pushedItem.$item().x = lastPosition.x
      pushedItem.$item().y = lastPosition.y
      if (!currentGridster.findItemWithItem(pushedItem.$item())) {
        pushedItem.setSize()
        path.splice(j + 1, path.length - j - 1)
        change = true
      }
      else {
        pushedItem.$item().x = x
        pushedItem.$item().y = y
      }
    }
    if (path.length < 2) {
      removeFromPushed(i)
    }
    return change
  }

  return {
    fromSouth,
    fromNorth,
    fromEast,
    fromWest,
    destroy,
    pushItems,
    restoreTempItems,
    restoreItems,
    setPushedItems,
    checkPushBack,
  }
}
