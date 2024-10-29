import { withInstall } from '@/utils/component'
import _Gridster from './Gridster/index.vue'
import _GridsterItem from './GridsterItem/index.vue'

export { CompactTypeEnum, DirEnum, DisplayGridEnum, GridTypeEnum } from './enums'
export { getDefaultGridsterProps } from './Gridster/props'
export type { GridsterComponentInterface } from './Gridster/types/girdster'
export type { Gridster$OptionsType } from './Gridster/types/options'
export type { DragBase, DragBaseType, Draggable, GridsterPropsType, PushDirections, PushDirectionsType, Resizable, ResizableType } from './Gridster/types/props'
export type { GridsterResizeEventType } from './Gridster/types/resizeEvent'

export { useGridsterPush } from './GridsterItem/hooks/useGridsterPush'
export { getDefaultGridsterItemProps } from './GridsterItem/props'
export type { GridsterItemComponentInterface, ResizableHandlesType } from './GridsterItem/types/gridsterItem'

export type { GridsterItemPropsType, GridsterItemType } from './GridsterItem/types/props'

const Gridster = withInstall(_Gridster)
const GridsterItem = withInstall(_GridsterItem)
export { Gridster, GridsterItem }
