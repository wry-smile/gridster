import type { ShallowRef } from 'vue'
import type { Gridster } from '../core/gridster'
import type { GridsterItem } from '../core/gridster-item'
import type { Listen } from '../core/runtime'
import { computed, getCurrentScope, onScopeDispose, patchProp, watch } from 'vue'
import { GridType } from '../core/gridster-config'

// Global, capture and explicitly non-passive touch listeners need native options.
// They can start long after setup, so register cleanup on the owning scope now.
export function createScopedListener(): Listen {
  const pending = new Set<() => void>()
  if (getCurrentScope()) {
    onScopeDispose(() => {
      for (const stop of pending) stop()
    })
  }
  return (target, name, handler, options) => {
    const el = target === 'window' ? window : target === 'document' ? document : target
    const listener = (event: Event) => {
      if (handler(event) === false) event.preventDefault()
    }
    const stop = () => {
      if (pending.delete(stop)) el.removeEventListener(name, listener, options)
    }
    el.addEventListener(name, listener, options)
    pending.add(stop)
    return stop
  }
}

export function gridClasses(grid?: Gridster) {
  if (!grid) return
  const options = grid.$options()
  const { gridType } = options
  const mode =
    gridType === GridType.VerticalFixed
      ? GridType.ScrollVertical
      : gridType === GridType.HorizontalFixed
        ? GridType.ScrollHorizontal
        : gridType
  return {
    mobile: grid.mobile,
    gridSize: options.setGridSize,
    'display-grid': grid.showGrid(),
    'gridster-scroll-x': grid.minSized.x,
    'gridster-scroll-y': grid.minSized.y,
    'keep-order': options.keepOrderInMobile,
    'gridster-layer-focused': options.allowMultiLayer && options.focusedLayerIndex !== null,
    [mode]: !grid.mobile && (!options.setGridSize || gridType === GridType.Fit),
  }
}

export function gridPadding(grid?: Gridster) {
  const renderer = grid?.gridRenderer
  if (!renderer) return
  return {
    paddingLeft: `${renderer.getLeftMargin()}px`,
    paddingRight: `${renderer.getRightMargin()}px`,
    paddingTop: `${renderer.getTopMargin()}px`,
    paddingBottom: `${renderer.getBottomMargin()}px`,
  }
}

// The layout algorithm measures the scroll area again within the same call.
export function bindGridMeasurements(grid: Gridster) {
  const el = grid.el
  const sync = { flush: 'sync' } as const
  const stopAxes = watch(
    grid.scrollAxes,
    (axes) => {
      el.classList.toggle('gridster-scroll-x', axes.x)
      el.classList.toggle('gridster-scroll-y', axes.y)
    },
    sync,
  )
  const stopGutter = watch(
    grid.stableGutter,
    (stable) => {
      patchProp(el, 'style', null, { 'scrollbar-gutter': stable ? 'stable' : '' })
    },
    sync,
  )
  const stopSize = watch(
    grid.dimensions,
    (size) => {
      patchProp(el, 'style', null, {
        width: size ? size.width + 'px' : '',
        height: size ? size.height + 'px' : '',
      })
    },
    sync,
  )
  return () => {
    stopAxes()
    stopGutter()
    stopSize()
  }
}

export function useItemBindings(component: ShallowRef<GridsterItem | undefined>) {
  const outside = computed(() => !!component.value?.motion()?.outside)
  const classes = computed(() => {
    const item = component.value
    if (!item) return
    return {
      'gridster-item-moving':
        item.following() ||
        (item.isMoving() && item.gridster.$options().draggable.movingClass !== false),
      'gridster-item-resizing': item.isResizing(),
      'gridster-item-outside': outside.value,
    }
  })
  // Geometry changes do not affect slot content. Keep the last bound style for
  // unrelated Vue renders, and only patch the properties that actually changed.
  let applied: Record<string, string> = {}
  function apply(item: GridsterItem) {
    const next = itemStyle(item)
    if (next === applied) return
    const delta: Record<string, string> = {}
    for (const key in applied) if (!(key in next)) delta[key] = ''
    for (const key in next) if (next[key] !== applied[key]) delta[key] = next[key]
    patchProp(item.el, 'style', null, delta)
    applied = next
  }
  // Coalesce layout passes. Pointer motion (including the last reset) must
  // be observable before another event, without waiting for nextTick.
  watch(
    () => component.value?.layout(),
    () => {
      if (component.value) apply(component.value)
    },
  )
  watch(
    () => component.value?.motion(),
    (current, previous) => {
      if (component.value && (current || previous)) apply(component.value)
    },
    { flush: 'sync' },
  )
  // A second pointer event can arrive before Vue flushes its render queue.
  watch(
    classes,
    (flags, previous) => {
      const el = component.value?.el
      if (!flags || !el) return
      for (const name of Object.keys(flags) as (keyof typeof flags)[]) {
        if (flags[name] !== previous?.[name]) el.classList.toggle(name, flags[name])
      }
    },
    { flush: 'sync' },
  )
  let transition: string | undefined
  watch(
    () => component.value?.isMoving(),
    (moving) => {
      const item = component.value
      if (!item) return
      if (moving && item.gridster.$options().draggable.movingClass === false) {
        transition = item.el.style.transition
        patchProp(item.el, 'style', null, { transition: 'none' })
      } else if (!moving && transition !== undefined) {
        patchProp(item.el, 'style', null, { transition })
        transition = undefined
      }
    },
    { flush: 'sync' },
  )
  return { classes, readStyle: () => applied }
}

function itemStyle(item: GridsterItem) {
  const layout = item.layout()
  const motion = item.motion()
  if (!motion) return layout
  const { left, top, width, height, outside } = motion
  const result = { ...layout }
  if (left !== undefined && top !== undefined) {
    if (outside) {
      result.position = 'fixed'
      result.right = 'auto'
      result.transform = 'none'
      result.left = left + 'px'
      result.top = top + 'px'
    } else Object.assign(result, item.gridster.gridRenderer.positionStyle(left, top))
  }
  if (width !== undefined) result.width = width + 'px'
  if (height !== undefined) result.height = height + 'px'
  return result
}
