import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterItem } from '../items/createGridsterItem'
import type { Gridster } from '../store/createGridsterStore'

export interface GridsterPushResize {
  fromSouth: string
  fromNorth: string
  fromEast: string
  fromWest: string
  destroy: () => void
  pushItems: (direction: string) => boolean
  restoreItems: () => void
  setPushedItems: () => void
  checkPushBack: () => void
}

export function createGridsterPushResize(gridsterItem: GridsterItem): GridsterPushResize {
  const fromSouth = 'fromSouth'
  const fromNorth = 'fromNorth'
  const fromEast = 'fromEast'
  const fromWest = 'fromWest'
  let pushedItems: GridsterItem[] = []
  let pushedItemsPath: GridsterItemConfig[][] = []
  let currentGridster: Gridster = gridsterItem.gridster
  let currentGridsterItem: GridsterItem = gridsterItem

  const tryPattern = {
    fromEast: tryWest,
    fromWest: tryEast,
    fromNorth: trySouth,
    fromSouth: tryNorth,
  }

  function destroy(): void {
    currentGridster = currentGridsterItem = null!
  }

  function pushItems(direction: string): boolean {
    if (currentGridster.config.$options().pushResizeItems) {
      return push(currentGridsterItem, direction)
    }
    else {
      return false
    }
  }

  function restoreItems(): void {
    let i = 0
    const l: number = pushedItems.length
    let pushedItem: GridsterItem
    for (; i < l; i++) {
      pushedItem = pushedItems[i]
      const $item = pushedItem.$item()
      const item = pushedItem.item()
      $item.x = item.x || 0
      $item.y = item.y || 0
      $item.cols = item.cols || 1
      $item.row = item.row || 1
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
    const gridsterItemCollision: GridsterItem | boolean = currentGridster.checkCollision(item.$item())
    if (
      gridsterItemCollision
      && gridsterItemCollision !== true
      && gridsterItemCollision !== currentGridsterItem
      && gridsterItemCollision.canBeResized()
    ) {
      if (tryPattern[direction as keyof typeof tryPattern](gridsterItemCollision, item, direction)) {
        return true
      }
    }
    else if (gridsterItemCollision === false) {
      return true
    }
    return false
  }

  function trySouth(gridsterItemCollide: GridsterItem, item: GridsterItem, direction: string): boolean {
    const $item = gridsterItemCollide.$item()
    const backUpY = $item.y
    const backUpRows = $item.rows
    $item.y = item.$item().y + item.$item().rows
    $item.rows = backUpRows + backUpY - $item.y
    if (!currentGridster.checkCollisionTwoItems($item, item.$item()) && !currentGridster.checkGridCollision($item)) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      push(item, direction)
      return true
    }
    else {
      $item.y = backUpY
      $item.rows = backUpRows
    }
    return false
  }

  function tryNorth(gridsterItemCollide: GridsterItem, item: GridsterItem, direction: string): boolean {
    const $item = gridsterItemCollide.$item()
    const backUpRows = $item.rows
    $item.rows = item.$item().y - $item.y
    if (!currentGridster.checkCollisionTwoItems($item, item.$item()) && !currentGridster.checkGridCollision($item)) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      push(item, direction)
      return true
    }
    else {
      $item.rows = backUpRows
    }
    return false
  }

  function tryEast(gridsterItemCollide: GridsterItem, item: GridsterItem, direction: string): boolean {
    const $item = gridsterItemCollide.$item()
    const backUpX = $item.x
    const backUpCols = $item.cols
    $item.x = item.$item().x + item.$item().cols
    $item.cols = backUpCols + backUpX - $item.x
    if (!currentGridster.checkCollisionTwoItems($item, item.$item()) && !currentGridster.checkGridCollision($item)) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      push(item, direction)
      return true
    }
    else {
      $item.x = backUpX
      $item.cols = backUpCols
    }
    return false
  }

  function tryWest(gridsterItemCollide: GridsterItem, item: GridsterItem, direction: string): boolean {
    const $item = gridsterItemCollide.$item()
    const backUpCols = $item.cols
    $item.cols = item.$item().x - $item.x
    if (!currentGridster.checkCollisionTwoItems($item, item.$item()) && !currentGridster.checkGridCollision($item)) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      push(item, direction)
      return true
    }
    else {
      $item.cols = backUpCols
    }
    return false
  }

  function addToPushed(item: GridsterItem): void {
    const sourceItem = item.item()
    const $item = item.$item()
    if (!pushedItems.includes(item)) {
      pushedItems.push(item)
      pushedItemsPath.push([
        {
          x: sourceItem.x || 0,
          y: sourceItem.y || 0,
          cols: sourceItem.cols || 0,
          rows: sourceItem.rows || 0,
        },
        {
          x: $item.x,
          y: $item.y,
          cols: $item.cols,
          rows: $item.rows,
        },
      ])
    }
    else {
      const i = pushedItems.indexOf(item)
      pushedItemsPath[i].push({
        x: $item.x,
        y: $item.y,
        cols: $item.cols,
        rows: $item.rows,
      })
    }
  }

  function removeFromPushed(i: number): void {
    if (i > -1) {
      pushedItems.splice(i, 1)
      pushedItemsPath.splice(i, 1)
    }
  }

  function checkPushedItem(pushedItem: GridsterItem, i: number): boolean {
    const path = pushedItemsPath[i]
    const $item = pushedItem.$item()
    for (let j = path.length - 2; j > -1; j--) {
      const lastPosition = path[j]
      const x = $item.x
      const y = $item.y
      const cols = $item.cols
      const rows = $item.rows
      $item.x = lastPosition.x
      $item.y = lastPosition.y
      $item.cols = lastPosition.cols
      $item.rows = lastPosition.rows
      if (!currentGridster.findItemWithItem($item)) {
        pushedItem.setSize()
        path.splice(j + 1, path.length - 1 - j)
      }
      else {
        $item.x = x
        $item.y = y
        $item.cols = cols
        $item.rows = rows
      }
    }
    if (path.length < 2) {
      removeFromPushed(i)
      return true
    }
    return false
  }

  return {
    fromSouth,
    fromNorth,
    fromEast,
    fromWest,
    destroy,
    pushItems,
    restoreItems,
    setPushedItems,
    checkPushBack,
  }
}
