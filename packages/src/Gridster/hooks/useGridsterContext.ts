import type { GridsterComponentInterface } from '../types/girdster'
import { inject, type InjectionKey, provide } from 'vue'

export const GridsterContextKey: InjectionKey<GridsterComponentInterface> = Symbol('GridsterContext')

export function createGridsterContext(gridster: GridsterComponentInterface) {
  provide(GridsterContextKey, gridster)
}

export function useGridsterContext() {
  const gridster = inject(GridsterContextKey)
  if (!gridster) {
    throw new Error('useGridsterContext() must be used within a Gridster component')
  }
  return gridster
}
