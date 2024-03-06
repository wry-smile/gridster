import { inject, provide } from 'vue'
import type { GridsterComponentInterface } from '../types/girdster'

const GRIDSTER_CONTEXT = Symbol('gridster-context')

export function createGridsterContext(params: GridsterComponentInterface) {
  provide(GRIDSTER_CONTEXT, params)
}

export function useGridsterContext() {
  return inject<GridsterComponentInterface>(GRIDSTER_CONTEXT)! || {}
}
