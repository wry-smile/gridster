import type { Ref } from 'vue'
import type { GridsterItemConfig } from '../../types/gridsterItemConfig'
import type { WatchPausableReturn } from '../shared/watchPausable'
import type { GridsterStore } from './createGridsterStore'
import { nextTick } from 'vue'
import { watchPausable } from '../shared/watchPausable'

export interface GridsterWatchPropsOptions {
  gridster: GridsterStore
  items: Ref<GridsterItemConfig[] | undefined>
  hasItemsModel: () => boolean
  emitItems: (items: GridsterItemConfig[]) => void
}

export interface GridsterWatchPropsReturn {
  stop: () => void
}

export function useGridsterWatchProps(options: GridsterWatchPropsOptions): GridsterWatchPropsReturn {
  const { gridster, items, hasItemsModel, emitItems } = options
  let pauseStore: WatchPausableReturn

  const pauseModel = watchPausable(
    () => [items.value, items.value?.length] as const,
    ([nextItems]) => {
      if (!Array.isArray(nextItems)) {
        return
      }

      pauseStore?.pause()
      gridster.setItems(nextItems)
      void nextTick(() => {
        pauseStore?.resume()
      })
    },
    { immediate: true },
    { flushPendingOnResume: false },
  )

  pauseStore = watchPausable(
    () => [gridster.runtime.items.value, gridster.runtime.items.value.length] as const,
    ([nextItems]) => {
      if (!hasItemsModel()) {
        return
      }

      pauseModel.pause()
      emitItems([...nextItems])
      void nextTick(() => {
        pauseModel.resume()
      })
    },
    {
      flush: 'sync',
      immediate: hasItemsModel() && gridster.runtime.items.value.length > 0,
    },
    { flushPendingOnResume: false },
  )

  function stop(): void {
    pauseModel.stop()
    pauseStore.stop()
  }

  return { stop }
}
