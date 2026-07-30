import type { GridsterItemConfig } from '../../types/gridsterItemConfig'

export function createCurrentItemMatcher(target: GridsterItemConfig): (item: GridsterItemConfig) => boolean {
  const id = target.id
  if (id !== undefined && id !== null) {
    return item => item === target || item.id === id
  }

  return item => item === target
}
