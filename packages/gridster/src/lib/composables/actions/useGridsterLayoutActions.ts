import type { GridsterStore } from '../store/createGridsterStore'

export interface GridsterLayoutActions {
  scheduleLayout: () => void
  checkIfToResize: () => boolean
  checkIfMobile: () => boolean
  setGridSize: () => void
  setGridDimensions: () => void
  calculateLayout: () => void
  updateGrid: () => void
  notifyGridChange: () => void
  syncLayoutState: () => void
}

export function useGridsterLayoutActions(getStore: () => GridsterStore): GridsterLayoutActions {
  function store(): GridsterStore {
    return getStore()
  }

  function scheduleLayout(): void {
    store().modules.scheduler.scheduleLayout()
  }

  function checkIfToResize(): boolean {
    return store().modules.dimensions.checkIfToResize()
  }

  function checkIfMobile(): boolean {
    return store().modules.dimensions.checkIfMobile()
  }

  function setGridSize(): void {
    store().modules.dimensions.setGridSize()
  }

  function setGridDimensions(): void {
    store().modules.dimensions.setGridDimensions()
  }

  function calculateLayout(): void {
    store().modules.layout.calculateLayout()
  }

  function updateGrid(): void {
    store().modules.layout.updateGrid()
  }

  function notifyGridChange(): void {
    store().runtime.onGridChange?.()
  }

  function syncLayoutState(): void {
    store().modules.dimensions.syncLayoutState()
  }

  return {
    scheduleLayout,
    checkIfToResize,
    checkIfMobile,
    setGridSize,
    setGridDimensions,
    calculateLayout,
    updateGrid,
    notifyGridChange,
    syncLayoutState,
  }
}
