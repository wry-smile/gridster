import type { InjectionKey } from 'vue'
import type { GridsterStore } from './createGridsterStore'
import { inject, provide } from 'vue'

const GridsterStoreKey = Symbol('GridsterStore') as InjectionKey<GridsterStore>

export function provideGridsterStore(store: GridsterStore): GridsterStore {
  provide(GridsterStoreKey, store)
  return store
}

export function useGridsterStore(): GridsterStore {
  const store = tryUseGridsterStore()
  if (!store) {
    throw new Error('Gridster store was not found. Make sure the component is used inside <Gridster>.')
  }
  return store
}

export function tryUseGridsterStore(): GridsterStore | null {
  return inject(GridsterStoreKey, null)
}
