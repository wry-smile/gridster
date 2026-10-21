import type { ShallowRef } from 'vue'
import type { GridsterRender } from '../../adapters/vueRenderer'
import type { GridsterItemConfig, ResizableHandles } from '../../types/gridsterItemConfig'
import type { GridsterDraggable } from '../interaction/useGridsterDraggable'
import type { GridsterResizable } from '../interaction/useGridsterResizable'
import type { CommonGridStyle } from '../rendering/useGridsterRendererTypes'
import type { Gridster } from '../store/createGridsterStore'
import type { GridsterItemEvents } from './useGridsterItemEvents'
import { shallowRef } from 'vue'
import { createGridsterRender } from '../../adapters/vueRenderer'
import { merge } from '../../utils/gridsterUtils'
import { useGridsterDraggable } from '../interaction/useGridsterDraggable'
import { useGridsterResizable } from '../interaction/useGridsterResizable'
import { createGridsterItemEvents } from './useGridsterItemEvents'

export interface GridsterItemOptions {
  item: GridsterItemConfig
  gridster: Gridster
  el: HTMLElement
}

export interface GridsterItemEventPayload {
  item: GridsterItemConfig
  itemComponent: GridsterItem
}

export interface GridsterItemUiState {
  isMoving: boolean
  isResizing: boolean
  resizeEnabled: boolean
  resizableHandles: ResizableHandles
  zIndex: number
}

export interface GridsterItem {
  readonly el: HTMLElement
  readonly gridster: Gridster
  readonly render: GridsterRender
  readonly events: GridsterItemEvents
  readonly uiState: ShallowRef<GridsterItemUiState>
  top: number
  left: number
  width: number
  height: number
  notPlaced: boolean
  init: boolean
  isMoving: boolean
  isResizing: boolean
  drag: GridsterDraggable
  resize: GridsterResizable
  readonly style: CommonGridStyle
  item: () => GridsterItemConfig
  setItem: (item: GridsterItemConfig) => void
  $item: () => GridsterItemConfig
  refreshItem: () => void
  setSize: () => void
  setCellPosition: (left: number, top: number) => void
  setStyle: (name: string, value: string | number | null) => void
  setMoving: (value: boolean) => void
  setResizing: (value: boolean) => void
  syncUiState: () => void
  destroy: () => void
  updateItemSize: () => void
  itemChanged: () => void
  checkItemChanges: (newValue: GridsterItemConfig, oldValue: GridsterItemConfig) => void
  canBeDragged: () => boolean
  canBeResized: () => boolean
  getResizableHandles: () => ResizableHandles
  bringToFront: (offset: number) => void
  sendToBack: (offset: number) => void
  getLayerIndex: () => number
  getZIndex: () => number
}

