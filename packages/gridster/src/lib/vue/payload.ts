import type { GridsterItem } from '../core/gridster-item'
import type { GridsterItemConfig, GridsterItemPlace } from '../core/gridster-item-config'

export interface GridsterItemEventPayload {
  item: GridsterItemConfig
  itemComponent: GridsterItem
  previous?: GridsterItemPlace
}
