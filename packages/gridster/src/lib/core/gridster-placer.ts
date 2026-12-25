import type { Gridster } from './gridster'
import type {
  GridsterPlaceOptions,
  GridsterPlaceReason,
  GridsterPlaceResult,
} from './gridster-config'

import type { GridsterItem } from './gridster-item'
import type { GridsterItemConfig, GridsterItemPlace } from './gridster-item-config'
import type { GridsterPusher } from './gridster-push-plan'
import { toRaw } from 'vue'
import { addToList, listOf } from './gridster-drag-out'
import { createPush } from './gridster-pushing'
import { GridsterUtils } from './gridster-utils'

type Direction = NonNullable<GridsterPlaceOptions['direction']>

/** how long the cells of a new item are kept for it when it does not come, in ms: see GridsterApi.addItem() */
const RESERVED = 500

/**
 * Places items from code: GridsterApi.updateItem(), addItem() and canPlace(). The items in the way are pushed as
 * by a drag or a resize, and either all of it is saved or nothing changes.
 */
export class GridsterPlacer {
  /** the first items of the grid are in it: before, as in initCallback, there is nothing to make room yet */
  ready = false
  /** a call is being worked on: a callback of the app that makes another one would see it half done */
  private working = false
  private readonly timers = new Map<GridsterItem, ReturnType<typeof setTimeout>>()

  constructor(private gridster: Gridster) {}

  destroy(): void {
    this.gridster.arriving.slice().forEach((item) => this.release(item))
    this.gridster = null!
  }

  updateItem(
    item: GridsterItemConfig,
    change: Partial<GridsterItemPlace>,
    options: GridsterPlaceOptions = {},
  ): GridsterPlaceResult {
    return this.run(() => {
      const component = this.lookup(item)
      return component ? this.place(item, component, change, options, false) : failed('notFound')
    })
  }

  addItem(item: GridsterItemConfig, options: GridsterPlaceOptions = {}): GridsterPlaceResult {
    return this.run(() =>
      // one that is in the grid already would be there twice; and the app would add a read-only one without its place
      this.lookup(item) || (Object.isFrozen(item) && !listOf(this.gridster))
        ? failed('notAllowed')
        : this.place(item, null, {}, options, false),
    )
  }

  canPlace(
    item: GridsterItemConfig,
    change: Partial<GridsterItemPlace> = {},
    options: GridsterPlaceOptions = {},
  ): GridsterPlaceResult {
    return this.run(() => this.place(item, this.lookup(item), change, options, true))
  }

  /** an item comes into the grid: the cells kept for it are its own now */
  arrived(item: GridsterItemConfig): void {
    const { arriving } = this.gridster
    // the app can render a copy of the item, when it adds the item itself: one at the same place
    const kept =
      arriving.find((other) => toRaw(other.item()) === toRaw(item)) ??
      (listOf(this.gridster) ? undefined : arriving.find((other) => samePlace(other.$item(), item)))
    if (kept) {
      this.release(kept)
    }
  }

  private lookup(item: GridsterItemConfig): GridsterItem | null {
    return (
      this.gridster.getItemComponent(item) ??
      this.gridster.arriving.find((other) => toRaw(other.item()) === toRaw(item)) ??
      null
    )
  }

  private run(call: () => GridsterPlaceResult): GridsterPlaceResult {
    const { gridster } = this
    // the grid is gone or not filled yet, or the items are on their way somewhere
    if (
      !gridster ||
      !this.ready ||
      this.working ||
      gridster.dragInProgress ||
      gridster.dropPending ||
      gridster.settling
    ) {
      return failed('busy')
    }
    this.working = true
    try {
      return call()
    } finally {
      this.working = false
    }
  }

  private release(item: GridsterItem): void {
    clearTimeout(this.timers.get(item))
    this.timers.delete(item)
    this.gridster.arriving = this.gridster.arriving.filter((other) => other !== item)
  }

