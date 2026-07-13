import { describe, expect, it } from 'vitest'
import { domRenderer } from '../adapters/domRenderer'
import { Gridster } from '../core/gridster'
import { GridsterItem } from '../core/gridsterItem'
import type { GridsterItemConfig } from '../core/gridsterItemConfig'
import { GridsterPush } from '../core/gridsterPush'
import { GridsterPushResize } from '../core/gridsterPushResize'
import { GridsterSwap } from '../core/gridsterSwap'

function createGridster(options = {}) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const gridster = new Gridster(
    {
      draggable: { enabled: true },
      resizable: { enabled: true },
      disableWarnings: true,
      maxCols: 10,
      maxRows: 10,
      pushDirections: { north: true, east: true, south: true, west: true },
      ...options,
    },
    el,
    domRenderer,
  )
  gridster.columns = 10
  gridster.rows = 10
  return gridster
}

function createItem(gridster: Gridster, item: GridsterItemConfig) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  return new GridsterItem({
    item,
    gridster,
    el,
    renderer: domRenderer,
  })
}

describe('gridster push, swap, and push-resize services', () => {
  it('pushes a collided item east when moving from the west', () => {
    const gridster = createGridster({ pushItems: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    gridster.grid = [source, target]
    source.$item().x = 1

    const push = new GridsterPush(source)
    expect(push.pushItems(push.fromWest)).toBe(true)
    push.setPushedItems()

    expect(target.item().x).toBe(2)
  })

  it('does not push when the required push direction is disabled', () => {
    const gridster = createGridster({
      pushItems: true,
      pushDirections: { north: false, east: false, south: false, west: true },
    })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    gridster.grid = [source, target]
    source.$item().x = 1

    const push = new GridsterPush(source)

    expect(push.pushItems(push.fromWest)).toBe(false)
    expect(target.$item().x).toBe(1)
  })

  it('pushes a chain of collided items and commits every moved item', () => {
    const gridster = createGridster({ pushItems: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const first = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    const second = createItem(gridster, { x: 2, y: 0, cols: 1, rows: 1 })
    gridster.grid = [source, first, second]
    source.$item().x = 1

    const push = new GridsterPush(source)

    expect(push.pushItems(push.fromWest)).toBe(true)
    push.setPushedItems()

    expect(first.item().x).toBe(2)
    expect(second.item().x).toBe(3)
  })

  it('pushes collided items west, south, and north from matching drag directions', () => {
    const westGridster = createGridster({ pushItems: true })
    const westSource = createItem(westGridster, { x: 2, y: 0, cols: 1, rows: 1 })
    const westTarget = createItem(westGridster, { x: 1, y: 0, cols: 1, rows: 1 })
    westGridster.grid = [westSource, westTarget]
    westSource.$item().x = 1
    const westPush = new GridsterPush(westSource)

    expect(westPush.pushItems(westPush.fromEast)).toBe(true)
    westPush.setPushedItems()
    expect(westTarget.item()).toMatchObject({ x: 0, y: 0 })

    const southGridster = createGridster({ pushItems: true })
    const southSource = createItem(southGridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const southTarget = createItem(southGridster, { x: 0, y: 1, cols: 1, rows: 1 })
    southGridster.grid = [southSource, southTarget]
    southSource.$item().y = 1
    const southPush = new GridsterPush(southSource)

    expect(southPush.pushItems(southPush.fromNorth)).toBe(true)
    southPush.setPushedItems()
    expect(southTarget.item()).toMatchObject({ x: 0, y: 2 })

    const northGridster = createGridster({ pushItems: true })
    const northSource = createItem(northGridster, { x: 0, y: 3, cols: 1, rows: 1 })
    const northTarget = createItem(northGridster, { x: 0, y: 2, cols: 1, rows: 1 })
    northGridster.grid = [northSource, northTarget]
    northSource.$item().y = 2
    const northPush = new GridsterPush(northSource)

    expect(northPush.pushItems(northPush.fromSouth)).toBe(true)
    northPush.setPushedItems()
    expect(northTarget.item()).toMatchObject({ x: 0, y: 1 })
  })

  it('restores pushed items and then pushes them back when the source moves away', () => {
    const gridster = createGridster({ pushItems: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    gridster.grid = [source, target]
    source.$item().x = 1
    const push = new GridsterPush(source)

    expect(push.pushItems(push.fromWest)).toBe(true)
    expect(target.$item()).toMatchObject({ x: 2, y: 0 })

    push.restoreItems()
    expect(target.$item()).toMatchObject({ x: 1, y: 0 })

    expect(push.pushItems(push.fromWest)).toBe(true)
    source.$item().x = 0
    push.checkPushBack()

    expect(target.$item()).toMatchObject({ x: 1, y: 0 })
  })

  it('does not push non-draggable collided items or when disabled for one call', () => {
    const gridster = createGridster({ pushItems: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const locked = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1, dragEnabled: false })
    gridster.grid = [source, locked]
    source.$item().x = 1
    const push = new GridsterPush(source)

    expect(push.pushItems(push.fromWest)).toBe(false)
    expect(locked.$item()).toMatchObject({ x: 1, y: 0 })
    expect(push.pushItems(push.fromWest, true)).toBe(false)
  })

  it('does not push with an empty direction or when the source already violates grid bounds', () => {
    const gridster = createGridster({ pushItems: true, maxCols: 2, maxRows: 2 })
    gridster.columns = 2
    gridster.rows = 2
    const source = createItem(gridster, { x: 1, y: 1, cols: 1, rows: 1 })
    gridster.grid = [source]
    const push = new GridsterPush(source)

    expect(push.pushItems('')).toBe(false)

    source.$item().x = 2

    expect(push.pushItems(push.fromWest)).toBe(false)
  })

  it('falls back through alternate push directions when the preferred direction is disabled', () => {
    const gridster = createGridster({
      pushItems: true,
      pushDirections: { north: false, east: false, south: true, west: false },
    })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    gridster.grid = [source, target]
    source.$item().x = 1
    const push = new GridsterPush(source)

    expect(push.pushItems(push.fromWest)).toBe(true)
    push.setPushedItems()

    expect(target.item()).toMatchObject({ x: 1, y: 1 })
  })

  it('restores temporary positions when every alternate push direction is blocked', () => {
    const gridster = createGridster({
      pushItems: true,
      maxCols: 3,
      maxRows: 2,
      pushDirections: { north: false, east: true, south: true, west: false },
    })
    gridster.columns = 3
    gridster.rows = 2
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    const eastBlocker = createItem(gridster, { x: 2, y: 0, cols: 1, rows: 2, dragEnabled: false })
    const southBlocker = createItem(gridster, { x: 1, y: 1, cols: 1, rows: 1, dragEnabled: false })
    gridster.grid = [source, target, eastBlocker, southBlocker]
    source.$item().x = 1
    const push = new GridsterPush(source)

    expect(push.pushItems(push.fromWest)).toBe(false)

    expect(target.$item()).toMatchObject({ x: 1, y: 0 })
    expect(eastBlocker.$item()).toMatchObject({ x: 2, y: 0 })
    expect(southBlocker.$item()).toMatchObject({ x: 1, y: 1 })
  })

  it('rolls back temporary pushed positions when a chain hits the grid boundary', () => {
    const gridster = createGridster({
      pushItems: true,
      maxCols: 3,
      pushDirections: { north: false, east: true, south: false, west: false },
    })
    gridster.columns = 3
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const first = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    const second = createItem(gridster, { x: 2, y: 0, cols: 1, rows: 1 })
    gridster.grid = [source, first, second]
    source.$item().x = 2

    const push = new GridsterPush(source)

    expect(push.pushItems(push.fromWest)).toBe(false)
    expect(first.$item()).toMatchObject({ x: 1, y: 0 })
    expect(second.$item()).toMatchObject({ x: 2, y: 0 })
    expect(first.item()).toMatchObject({ x: 1, y: 0 })
    expect(second.item()).toMatchObject({ x: 2, y: 0 })
  })

  it('swaps with a collided draggable item', () => {
    const gridster = createGridster({ swap: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    gridster.grid = [source, target]
    source.$item().x = 1

    const swap = new GridsterSwap(source)
    swap.swapItems()
    swap.setSwapItem()

    expect(target.item().x).toBe(0)
  })

  it('restores a pending swap when the source moves away before commit', () => {
    const gridster = createGridster({ swap: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    gridster.grid = [source, target]
    source.$item().x = 1
    const swap = new GridsterSwap(source)

    swap.swapItems()
    expect(target.$item().x).toBe(0)

    source.$item().x = 2
    swap.checkSwapBack()

    expect(target.$item()).toMatchObject({ x: 1, y: 0 })
  })

  it('moves the swapped item while dragging when swapWhileDragging is enabled', () => {
    const gridster = createGridster({ swap: true, swapWhileDragging: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 2, rows: 1 })
    const target = createItem(gridster, { x: 2, y: 0, cols: 2, rows: 1 })
    gridster.grid = [source, target]
    source.$item().x = 2
    const swap = new GridsterSwap(source)

    swap.swapItems()

    expect(target.$item()).toMatchObject({ x: 0, y: 0 })
  })

  it('shrinks a collided resizable item when push-resizing from the west', () => {
    const gridster = createGridster({ pushResizeItems: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 2, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 2, rows: 1 })
    gridster.grid = [source, target]

    const pushResize = new GridsterPushResize(source)
    expect(pushResize.pushItems(pushResize.fromWest)).toBe(true)
    pushResize.setPushedItems()

    expect(target.item()).toMatchObject({ x: 2, cols: 1 })
  })

  it('rolls back push-resize when a collided item would violate minItemCols', () => {
    const gridster = createGridster({ pushResizeItems: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 2, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1, minItemCols: 1 })
    gridster.grid = [source, target]

    const pushResize = new GridsterPushResize(source)

    expect(pushResize.pushItems(pushResize.fromWest)).toBe(false)

    expect(target.$item()).toMatchObject({ x: 1, cols: 1 })
    expect(target.item()).toMatchObject({ x: 1, cols: 1 })
  })

  it('shrinks collided items from each resize-push direction', () => {
    const fromEastGridster = createGridster({ pushResizeItems: true })
    const eastSource = createItem(fromEastGridster, { x: 1, y: 0, cols: 2, rows: 1 })
    const eastTarget = createItem(fromEastGridster, { x: 0, y: 0, cols: 2, rows: 1 })
    fromEastGridster.grid = [eastSource, eastTarget]
    const fromEast = new GridsterPushResize(eastSource)

    expect(fromEast.pushItems(fromEast.fromEast)).toBe(true)
    fromEast.setPushedItems()
    expect(eastTarget.item()).toMatchObject({ x: 0, cols: 1 })

    const fromNorthGridster = createGridster({ pushResizeItems: true })
    const northSource = createItem(fromNorthGridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const northTarget = createItem(fromNorthGridster, { x: 0, y: 0, cols: 1, rows: 3 })
    fromNorthGridster.grid = [northSource, northTarget]
    const fromNorth = new GridsterPushResize(northSource)

    expect(fromNorth.pushItems(fromNorth.fromNorth)).toBe(true)
    fromNorth.setPushedItems()
    expect(northTarget.item()).toMatchObject({ y: 1, rows: 2 })

    const fromSouthGridster = createGridster({ pushResizeItems: true })
    const southSource = createItem(fromSouthGridster, { x: 0, y: 2, cols: 1, rows: 1 })
    const southTarget = createItem(fromSouthGridster, { x: 0, y: 1, cols: 1, rows: 3 })
    fromSouthGridster.grid = [southSource, southTarget]
    const fromSouth = new GridsterPushResize(southSource)

    expect(fromSouth.pushItems(fromSouth.fromSouth)).toBe(true)
    fromSouth.setPushedItems()
    expect(southTarget.item()).toMatchObject({ y: 1, rows: 1 })
  })

  it('restores and pushes back temporary push-resize paths', () => {
    const gridster = createGridster({ pushResizeItems: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 2, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 2, rows: 1 })
    gridster.grid = [source, target]

    const pushResize = new GridsterPushResize(source)

    expect(pushResize.pushItems(pushResize.fromWest)).toBe(true)
    expect(target.$item()).toMatchObject({ x: 2, cols: 1 })

    pushResize.restoreItems()

    expect(target.$item()).toMatchObject({ x: 1, y: 0, cols: 2 })

    expect(pushResize.pushItems(pushResize.fromWest)).toBe(true)
    source.$item().x = 0
    source.$item().cols = 1
    pushResize.checkPushBack()
    pushResize.setPushedItems()

    expect(target.item()).toMatchObject({ x: 1, cols: 2 })
  })

  it('updates item position from draggable pixel coordinates', () => {
    const gridster = createGridster({ draggable: { enabled: true }, pushItems: true })
    gridster.curColWidth = 100
    gridster.curRowHeight = 100
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    gridster.grid = [source]
    source.drag.push = new GridsterPush(source)
    source.drag.swap = new GridsterSwap(source)
    source.drag.path = [{ x: 0, y: 0 }]
    source.drag.left = 100
    source.drag.top = 0

    source.drag.calculateItemPosition()

    expect(source.$item()).toMatchObject({ x: 1, y: 0 })
    expect(source.drag.path.at(-1)).toEqual({ x: 1, y: 0 })
  })

  it('notifies Vue adapter when drag state changes', () => {
    const gridster = createGridster({ draggable: { enabled: true } })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    let stateChanges = 0
    source.onStateChange = () => {
      stateChanges++
    }

    source.drag.dragStart(new MouseEvent('mousedown', { clientX: 0, clientY: 0 }))

    expect(source.isMoving).toBe(true)
    expect(stateChanges).toBe(1)
    source.drag.dragStop(new MouseEvent('mouseup', { clientX: 0, clientY: 0 }))
  })
})
