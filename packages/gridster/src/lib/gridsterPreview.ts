import type { Gridster, GridsterPreviewBridge } from './gridster'
import type { GridsterItemConfig } from './gridsterItemConfig'
import type { DomStyle } from './gridsterRenderer'

// The SFC adapter for GridsterPreview only needs setStyle to drive the
// preview overlay visibility + position. We accept that narrower contract
// here instead of requiring the full DomStyle (addClass/removeClass are
// unused by the preview path).
interface PreviewRenderer {
  setStyle: DomStyle['setStyle']
}

/**
 * Vue3 port of angular-gridster2's `GridsterPreview` component.
 *
 * Mirrors the tiny angular component: a single empty host element whose
 * visibility is driven by `previewStyle(item)`. The SFC template just renders
 * `<div ref="previewRef" class="gridster-preview"></div>` and wires this class.
 */
export class GridsterPreview implements GridsterPreviewBridge {
  private readonly el: HTMLElement
  private readonly gridster: Gridster
  private readonly renderer: PreviewRenderer

  constructor(el: HTMLElement, gridster: Gridster, renderer: PreviewRenderer) {
    this.el = el
    this.gridster = gridster
    this.renderer = renderer
  }

  previewStyle(item: GridsterItemConfig | null): void {
    if (item) {
      this.renderer.setStyle(this.el, 'display', 'block')
      this.gridster.gridRenderer.updateItem(this.el, item, this.renderer as unknown as DomStyle)
    }
    else {
      this.renderer.setStyle(this.el, 'display', '')
    }
  }
}
