import type { GridsterPreviewBridge, GridsterStore } from '../store/createGridsterStore'

export interface GridsterLifecycleActions {
  setEl: (el: HTMLElement) => void
  init: () => void
  applyOptionsEffect: (optionsAreFresh?: boolean) => void
  destroy: () => void
  setPreviewBridge: (bridge: GridsterPreviewBridge | null) => void
  previewStyle: (drag?: boolean) => void
  onResize: () => void
}

export function useGridsterLifecycleActions(getStore: () => GridsterStore): GridsterLifecycleActions {
  function store(): GridsterStore {
    return getStore()
  }

  function setEl(el: HTMLElement): void {
    store().modules.lifecycle.setEl(el)
  }

  function init(): void {
    store().modules.lifecycle.init()
  }

  function applyOptionsEffect(optionsAreFresh = false): void {
    store().modules.lifecycle.applyOptionsEffect(optionsAreFresh)
  }

  function destroy(): void {
    store().modules.lifecycle.destroy()
  }

  function setPreviewBridge(bridge: GridsterPreviewBridge | null): void {
    store().modules.lifecycle.setPreviewBridge(bridge)
  }

  function previewStyle(drag = false): void {
    store().modules.lifecycle.previewStyle(drag)
  }

  function onResize(): void {
    store().modules.lifecycle.onResize()
  }

  return {
    setEl,
    init,
    applyOptionsEffect,
    destroy,
    setPreviewBridge,
    previewStyle,
    onResize,
  }
}
