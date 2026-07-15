import type { Ref } from 'vue'
import type { GridsterConfig } from '../../config/gridsterConfig'
import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { GridsterPreviewBridge, GridsterStore } from './createGridsterStore'
import { isReactive, isRef, onBeforeUnmount, onMounted, toValue, watch } from 'vue'
import { GridsterConfigService } from '../../config/gridsterConfig.constant'
import { createGridsterStore } from './createGridsterStore'
import { provideGridsterStore, tryUseGridsterStore } from './useGridsterStore'

export type GridsterUseOptions = GridsterConfig | Ref<GridsterConfig | undefined>
export type GridsterUseItems<T extends GridsterItemConfig = GridsterItemConfig> = Ref<T[]>

export function useGridster(
  optionsRef: Ref<GridsterConfig | undefined>,
  rootRef: Ref<HTMLElement | null>,
  previewRef: Ref<GridsterPreviewBridge | null>,
): GridsterStore
export function useGridster<T extends GridsterItemConfig>(options: GridsterUseOptions, items: GridsterUseItems<T>): GridsterStore
export function useGridster(options: GridsterUseOptions): GridsterStore
export function useGridster(): GridsterStore
export function useGridster(
  optionsRef?: GridsterUseOptions,
  rootRef?: Ref<HTMLElement | null> | GridsterUseItems,
  previewRef?: Ref<GridsterPreviewBridge | null>,
): GridsterStore {
  if (!optionsRef || !rootRef || !previewRef) {
    return useConsumerGridster(optionsRef, isGridsterItemsRef(rootRef) ? rootRef : undefined)
  }

  const componentRootRef = rootRef as Ref<HTMLElement | null>
  const gridster = tryUseGridsterStore() ?? provideGridsterStore(createGridsterStore(() => resolveOptions(optionsRef), createPlaceholderElement()))
  if (optionsRef.value) {
    gridster.config.setOptionsSource(() => resolveOptions(optionsRef))
  }

  watch(
    optionsRef,
    () => {
      if (!optionsRef.value) {
        return
      }
      gridster.config.setOptionsSource(() => resolveOptions(optionsRef))
      if (componentRootRef.value) {
        gridster.applyOptionsEffect()
      }
    },
    { deep: true },
  )

  onMounted(() => {
    if (!componentRootRef.value) {
      return
    }
    gridster.setEl(componentRootRef.value)
    gridster.setPreviewBridge(previewRef.value)
    gridster.init()
  })

  onBeforeUnmount(() => {
    gridster.setPreviewBridge(null)
    gridster.destroy()
  })

  return gridster
}

function useConsumerGridster(options?: GridsterUseOptions, items?: GridsterUseItems): GridsterStore {
  const existingStore = tryUseGridsterStore()
  const gridster = existingStore ?? provideGridsterStore(createGridsterStore(() => resolveOptions(options), createPlaceholderElement()))

  if (options) {
    gridster.config.setOptionsSource(() => resolveOptions(options))
    watchConsumerOptions(options, gridster)
  }
  if (items) {
    bindItems(gridster, items)
  }

  return gridster
}

function watchConsumerOptions(options: GridsterUseOptions, gridster: GridsterStore): void {
  if (!isRef(options) && !isReactive(options)) {
    return
  }

  if (!isRef(options)) {
    watch(
      options,
      () => {
        gridster.config.setOptionsSource(() => resolveOptions(options))
        if (!gridster.modules.scheduler.isDestroyed()) {
          gridster.applyOptionsEffect()
        }
      },
      { deep: true },
    )
    return
  }

  watch(
    options,
    () => {
      gridster.config.setOptionsSource(() => resolveOptions(options))
      if (!gridster.modules.scheduler.isDestroyed()) {
        gridster.applyOptionsEffect()
      }
    },
    { deep: true },
  )
}

function bindItems(gridster: GridsterStore, items: GridsterUseItems): void {
  gridster.runtime.items = items as Ref<GridsterItemConfig[]>
}

function resolveOptions(options?: GridsterUseOptions): GridsterConfig {
  return toValue(options) ?? GridsterConfigService
}

function isGridsterItemsRef(value: unknown): value is GridsterUseItems {
  return isRef(value) && Array.isArray(value.value)
}

function createPlaceholderElement(): HTMLElement {
  return typeof document === 'undefined' ? ({} as HTMLElement) : document.createElement('div')
}
