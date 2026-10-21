import type { Gridster, GridsterPreviewBridge } from '../store/createGridsterStore'
import { addEventListener } from '../../utils/eventListener'

export function useGridsterLifecycle(gridster: Gridster) {
  function setEl(el: HTMLElement): void {
    gridster.el = el
  }

  function init(): void {
    gridster.modules.scheduler.activate()
    gridster.config.options().initCallback?.(gridster, gridster.runtime.api)
    gridster.events.hooks.init.trigger({ gridster, api: gridster.runtime.api })
    applyOptionsEffect()
  }

  function applyOptionsEffect(optionsAreFresh = false): void {
    if (gridster.modules.scheduler.isDestroyed()) {
      return
    }
    if (!optionsAreFresh) {
      gridster.config.refreshOptions()
    }
    const $options = gridster.config.$options()
    if (!$options.disableWindowResize && !gridster.runtime.windowResize) {
      gridster.runtime.windowResize = addEventListener(window, 'resize', gridster.onResize)
    }
    else if ($options.disableWindowResize && gridster.runtime.windowResize) {
      gridster.runtime.windowResize()
      gridster.runtime.windowResize = null
    }
    gridster.modules.emptyCell.updateOptions()
    gridster.columns = $options.minCols
    gridster.rows = $options.minRows + $options.addEmptyRowsCount
    gridster.syncLayoutState()
    gridster.setGridSize()
    gridster.calculateLayout()
  }

  function destroy(): void {
    gridster.modules.scheduler.destroy()
    gridster.runtime.windowResize?.()
    gridster.runtime.windowResize = null
    gridster.config.options().destroyCallback?.(gridster)
    gridster.events.hooks.destroy.trigger({ gridster })
    gridster.modules.emptyCell.destroy()
    gridster.modules.emptyCell = null!
    gridster.modules.compact.destroy()
    gridster.modules.compact = null!
  }

  function setPreviewBridge(bridge: GridsterPreviewBridge | null): void {
    gridster.runtime.gridsterPreview = bridge
  }

  function previewStyle(drag = false): void {
    const preview = gridster.runtime.gridsterPreview

    if (gridster.movingItem) {
      if (gridster.modules.compact && drag) {
        gridster.modules.compact.checkCompactItem(gridster.movingItem)
      }
      preview?.previewStyle(gridster.movingItem)
    }
    else {
      preview?.previewStyle(null)
    }
  }

  function onResize(): void {
    if (gridster.el.clientWidth) {
      const $options = gridster.config.$options()
      if ($options.setGridSize) {
        gridster.render.setStyles({
          width: '',
          height: '',
        })
      }
      gridster.setGridSize()
      gridster.calculateLayout()
    }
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

export type GridsterLifecycle = ReturnType<typeof useGridsterLifecycle>
