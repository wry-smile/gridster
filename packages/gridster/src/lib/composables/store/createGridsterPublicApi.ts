import type { Ref } from 'vue'
import type { GridsterConfig, GridsterConfigStrict } from '../../config/gridsterConfig'
import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterItemMatcher, GridsterItemUpdater } from '../actions/useGridsterItemActions'
import type {
  GridsterDragEventPayload,
  GridsterDropOverItemsEventPayload,
  GridsterEmptyCellDropEventPayload,
  GridsterEmptyCellEventPayload,
  GridsterEventPayload,
  GridsterInitEventPayload,
} from '../events/useGridsterHooks'
import type { GridsterItem, GridsterItemEventPayload } from '../items/createGridsterItem'
import type { GridsterItemController } from '../items/createGridsterItemController'
import type { GridsterStore } from './createGridsterStore'
import { toRaw } from 'vue'
import { createGridsterItemController } from '../items/createGridsterItemController'

export type GridsterOptionsUpdater = GridsterConfig | ((options: GridsterConfig) => GridsterConfig)

export interface GridsterInstance {
  items: Readonly<Ref<GridsterItemConfig[]>>
  options: Readonly<Ref<GridsterConfig>>
  optionsStrict: Readonly<Ref<GridsterConfigStrict>>
  getOptions: () => GridsterConfig
  getOptionsStrict: () => GridsterConfigStrict
  setOptions: (options: GridsterOptionsUpdater) => void
  updateOptions: (options: GridsterOptionsUpdater) => void
  calculateLayout: () => void
  resize: () => void
  getItems: () => GridsterItemConfig[]
  getItem: (matcher: GridsterItemMatcher) => GridsterItemConfig | null
  getItemController: (matcher: GridsterItemMatcher) => GridsterItemController | null
  getItemControllers: () => GridsterItemController[]
  getItemComponent: (matcher: GridsterItemMatcher) => GridsterItem | undefined
  getItemComponents: () => GridsterItem[]
  addItem: <T extends GridsterItemConfig>(item: T) => T
  removeItem: (matcher: GridsterItemMatcher) => GridsterItemConfig[]
  updateItem: (matcher: GridsterItemMatcher, updater: GridsterItemUpdater) => GridsterItemConfig | null
  setItems: (items: GridsterItemConfig[]) => void
  getNextPossiblePosition: (newItem: GridsterItemConfig, startingFrom?: { y?: number, x?: number }) => boolean
  getFirstPossiblePosition: (item: GridsterItemConfig) => GridsterItemConfig
  getLastPossiblePosition: (item: GridsterItemConfig) => GridsterItemConfig
  onInit: (handler: (payload: GridsterInitEventPayload) => void) => () => void
  onDestroy: (handler: (payload: GridsterEventPayload) => void) => () => void
  onGridSizeChanged: (handler: (payload: GridsterEventPayload) => void) => () => void
  onItemInit: (handler: (payload: GridsterItemEventPayload) => void) => () => void
  onItemChange: (handler: (payload: GridsterItemEventPayload) => void) => () => void
  onItemResize: (handler: (payload: GridsterItemEventPayload) => void) => () => void
  onItemRemoved: (handler: (payload: GridsterItemEventPayload) => void) => () => void
  onDragStart: (handler: (payload: GridsterDragEventPayload) => void) => () => void
  onDragStop: (handler: (payload: GridsterDragEventPayload) => void) => () => void
  onResizeStart: (handler: (payload: GridsterDragEventPayload) => void) => () => void
  onResizeStop: (handler: (payload: GridsterDragEventPayload) => void) => () => void
  onDropOverItems: (handler: (payload: GridsterDropOverItemsEventPayload) => void) => () => void
  onEmptyCellClick: (handler: (payload: GridsterEmptyCellEventPayload) => void) => () => void
  onEmptyCellDrop: (handler: (payload: GridsterEmptyCellDropEventPayload) => void) => () => void
}

const publicApiCache = new WeakMap<GridsterStore, GridsterInstance>()

