import type { Gridster } from './gridster'
import type { GridsterItemConfig } from './gridster-item-config'
import { DirTypes } from './gridster-config'

/** the height of the line that shows where an item is inserted */
const LINE = 4

export function getPreviewStyle(
  grid: Gridster,
  item: GridsterItemConfig,
  line: 'row' | 'column' | null = null,
) {
  const style = grid.gridRenderer.getItemStyle(item)
  style.display = 'block'
  if (line && !grid.mobile) {
    const options = grid.$options()
    const side = options.dirType === DirTypes.RTL ? 'margin-right' : 'margin-left'
    style[line === 'row' ? 'height' : 'width'] = `${LINE}px`
    style[line === 'row' ? 'margin-top' : side] = `${-(options.margin + LINE) / 2}px`
  }
  return style
}
