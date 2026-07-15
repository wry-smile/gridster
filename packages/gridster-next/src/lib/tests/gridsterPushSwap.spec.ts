import type { Gridster } from '../composables/store/createGridster'
import type { GridsterItemConfig } from '../types/gridsterItemConfig'
import { describe, expect, it, vi } from 'vitest'
import { createGridsterPush } from '../composables/interaction/createGridsterPush'
import { createGridsterPushResize } from '../composables/interaction/createGridsterPushResize'
import { createGridsterSwap } from '../composables/interaction/createGridsterSwap'
import { createGridsterItem } from '../composables/items/createGridsterItem'
import { createGridster as createGridsterStore } from '../composables/store/createGridster'

function createGridster(options = {}) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const gridster = createGridsterStore(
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
  )
  gridster.columns = 10
  gridster.rows = 10
  return gridster
}

function createItem(gridster: Gridster, item: GridsterItemConfig) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  return createGridsterItem({
    item,
    gridster,
    el,
  })
}

describe('gridster push, swap, and push-resize services', () => {
  it('pushes a collided item east when moving from the west', () => {
    const gridster = createGridster({ pushItems: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [source, target]
    source.$item().x = 1

    const push = createGridsterPush(source)
    expect(push.pushItems(push.fromWest)).toBe(true)
    push.setPushedItems()

    expect(target.item().x).toBe(2)
  })

  it('notifies controlled item bridges when push moves a collided item', () => {
    const gridster = createGridster({ pushItems: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1, id: 'push' })
    const targetChange = vi.fn()
    target.events.itemChange.on(targetChange)
    gridster.runtime.grid = [source, target]
    source.$item().x = 1

    const push = createGridsterPush(source)
    expect(push.pushItems(push.fromWest)).toBe(true)
    push.setPushedItems()

    expect(targetChange).toHaveBeenCalledWith({ item: target.item(), itemComponent: target })
    expect(target.item()).toMatchObject({ id: 'push', x: 2 })
  })

  it('does not push when the required push direction is disabled', () => {
    const gridster = createGridster({
      pushItems: true,
      pushDirections: { north: false, east: false, south: false, west: true },
    })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [source, target]
    source.$item().x = 1

    const push = createGridsterPush(source)

    expect(push.pushItems(push.fromWest)).toBe(false)
    expect(target.$item().x).toBe(1)
  })

  it('pushes a chain of collided items and commits every moved item', () => {
    const gridster = createGridster({ pushItems: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const first = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    const second = createItem(gridster, { x: 2, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [source, first, second]
    source.$item().x = 1

    const push = createGridsterPush(source)

    expect(push.pushItems(push.fromWest)).toBe(true)
    push.setPushedItems()

    expect(first.item().x).toBe(2)
    expect(second.item().x).toBe(3)
  })

  it('pushes collided items west, south, and north from matching drag directions', () => {
    const westGridster = createGridster({ pushItems: true })
    const westSource = createItem(westGridster, { x: 2, y: 0, cols: 1, rows: 1 })
    const westTarget = createItem(westGridster, { x: 1, y: 0, cols: 1, rows: 1 })
    westGridster.runtime.grid = [westSource, westTarget]
    westSource.$item().x = 1
    const westPush = createGridsterPush(westSource)

    expect(westPush.pushItems(westPush.fromEast)).toBe(true)
    westPush.setPushedItems()
    expect(westTarget.item()).toMatchObject({ x: 0, y: 0 })

    const southGridster = createGridster({ pushItems: true })
    const southSource = createItem(southGridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const southTarget = createItem(southGridster, { x: 0, y: 1, cols: 1, rows: 1 })
    southGridster.runtime.grid = [southSource, southTarget]
    southSource.$item().y = 1
    const southPush = createGridsterPush(southSource)

    expect(southPush.pushItems(southPush.fromNorth)).toBe(true)
    southPush.setPushedItems()
    expect(southTarget.item()).toMatchObject({ x: 0, y: 2 })

    const northGridster = createGridster({ pushItems: true })
    const northSource = createItem(northGridster, { x: 0, y: 3, cols: 1, rows: 1 })
    const northTarget = createItem(northGridster, { x: 0, y: 2, cols: 1, rows: 1 })
    northGridster.runtime.grid = [northSource, northTarget]
    northSource.$item().y = 2
    const northPush = createGridsterPush(northSource)

    expect(northPush.pushItems(northPush.fromSouth)).toBe(true)
    northPush.setPushedItems()
    expect(northTarget.item()).toMatchObject({ x: 0, y: 1 })
  })

  it('restores pushed items and then pushes them back when the source moves away', () => {
    const gridster = createGridster({ pushItems: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [source, target]
    source.$item().x = 1
    const push = createGridsterPush(source)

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
    gridster.runtime.grid = [source, locked]
    source.$item().x = 1
    const push = createGridsterPush(source)

    expect(push.pushItems(push.fromWest)).toBe(false)
    expect(locked.$item()).toMatchObject({ x: 1, y: 0 })
    expect(push.pushItems(push.fromWest, true)).toBe(false)
  })

  it('does not push with an empty direction or when the source already violates grid bounds', () => {
    const gridster = createGridster({ pushItems: true, maxCols: 2, maxRows: 2 })
    gridster.columns = 2
    gridster.rows = 2
    const source = createItem(gridster, { x: 1, y: 1, cols: 1, rows: 1 })
    gridster.runtime.grid = [source]
    const push = createGridsterPush(source)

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
    gridster.runtime.grid = [source, target]
    source.$item().x = 1
    const push = createGridsterPush(source)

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
    gridster.runtime.grid = [source, target, eastBlocker, southBlocker]
    source.$item().x = 1
    const push = createGridsterPush(source)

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
    gridster.runtime.grid = [source, first, second]
    source.$item().x = 2

    const push = createGridsterPush(source)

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
    gridster.runtime.grid = [source, target]
    source.$item().x = 1

    const swap = createGridsterSwap(source)
    swap.swapItems()
    swap.setSwapItem()

    expect(target.item().x).toBe(0)
  })

  it('notifies controlled item bridges when swap commits a collided item', () => {
    const gridster = createGridster({ swap: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1, id: 'swap' })
    const targetChange = vi.fn()
    target.events.itemChange.on(targetChange)
    gridster.runtime.grid = [source, target]
    source.$item().x = 1

    const swap = createGridsterSwap(source)
    swap.swapItems()
    swap.setSwapItem()

    expect(targetChange).toHaveBeenCalledWith({ item: target.item(), itemComponent: target })
    expect(target.item()).toMatchObject({ id: 'swap', x: 0, y: 0 })
  })

  it('restores a pending swap when the source moves away before commit', () => {
    const gridster = createGridster({ swap: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1 })
    gridster.runtime.grid = [source, target]
    source.$item().x = 1
    const swap = createGridsterSwap(source)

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
    gridster.runtime.grid = [source, target]
    source.$item().x = 2
    const swap = createGridsterSwap(source)

    swap.swapItems()

    expect(target.$item()).toMatchObject({ x: 0, y: 0 })
  })

  it('notifies controlled item bridges for both items when swapWhileDragging commits immediately', () => {
    const gridster = createGridster({ swap: true, swapWhileDragging: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 2, rows: 1, id: 'swap-source' })
    const target = createItem(gridster, { x: 2, y: 0, cols: 2, rows: 1, id: 'swap-target' })
    const sourceChange = vi.fn()
    const targetChange = vi.fn()
    source.events.itemChange.on(sourceChange)
    target.events.itemChange.on(targetChange)
    gridster.runtime.grid = [source, target]
    source.$item().x = 2

    const swap = createGridsterSwap(source)
    swap.swapItems()

    expect(sourceChange).toHaveBeenCalledWith({ item: source.item(), itemComponent: source })
    expect(targetChange).toHaveBeenCalledWith({ item: target.item(), itemComponent: target })
    expect(source.item()).toMatchObject({ id: 'swap-source', x: 2, y: 0 })
    expect(target.item()).toMatchObject({ id: 'swap-target', x: 0, y: 0 })
  })

  it('shrinks a collided resizable item when push-resizing from the west', () => {
    const gridster = createGridster({ pushResizeItems: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 2, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 2, rows: 1 })
    gridster.runtime.grid = [source, target]

    const pushResize = createGridsterPushResize(source)
    expect(pushResize.pushItems(pushResize.fromWest)).toBe(true)
    pushResize.setPushedItems()

    expect(target.item()).toMatchObject({ x: 2, cols: 1 })
  })

  it('notifies controlled item bridges when push-resize changes a collided item', () => {
    const gridster = createGridster({ pushResizeItems: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 2, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 2, rows: 1, id: 'push-resize' })
    const targetChange = vi.fn()
    target.events.itemChange.on(targetChange)
    gridster.runtime.grid = [source, target]

    const pushResize = createGridsterPushResize(source)
    expect(pushResize.pushItems(pushResize.fromWest)).toBe(true)
    pushResize.setPushedItems()

    expect(targetChange).toHaveBeenCalledWith({ item: target.item(), itemComponent: target })
    expect(target.item()).toMatchObject({ id: 'push-resize', x: 2, cols: 1 })
  })

  it('rolls back push-resize when a collided item would violate minItemCols', () => {
    const gridster = createGridster({ pushResizeItems: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 2, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 1, rows: 1, minItemCols: 1 })
    gridster.runtime.grid = [source, target]

    const pushResize = createGridsterPushResize(source)

    expect(pushResize.pushItems(pushResize.fromWest)).toBe(false)

    expect(target.$item()).toMatchObject({ x: 1, cols: 1 })
    expect(target.item()).toMatchObject({ x: 1, cols: 1 })
  })

  it('shrinks collided items from each resize-push direction', () => {
    const fromEastGridster = createGridster({ pushResizeItems: true })
    const eastSource = createItem(fromEastGridster, { x: 1, y: 0, cols: 2, rows: 1 })
    const eastTarget = createItem(fromEastGridster, { x: 0, y: 0, cols: 2, rows: 1 })
    fromEastGridster.runtime.grid = [eastSource, eastTarget]
    const fromEast = createGridsterPushResize(eastSource)

    expect(fromEast.pushItems(fromEast.fromEast)).toBe(true)
    fromEast.setPushedItems()
    expect(eastTarget.item()).toMatchObject({ x: 0, cols: 1 })

    const fromNorthGridster = createGridster({ pushResizeItems: true })
    const northSource = createItem(fromNorthGridster, { x: 0, y: 0, cols: 1, rows: 1 })
    const northTarget = createItem(fromNorthGridster, { x: 0, y: 0, cols: 1, rows: 3 })
    fromNorthGridster.runtime.grid = [northSource, northTarget]
    const fromNorth = createGridsterPushResize(northSource)

    expect(fromNorth.pushItems(fromNorth.fromNorth)).toBe(true)
    fromNorth.setPushedItems()
    expect(northTarget.item()).toMatchObject({ y: 1, rows: 2 })

    const fromSouthGridster = createGridster({ pushResizeItems: true })
    const southSource = createItem(fromSouthGridster, { x: 0, y: 2, cols: 1, rows: 1 })
    const southTarget = createItem(fromSouthGridster, { x: 0, y: 1, cols: 1, rows: 3 })
    fromSouthGridster.runtime.grid = [southSource, southTarget]
    const fromSouth = createGridsterPushResize(southSource)

    expect(fromSouth.pushItems(fromSouth.fromSouth)).toBe(true)
    fromSouth.setPushedItems()
    expect(southTarget.item()).toMatchObject({ y: 1, rows: 1 })
  })

  it('restores and pushes back temporary push-resize paths', () => {
    const gridster = createGridster({ pushResizeItems: true })
    const source = createItem(gridster, { x: 0, y: 0, cols: 2, rows: 1 })
    const target = createItem(gridster, { x: 1, y: 0, cols: 2, rows: 1 })
    gridster.runtime.grid = [source, target]

    const pushResize = createGridsterPushResize(source)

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
    gridster.runtime.grid = [source]
    source.drag.push = createGridsterPush(source)
    source.drag.swap = createGridsterSwap(source)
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
    source.events.stateChange.on(() => {
      stateChanges++
    })

    source.drag.dragStart(new MouseEvent('mousedown', { clientX: 0, clientY: 0 }))

    expect(source.isMoving).toBe(true)
    expect(stateChanges).toBe(1)
    source.drag.dragStop(new MouseEvent('mouseup', { clientX: 0, clientY: 0 }))
  })
})