export function createGridsterPublicApi(gridster: GridsterStore): GridsterInstance {
  const cached = publicApiCache.get(gridster)
  if (cached) {
    return cached
  }

  const api: GridsterInstance = {
    items: gridster.runtime.items,
    options: gridster.config.optionsRef,
    optionsStrict: gridster.config.optionsStrictRef,
    getOptions: () => gridster.config.options(),
    getOptionsStrict: () => gridster.config.$options(),
    setOptions: options => setOptions(gridster, options),
    updateOptions: options => updateOptions(gridster, options),
    calculateLayout: () => gridster.calculateLayout(),
    resize: () => gridster.onResize(),
    getItems: () => getItems(gridster),
    getItem: matcher => getItem(gridster, matcher),
    getItemController: matcher => getItemController(gridster, matcher),
    getItemControllers: () => gridster.runtime.grid.map(itemComponent => createItemController(gridster, itemComponent)),
    getItemComponent: matcher => getItemComponent(gridster, matcher),
    getItemComponents: () => [...gridster.runtime.grid],
    addItem: item => addItem(gridster, item),
    removeItem: matcher => removeItem(gridster, matcher),
    updateItem: (matcher, updater) => updateItem(gridster, matcher, updater),
    setItems: items => setItems(gridster, items),
    getNextPossiblePosition: (newItem, startingFrom) => gridster.getNextPossiblePosition(newItem, startingFrom),
    getFirstPossiblePosition: item => gridster.getFirstPossiblePosition(item),
    getLastPossiblePosition: item => gridster.getLastPossiblePosition(item),
    onInit: gridster.events.hooks.init.on,
    onDestroy: gridster.events.hooks.destroy.on,
    onGridSizeChanged: gridster.events.hooks.gridSizeChanged.on,
    onItemInit: gridster.events.hooks.itemInit.on,
    onItemChange: gridster.events.hooks.itemChange.on,
    onItemResize: gridster.events.hooks.itemResize.on,
    onItemRemoved: gridster.events.hooks.itemRemoved.on,
    onDragStart: gridster.events.hooks.dragStart.on,
    onDragStop: gridster.events.hooks.dragStop.on,
    onResizeStart: gridster.events.hooks.resizeStart.on,
    onResizeStop: gridster.events.hooks.resizeStop.on,
    onDropOverItems: gridster.events.hooks.dropOverItems.on,
    onEmptyCellClick: gridster.events.hooks.emptyCellClick.on,
    onEmptyCellDrop: gridster.events.hooks.emptyCellDrop.on,
  }

  publicApiCache.set(gridster, api)
  return api
}

function setOptions(gridster: GridsterStore, options: GridsterOptionsUpdater): void {
  const currentOptions = gridster.config.options()
  const nextOptions = typeof options === 'function' ? options(currentOptions) : options

  gridster.config.setOptionsSource(nextOptions)
  if (!gridster.modules.scheduler.isDestroyed()) {
    gridster.applyOptionsEffect(true)
  }
}

function updateOptions(gridster: GridsterStore, options: GridsterOptionsUpdater): void {
  setOptions(gridster, currentOptions => ({
    ...currentOptions,
    ...(typeof options === 'function' ? options(currentOptions) : options),
  }))
}

function getItems(gridster: GridsterStore): GridsterItemConfig[] {
  if (gridster.runtime.items.value.length) {
    return gridster.runtime.items.value
  }
  return gridster.runtime.grid.map(itemComponent => itemComponent.item())
}

function getItem(gridster: GridsterStore, matcher: GridsterItemMatcher): GridsterItemConfig | null {
  return getItems(gridster).find((item, index) => matchesItem(matcher, item, index)) ?? null
}

function addItem<T extends GridsterItemConfig>(gridster: GridsterStore, item: T): T {
  setItemsState(gridster, [...getItems(gridster), item])
  return item
}

function removeItem(gridster: GridsterStore, matcher: GridsterItemMatcher): GridsterItemConfig[] {
  const removed: GridsterItemConfig[] = []
  setItemsState(gridster, getItems(gridster).filter((item, index) => {
    const shouldRemove = matchesItem(matcher, item, index)
    if (shouldRemove) {
      removed.push(item)
    }
    return !shouldRemove
  }))
  return removed
}

function updateItem(gridster: GridsterStore, matcher: GridsterItemMatcher, updater: GridsterItemUpdater): GridsterItemConfig | null {
  let updatedItem: GridsterItemConfig | null = null
  setItemsState(gridster, getItems(gridster).map((item, index) => {
    if (updatedItem || !matchesItem(matcher, item, index)) {
      return item
    }
    updatedItem = typeof updater === 'function'
      ? updater(item)
      : { ...item, ...updater }
    return updatedItem
  }))
  return updatedItem
}

function setItems(gridster: GridsterStore, items: GridsterItemConfig[]): void {
  setItemsState(gridster, items)
}

function getItemController(gridster: GridsterStore, matcher: GridsterItemMatcher): GridsterItemController | null {
  const component = getItemComponent(gridster, matcher)
  if (!component) {
    return null
  }
  return createItemController(gridster, component)
}

function createItemController(gridster: GridsterStore, itemComponent: GridsterItem): GridsterItemController {
  return createGridsterItemController({
    itemComponent,
    updateItem: (matcher, updater) => updateItem(gridster, matcher, updater),
    removeItem: matcher => removeItem(gridster, matcher),
  })
}

function setItemsState(gridster: GridsterStore, items: GridsterItemConfig[]): void {
  gridster.runtime.items.value = items
}

function getItemComponent(gridster: GridsterStore, matcher: GridsterItemMatcher): GridsterItem | undefined {
  return gridster.runtime.grid.find((itemComponent, index) => matchesItem(matcher, itemComponent.item(), index))
}

function matchesItem(matcher: GridsterItemMatcher, item: GridsterItemConfig, index: number): boolean {
  return typeof matcher === 'function' ? matcher(item, index) : toRaw(item) === toRaw(matcher)
}
