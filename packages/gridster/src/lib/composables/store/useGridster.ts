import type { Ref } from 'vue'
import type { GridsterConfig } from '../../config/gridsterConfig'
import type { GridsterInstance } from './createGridsterPublicApi'
import type { GridsterPreviewBridge, GridsterStore } from './createGridsterStore'
import { onBeforeUnmount, onMounted, toValue, watch } from 'vue'
import { GridsterConfigService } from '../../config/gridsterConfig.constant'
import { createGridsterPublicApi } from './createGridsterPublicApi'
import { createGridsterStore } from './createGridsterStore'
import { provideGridsterStore, tryUseGridsterStore } from './useGridsterStore'

export type GridsterUseOptions = GridsterConfig | Ref<GridsterConfig | undefined>

export function useGridster(
  optionsRef: Ref<GridsterConfig | undefined>,
  rootRef: Ref<HTMLElement | null>,
  previewRef: Ref<GridsterPreviewBridge | null>,
): GridsterStore
export function useGridster(options: GridsterUseOptions): GridsterInstance
export function useGridster(): GridsterInstance
export function useGridster(
  optionsRef?: GridsterUseOptions,
  rootRef?: Ref<HTMLElement | null>,
  previewRef?: Ref<GridsterPreviewBridge | null>,
): GridsterStore | GridsterInstance {
  if (!optionsRef || !rootRef || !previewRef) {
    return useConsumerGridster(optionsRef)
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
        gridster.applyOptionsEffect(true)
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

function useConsumerGridster(options?: GridsterUseOptions): GridsterInstance {
  const existingStore = tryUseGridsterStore()
  const gridster = existingStore ?? provideGridsterStore(createGridsterStore(() => resolveOptions(options), createPlaceholderElement()))

  if (options) {
    gridster.config.setOptionsSource(resolveOptions(options))
  }

  return createGridsterPublicApi(gridster)
}

function resolveOptions(options?: GridsterUseOptions): GridsterConfig {
  return toValue(options) ?? GridsterConfigService
}

function createPlaceholderElement(): HTMLElement {
  return typeof document === 'undefined' ? ({} as HTMLElement) : document.createElement('div')
}
