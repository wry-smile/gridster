/**
 * Vue3 provide/inject keys for the gridster lib.
 *
 * Mirrors the angular `inject(Gridster)` / `inject(GridsterPreview)` patterns
 * used by the original `gridsterItem` / `gridsterPreview` components.
 */
import type { InjectionKey } from 'vue'
import type { Gridster, GridsterPreviewBridge } from './gridster'

export const GridsterKey: InjectionKey<Gridster> = Symbol('Gridster')
export const GridsterPreviewKey: InjectionKey<GridsterPreviewBridge> = Symbol('GridsterPreview')
