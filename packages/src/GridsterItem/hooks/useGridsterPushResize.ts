import type { GridsterComponentInterface } from '../../Gridster/types/girdster'
import type { GridsterItemComponentInterface } from '../types/gridsterItem'
import type { GridsterItemType } from '../types/props'
import { at } from '@wry-smile/utils'

export type GridsterPushResize = ReturnType<typeof useGridsterPushResize>

export function useGridsterPushResize(gridsterItem: GridsterItemComponentInterface, gridster: GridsterComponentInterface) {
  const fromSouth = 'fromSouth'
  const fromNorth = 'fromNorth'
  const fromEast = 'fromEast'
  const fromWest = 'fromWest'
  let pushedItems: GridsterItemComponentInterface[] = []
  let pushedItemsPath: GridsterItemType[][] = []
  const tryPattern = {
    fromEast: tryEast,
    fromWest: tryWest,
    fromNorth: tryNorth,
    fromSouth: trySouth,
  }

  function pushItems(direction: string): boolean {
    if (gridster.$options.pushResizeItems)
      return push(gridsterItem, direction)
    else
      return false
  }

  function restoreItems() {
    let i = 0
    const l = pushedItems.length
    let pushedItem: GridsterItemComponentInterface

    for (; i < l; i++) {
      pushedItem = at(pushedItems, i)
      pushedItem.$item.x = pushedItem.item.x || 0
      pushedItem.$item.y = pushedItem.item.y || 0
      pushedItem.$item.cols = pushedItem.item.cols || 1
      pushedItem.$item.row = pushedItem.item.row || 1
      pushedItem.setSize()
    }

    pushedItems = []
    pushedItemsPath = []
  }

  function setPushedItems() {
    let i = 0
    const l = pushedItems.length
    let pushedItem: GridsterItemComponentInterface
    for (; i < l; i++) {
      pushedItem = at(pushedItems, i)
      pushedItem.checkItemChanges(pushedItem.$item, pushedItem.item)
    }
    pushedItems = []
    pushedItemsPath = []
  }

  function checkPushBack() {
    let i = pushedItems.length - 1
    let change = false
    for (; i > -1; i--) {
      if (checkPushedItem(at(pushedItems, i), i))
        change = true
    }
    if (change)
      checkPushBack()
  }

  function push(gridsterItem: GridsterItemComponentInterface, direction: string) {
    const gridsterItemCollision
      = gridster.checkCollision(gridsterItem.$item)

    if (
      gridsterItemCollision
      && gridsterItemCollision !== true
      && gridsterItemCollision !== gridsterItem
      && gridsterItemCollision.canBeResized()
    ) {
      if (
        tryPattern[direction as keyof typeof tryPattern].call(null, gridsterItemCollision, gridsterItem, direction)
      )
        return true
    }
    else if (gridsterItemCollision === false) {
      return true
    }

    return false
  }

  function trySouth(
    gridsterItemCollide: GridsterItemComponentInterface,
    gridsterItem: GridsterItemComponentInterface,
    direction: string,
  ) {
    const backUpY = gridsterItemCollide.$item.y
    const backUpRows = gridsterItemCollide.$item.rows
    gridsterItemCollide.$item.y
      = gridsterItem.$item.y + gridsterItem.$item.rows
    gridsterItemCollide.$item.rows
      = backUpRows + backUpY - gridsterItemCollide.$item.y

    if (
      !gridster.checkCollisionTwoItems(
        gridsterItemCollide.$item,
        gridsterItem.$item,
      )
      && !gridster.checkGridCollision(gridsterItemCollide.$item)
    ) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      push(gridsterItem, direction)
      return true
    }
    else {
      gridsterItemCollide.$item.y = backUpY
      gridsterItemCollide.$item.rows = backUpRows
    }

    return false
  }

  function tryNorth(
    gridsterItemCollide: GridsterItemComponentInterface,
    gridsterItem: GridsterItemComponentInterface,
    direction: string,
  ) {
    const backUpRows = gridsterItemCollide.$item.rows
    gridsterItemCollide.$item.rows
      = gridsterItem.$item.y - gridsterItemCollide.$item.y

    if (
      !gridster.checkCollisionTwoItems(
        gridsterItemCollide.$item,
        gridsterItem.$item,
      )
      && !gridster.checkGridCollision(gridsterItemCollide.$item)
    ) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      push(gridsterItem, direction)
      return true
    }
    else {
      gridsterItemCollide.$item.rows = backUpRows
    }
    return false
  }

  function tryEast(
    gridsterItemCollide: GridsterItemComponentInterface,
    gridsterItem: GridsterItemComponentInterface,
    direction: string,
  ) {
    const backUpx = gridsterItemCollide.$item.x
    const backUpCols = gridsterItemCollide.$item.cols
    gridsterItemCollide.$item.x
      = gridsterItem.$item.x + gridsterItem.$item.cols
    gridsterItemCollide.$item.cols
      = backUpCols + backUpx - gridsterItemCollide.$item.x

    if (
      !gridster.checkCollisionTwoItems(
        gridsterItemCollide.$item,
        gridsterItem.$item,
      )
      && !gridster.checkGridCollision(gridsterItemCollide.$item)
    ) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      push(gridsterItem, direction)
      return true
    }
    else {
      gridsterItemCollide.$item.x = backUpx
      gridsterItemCollide.$item.cols = backUpCols
    }

    return false
  }

  function tryWest(
    gridsterItemCollide: GridsterItemComponentInterface,
    gridsterItem: GridsterItemComponentInterface,
    direction: string,
  ) {
    const backUpCols = gridsterItemCollide.$item.cols
    gridsterItemCollide.$item.cols
      = gridsterItem.$item.x - gridsterItemCollide.$item.x
    if (
      !gridster.checkCollisionTwoItems(
        gridsterItemCollide.$item,
        gridsterItem.$item,
      )
      && !gridster.checkGridCollision(gridsterItemCollide.$item)
    ) {
      gridsterItemCollide.setSize()
      addToPushed(gridsterItemCollide)
      push(gridsterItem, direction)
      return true
    }
    else {
      gridsterItemCollide.$item.cols = backUpCols
    }
    return false
  }

  function addToPushed(gridsterItem: GridsterItemComponentInterface) {
    if (!pushedItems.includes(gridsterItem)) {
      pushedItems.push(gridsterItem)
      pushedItemsPath.push([
        {
          x: gridsterItem.item.x || 0,
          y: gridsterItem.item.y || 0,
          cols: gridsterItem.item.cols || 0,
          rows: gridsterItem.item.rows || 0,
        },
        {
          x: gridsterItem.$item.x,
          y: gridsterItem.$item.y,
          cols: gridsterItem.$item.cols,
          rows: gridsterItem.$item.rows,
        },
      ])
    }
    else {
      const i = pushedItems.indexOf(gridsterItem)
      pushedItemsPath[i].push({
        x: gridsterItem.$item.x,
        y: gridsterItem.$item.y,
        cols: gridsterItem.$item.cols,
        rows: gridsterItem.$item.rows,
      })
    }
  }

  function removeFromPushed(i: number) {
    if (i > -1) {
      pushedItems.splice(i, 1)
      pushedItemsPath.splice(i, 1)
    }
  }

  function checkPushedItem(pushedItem: GridsterItemComponentInterface, i: number) {
    const path = pushedItemsPath[i]
    let j = path.length - 2
    let lastPosition: { x: number, y: number, cols: number, rows: number }
    let x
    let y
    let cols
    let rows
    for (; j > -1; j--) {
      lastPosition = path[j]
      x = pushedItem.$item.x
      y = pushedItem.$item.y
      cols = pushedItem.$item.cols
      rows = pushedItem.$item.rows
      pushedItem.$item.x = lastPosition.x
      pushedItem.$item.y = lastPosition.y
      pushedItem.$item.cols = lastPosition.cols
      pushedItem.$item.rows = lastPosition.rows
      if (!gridster.findItemWithItem(pushedItem.$item)) {
        pushedItem.setSize()
        path.splice(j + 1, path.length - 1 - j)
      }
      else {
        pushedItem.$item.x = x
        pushedItem.$item.y = y
        pushedItem.$item.cols = cols
        pushedItem.$item.rows = rows
      }
    }
    if (path.length < 2) {
      removeFromPushed(i)
      return true
    }
    return false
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
    setPushedItems,
  }
}
