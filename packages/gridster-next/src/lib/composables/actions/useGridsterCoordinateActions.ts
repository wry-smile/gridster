import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterItem } from '../items/createGridsterItem'
import type { GridsterStore } from '../store/createGridsterStore'

export interface GridsterCoordinateActions {
  getNextPossiblePosition: (newItem: GridsterItemConfig, startingFrom?: { y?: number, x?: number }) => boolean
  getFirstPossiblePosition: (item: GridsterItemConfig) => GridsterItemConfig
  getLastPossiblePosition: (item: GridsterItemConfig) => GridsterItemConfig
  pixelsToPositionX: (x: number, roundingMethod: (x: number) => number, noLimit?: boolean) => number
  pixelsToPositionY: (y: number, roundingMethod: (x: number) => number, noLimit?: boolean) => number
  positionXToPixels: (x: number) => number
  positionYToPixels: (y: number) => number
  getItemComponent: (item: GridsterItemConfig) => GridsterItem | undefined
}

export function useGridsterCoordinateActions(getStore: () => GridsterStore): GridsterCoordinateActions {
  function store(): GridsterStore {
    return getStore()
  }

  function getNextPossiblePosition(newItem: GridsterItemConfig, startingFrom: { y?: number, x?: number } = {}): boolean {
    return store().modules.coordinates.getNextPossiblePosition(newItem, startingFrom)
  }

  function getFirstPossiblePosition(item: GridsterItemConfig): GridsterItemConfig {
    return store().modules.coordinates.getFirstPossiblePosition(item)
  }

  function getLastPossiblePosition(item: GridsterItemConfig): GridsterItemConfig {
    return store().modules.coordinates.getLastPossiblePosition(item)
  }

  function pixelsToPositionX(x: number, roundingMethod: (x: number) => number, noLimit?: boolean): number {
    return store().modules.coordinates.pixelsToPositionX(x, roundingMethod, noLimit)
  }

  function pixelsToPositionY(y: number, roundingMethod: (x: number) => number, noLimit?: boolean): number {
    return store().modules.coordinates.pixelsToPositionY(y, roundingMethod, noLimit)
  }

  function positionXToPixels(x: number): number {
    return store().modules.coordinates.positionXToPixels(x)
  }

  function positionYToPixels(y: number): number {
    return store().modules.coordinates.positionYToPixels(y)
  }

  function getItemComponent(item: GridsterItemConfig): GridsterItem | undefined {
    return store().modules.coordinates.getItemComponent(item)
  }

  return {
    getNextPossiblePosition,
    getFirstPossiblePosition,
    getLastPossiblePosition,
    pixelsToPositionX,
    pixelsToPositionY,
    positionXToPixels,
    positionYToPixels,
    getItemComponent,
  }
}
