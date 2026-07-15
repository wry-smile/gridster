import type { GridsterConfig, GridsterConfigStrict } from '../../config/gridsterConfig'
import { GridsterConfigService } from '../../config/gridsterConfig.constant'
import { merge } from '../../utils/gridsterUtils'

export type GridsterOptionsSource = GridsterConfig | (() => GridsterConfig)

export function useGridsterOptions(optionsSource: GridsterOptionsSource) {
  let source = optionsSource
  let mergedOptions = mergeOptions()

  function options(): GridsterConfig {
    return typeof source === 'function' ? source() : source
  }

  function $options(): GridsterConfigStrict {
    mergedOptions = mergeOptions()
    return mergedOptions
  }

  function setOptionsSource(nextSource: GridsterOptionsSource): void {
    source = nextSource
    mergedOptions = mergeOptions()
  }

  function mergeOptions(): GridsterConfigStrict {
    return merge(
      JSON.parse(JSON.stringify(GridsterConfigService)),
      options(),
      GridsterConfigService,
    )
  }

  return {
    options,
    $options,
    setOptionsSource,
    get mergedOptions() {
      return mergedOptions
    },
  }
}

export type GridsterOptionsController = ReturnType<typeof useGridsterOptions>
