import type { Ref } from 'vue'
import type { GridsterConfig, GridsterConfigStrict } from '../../config/gridsterConfig'
import { readonly, shallowRef } from 'vue'
import { GridsterConfigService } from '../../config/gridsterConfig.constant'
import { merge } from '../../utils/gridsterUtils'

export type GridsterOptionsSource = GridsterConfig | (() => GridsterConfig)

export function useGridsterOptions(optionsSource: GridsterOptionsSource) {
  let source = optionsSource
  const optionsState = shallowRef(resolveOptions())
  const optionsStrictState = shallowRef(mergeOptions(optionsState.value))

  function options(): GridsterConfig {
    return resolveOptions()
  }

  function $options(): GridsterConfigStrict {
    return mergeOptions(resolveOptions())
  }

  function setOptionsSource(nextSource: GridsterOptionsSource): void {
    source = nextSource
    refreshOptions()
  }

  function resolveOptions(): GridsterConfig {
    return typeof source === 'function' ? source() : source
  }

  function refreshOptions(): void {
    optionsState.value = resolveOptions()
    optionsStrictState.value = mergeOptions(optionsState.value)
  }

  function mergeOptions(options: GridsterConfig): GridsterConfigStrict {
    return merge(
      JSON.parse(JSON.stringify(GridsterConfigService)),
      options,
      GridsterConfigService,
    )
  }

  return {
    optionsRef: readonly(optionsState) as Readonly<Ref<GridsterConfig>>,
    optionsStrictRef: readonly(optionsStrictState) as Readonly<Ref<GridsterConfigStrict>>,
    options,
    $options,
    refreshOptions,
    setOptionsSource,
    get mergedOptions() {
      return optionsStrictState.value
    },
  }
}

export type GridsterOptionsController = ReturnType<typeof useGridsterOptions>