  /** `component` the item in the grid, or null for one that is not in it */
  private place(
    item: GridsterItemConfig,
    component: GridsterItem | null,
    change: Partial<GridsterItemPlace>,
    options: GridsterPlaceOptions,
    dry: boolean,
  ): GridsterPlaceResult {
    const { gridster } = this
    const $item: GridsterItemConfig = component ? component.$item() : GridsterUtils.copyOfItem(item)
    const old = placeOf($item)
    const wanted: GridsterItemPlace = {
      x: change.x ?? $item.x ?? -1,
      y: change.y ?? $item.y ?? -1,
      cols: change.cols ?? $item.cols ?? -1,
      rows: change.rows ?? $item.rows ?? -1,
    }
    const mover = component ?? newcomer(gridster, $item, Object.isFrozen(item) ? { ...item } : item)
    const before = new Map(
      [...gridster.grid, ...gridster.arriving].map((other) => [other, placeOf(other.$item())]),
    )
    let push: GridsterPusher | null = null
    let saved = false
    try {
      Object.assign($item, wanted)
      if (!component) {
        // the size it would get in the list of the app
        Object.assign($item, gridster.sizeOfNew($item))
        // the items of the grid keep off its cells
        gridster.guest = mover
        if ((wanted.x === -1 || wanted.y === -1) && !gridster.getNextPossiblePosition($item)) {
          return failed('noRoom')
        }
      }
      const sized = !!component && (old.cols !== wanted.cols || old.rows !== wanted.rows)
      const whole = Object.values(placeOf($item)).every(Number.isInteger)
      if (!whole || gridster.checkGridCollision($item, sized) || !this.allowed($item)) {
        return failed('notAllowed')
      }
      if (gridster.findItemWithItem($item)) {
        push = this.push(
          mover,
          before,
          options.direction ?? (component ? directionOf(old, wanted) : 'down'),
        )
        if (!push) {
          return failed('noRoom')
        }
      }
      const moved = [...before].filter(
        ([other, from]) => other !== component && !samePlace(other.$item(), from),
      )
      // an item the grid cannot write to
      if (
        moved.some(([other]) => Object.isFrozen(other.item())) ||
        (component && Object.isFrozen(item))
      ) {
        return failed('notAllowed')
      }
      const result: GridsterPlaceResult = {
        ok: true,
        reason: null,
        place: placeOf($item),
        moved: moved.map(([other, from]) => ({
          item: other.item(),
          from: { x: from.x, y: from.y },
          to: { x: other.$item().x, y: other.$item().y },
        })),
      }
      if (!dry) {
        if (!component) {
          // a list that cannot be written to throws: before anything is saved
          addToList(mover.item(), gridster)
        }
        saved = true
        const changed = moved.map(([other]) => other)
        if (component && (component.notPlaced || !samePlace(old, $item))) {
          changed.unshift(component)
        }
        this.save(component ? null : mover, changed)
      }
      return result
    } finally {
      push?.destroy()
      if (!saved) {
        this.restore(before)
      }
      if (gridster.guest === mover) {
        gridster.guest = null
      }
    }
  }

  /** pushes the items that are in the way: first in the direction given, then in the others */
  private push(
    mover: GridsterItem,
    before: Map<GridsterItem, GridsterItemPlace>,
    first: Direction,
  ): GridsterPusher | null {
    const { gridster } = this
    const others = new Map([...before].filter(([item]) => item !== mover))
    for (const direction of new Set<Direction>([first, 'down', 'right', 'left', 'up'])) {
      const push = createPush(mover)
      push.forced = push.silent = true
      const from = {
        down: push.fromNorth,
        up: push.fromSouth,
        right: push.fromWest,
        left: push.fromEast,
      }[direction]
      if (push.pushItems(from)) {
        push.checkPushBack()
        if (!gridster.findItemWithItem(mover.$item())) {
          return push
        }
      }
      push.destroy()
      this.restore(others)
    }
    return null
  }

  private restore(places: Map<GridsterItem, GridsterItemPlace>): void {
    for (const [item, place] of places) {
      if (!samePlace(item.$item(), place)) {
        Object.assign(item.$item(), place)
        item.setSize()
      }
    }
  }

  private allowed($item: GridsterItemConfig): boolean {
    const options = this.gridster.options()
    return !options.itemValidateCallback || options.itemValidateCallback($item)
  }

  /**
   * The places go into the items of the app, all of them before any callback: one that throws, or looks at the other
   * items, finds them as the result says. Not with checkItemChanges(), which can send an item back.
   * `added` a new item: its cells are kept for it until it is rendered
   */
  private save(added: GridsterItem | null, changed: GridsterItem[]): void {
    const { gridster } = this
    for (const item of added ? [added, ...changed] : changed) {
      Object.assign(item.item(), placeOf(item.$item()))
      item.notPlaced = false
    }
    if (added) {
      gridster.arriving = [...gridster.arriving, added]
      this.timers.set(
        added,
        setTimeout(() => {
          this.release(added)
          // it did not come: the grid closes the gap and the rows that were for it
          gridster.calculateLayout$.next()
        }, RESERVED),
      )
    }
    if (!added && !changed.length) {
      return
    }
    gridster.calculateLayout$.next()
    changed.forEach((item) => item.setSize())
    changed.forEach((item) => item.itemChanged())
  }
}

/** an item that is not in the grid yet, with all a push and the grid need of one */
function newcomer(
  gridster: Gridster,
  $item: GridsterItemConfig,
  item: GridsterItemConfig,
): GridsterItem {
  const nothing = (): void => undefined
  const no = (): boolean => false
  return {
    $item: () => $item,
    item: () => item,
    gridster,
    setSize: nothing,
    itemChanged: nothing,
    checkItemChanges: nothing,
    // a drag over it leaves it where it is
    canBeDragged: no,
    canBeResized: no,
  } as unknown as GridsterItem
}

function failed(reason: GridsterPlaceReason): GridsterPlaceResult {
  return { ok: false, reason, place: null, moved: [] }
}

function placeOf({ x, y, cols, rows }: GridsterItemPlace): GridsterItemPlace {
  return { x, y, cols, rows }
}

function samePlace(a: GridsterItemPlace, b: GridsterItemPlace): boolean {
  return a.x === b.x && a.y === b.y && a.cols === b.cols && a.rows === b.rows
}

/** the way an item pushes as it changes: to the side or up when it only moves or grows there, else down */
function directionOf(from: GridsterItemPlace, to: GridsterItemPlace): Direction {
  const bottom = to.y + to.rows - from.y - from.rows
  if (to.y === from.y && bottom <= 0) {
    if (to.x + to.cols > from.x + from.cols) {
      return 'right'
    }
    if (to.x < from.x) {
      return 'left'
    }
  }
  // up as it moves or grows up, with its bottom no lower, as for a drag up
  return to.y < from.y && bottom <= 0 ? 'up' : 'down'
}