export function createGridsterItem(options: GridsterItemOptions): GridsterItem {
  let sourceItem = options.item
  let mergedItem = createMergedItem()
  const events = createGridsterItemEvents()
  let component: GridsterItem

  function item(): GridsterItemConfig {
    return sourceItem
  }

  function setItem(item: GridsterItemConfig): void {
    sourceItem = item
    refreshItem()
  }

  function config() {
    return component.gridster.config
  }

  function $item(): GridsterItemConfig {
    return mergedItem
  }

  function refreshItem(): void {
    mergedItem = createMergedItem()
  }

  function setSize(): void {
    component.gridster.modules.gridRenderer.updateItem(component.render, $item(), component.notPlaced)
    updateItemSize()
  }

  function setCellPosition(left: number, top: number): void {
    component.render.setStyles(component.gridster.modules.gridRenderer.getCellPositionStyle(left, top))
  }

  function setStyle(name: string, value: string | number | null): void {
    component.render.setStyle(name, value)
  }

  function setMoving(value: boolean): void {
    component.isMoving = value
    component.render.toggleClass('gridster-item-moving', value)
    notifyStateChange()
  }

  function setResizing(value: boolean): void {
    component.isResizing = value
    component.render.toggleClass('gridster-item-resizing', value)
    notifyStateChange()
  }

  function syncUiState(): void {
    const nextState = createUiState()
    const currentState = component.uiState.value
    if (
      currentState.isMoving === nextState.isMoving
      && currentState.isResizing === nextState.isResizing
      && currentState.resizeEnabled === nextState.resizeEnabled
      && currentState.zIndex === nextState.zIndex
      && haveSameResizableHandles(currentState.resizableHandles, nextState.resizableHandles)
    ) {
      return
    }
    component.uiState.value = nextState
  }

  function notifyStateChange(): void {
    syncUiState()
    component.events.stateChange.trigger()
  }

  function destroy(): void {
    component.gridster.removeItemComponent(component)
    component.drag.destroy()
    component.resize.destroy()
    component.drag = null!
    component.resize = null!
  }

  function updateItemSize(): void {
    const options = config().options()
    const $options = config().$options()
    const currentItem = $item()
    const top = currentItem.y * component.gridster.curRowHeight
    const left = currentItem.x * component.gridster.curColWidth
    const width = currentItem.cols * component.gridster.curColWidth - $options.margin
    const height = currentItem.rows * component.gridster.curRowHeight - $options.margin

    component.top = top
    component.left = left

    const source = item()
    if (!component.init && width > 0 && height > 0) {
      component.init = true
      source.initCallback?.(source, component)
      options.itemInitCallback?.(source, component)
      component.gridster.events.hooks.itemInit.trigger({ item: source, itemComponent: component })
      component.events.itemInit.trigger({ item: source, itemComponent: component })
      if ($options.scrollToNewItems) {
        component.el.scrollIntoView({
          block: 'end',
          inline: 'nearest',
          behavior: 'smooth',
        })
      }
    }
    if (width !== component.width || height !== component.height) {
      component.width = width
      component.height = height
      options.itemResizeCallback?.(source, component)
      component.gridster.events.hooks.itemResize.trigger({ item: source, itemComponent: component })
      component.events.itemResize.trigger({ item: source, itemComponent: component })
    }
  }

  function itemChanged(): void {
    const source = item()
    config().options().itemChangeCallback?.(source, component)
    component.gridster.events.hooks.itemChange.trigger({ item: source, itemComponent: component })
    component.events.itemChange.trigger({ item: source, itemComponent: component })
  }

  function checkItemChanges(newValue: GridsterItemConfig, oldValue: GridsterItemConfig): void {
    if (newValue.rows === oldValue.rows && newValue.cols === oldValue.cols && newValue.x === oldValue.x && newValue.y === oldValue.y) {
      return
    }
    const currentItem = $item()
    if (component.gridster.checkCollision(currentItem)) {
      rollbackItemChanges(oldValue)
    }
    else {
      commitItemChanges()
    }
  }

  function commitItemChanges(): void {
    const currentItem = $item()
    const source = item()
    source.cols = currentItem.cols
    source.rows = currentItem.rows
    source.x = currentItem.x
    source.y = currentItem.y
    component.gridster.runtime.calculateLayout$.next()
    itemChanged()
  }

  function rollbackItemChanges(oldValue: GridsterItemConfig): void {
    const currentItem = $item()
    currentItem.x = oldValue.x || 0
    currentItem.y = oldValue.y || 0
    currentItem.cols = oldValue.cols || 1
    currentItem.rows = oldValue.rows || 1
    setSize()
  }

  function canBeDragged(): boolean {
    const gridDragEnabled = config().$options().draggable.enabled
    const currentItem = $item()
    const itemDragEnabled = currentItem.dragEnabled === undefined ? gridDragEnabled : currentItem.dragEnabled
    return !component.gridster.mobile && gridDragEnabled && itemDragEnabled
  }

  function canBeResized(): boolean {
    const gridResizable = config().$options().resizable.enabled
    const currentItem = $item()
    const itemResizable = currentItem.resizeEnabled === undefined ? gridResizable : currentItem.resizeEnabled
    return !component.gridster.mobile && gridResizable && itemResizable
  }

  function getResizableHandles(): ResizableHandles {
    const gridResizableHandles = config().$options().resizable.handles
    const itemResizableHandles = $item().resizableHandles
    if (itemResizableHandles === undefined) {
      return gridResizableHandles
    }
    return {
      ...gridResizableHandles,
      ...itemResizableHandles,
    }
  }

  function bringToFront(offset: number): void {
    if (offset && offset <= 0) {
      return
    }
    const layerIndex = getLayerIndex()
    const topIndex = config().$options().maxLayerIndex
    if (layerIndex < topIndex) {
      const targetIndex = offset ? layerIndex + offset : topIndex
      item().layerIndex = $item().layerIndex = targetIndex > topIndex ? topIndex : targetIndex
      notifyStateChange()
      itemChanged()
    }
  }

  function sendToBack(offset: number): void {
    if (offset && offset <= 0) {
      return
    }
    const layerIndex = getLayerIndex()
    if (layerIndex > 0) {
      const targetIndex = offset ? layerIndex - offset : 0
      item().layerIndex = $item().layerIndex = targetIndex < 0 ? 0 : targetIndex
      notifyStateChange()
      itemChanged()
    }
  }

  function getLayerIndex(): number {
    const source = item()
    if (source.layerIndex !== undefined) {
      return source.layerIndex
    }
    if (config().$options().defaultLayerIndex !== undefined) {
      return config().$options().defaultLayerIndex
    }
    return 0
  }

  function getZIndex(): number {
    const base = getLayerIndex() + config().$options().baseLayerIndex
    return component.isMoving || component.isResizing ? base + 1 : base
  }

  function createUiState(): GridsterItemUiState {
    return {
      isMoving: component.isMoving,
      isResizing: component.isResizing,
      resizeEnabled: component.resize.resizeEnabled,
      resizableHandles: component.resize.resizableHandles,
      zIndex: getZIndex(),
    }
  }

  function createMergedItem(): GridsterItemConfig {
    return merge({}, sourceItem, {
      cols: undefined,
      rows: undefined,
      x: undefined,
      y: undefined,
      layerIndex: undefined,
      dragEnabled: undefined,
      resizeEnabled: undefined,
      compactEnabled: undefined,
      itemAspectRatio: undefined,
      maxItemRows: undefined,
      minItemRows: undefined,
      maxItemCols: undefined,
      minItemCols: undefined,
      maxItemArea: undefined,
      minItemArea: undefined,
      resizableHandles: {
        s: undefined,
        e: undefined,
        n: undefined,
        w: undefined,
        se: undefined,
        ne: undefined,
        sw: undefined,
        nw: undefined,
      },
    })
  }

  component = {
    el: options.el,
    gridster: options.gridster,
    render: createGridsterRender(),
    events,
    uiState: shallowRef({
      isMoving: false,
      isResizing: false,
      resizeEnabled: false,
      resizableHandles: {
        s: false,
        e: false,
        n: false,
        w: false,
        se: false,
        ne: false,
        sw: false,
        nw: false,
      },
      zIndex: 1,
    }) as ShallowRef<GridsterItemUiState>,

    top: 0,
    left: 0,
    width: 0,
    height: 0,
    notPlaced: false,
    init: false,
    isMoving: false,
    isResizing: false,
    drag: null! as GridsterDraggable,
    resize: null! as GridsterResizable,

    get style(): CommonGridStyle {
      return component.render.style.value
    },

    item,
    setItem,
    $item,
    refreshItem,
    setSize,
    setCellPosition,
    setStyle,
    setMoving,
    setResizing,
    syncUiState,
    destroy,
    updateItemSize,
    itemChanged,
    checkItemChanges,
    canBeDragged,
    canBeResized,
    getResizableHandles,
    bringToFront,
    sendToBack,
    getLayerIndex,
    getZIndex,
  }

  component.drag = useGridsterDraggable(component)
  component.resize = useGridsterResizable(component)
  syncUiState()

  return component
}

function haveSameResizableHandles(current: ResizableHandles, next: ResizableHandles): boolean {
  return current.s === next.s
    && current.e === next.e
    && current.n === next.n
    && current.w === next.w
    && current.se === next.se
    && current.ne === next.ne
    && current.sw === next.sw
    && current.nw === next.nw
}
