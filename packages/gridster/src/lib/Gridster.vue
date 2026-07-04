<script setup lang="ts">
import type { GridsterConfig } from './gridsterConfig'
/**
 * Gridster — Vue3 port of angular-gridster2's `gridster` component.
 *
 * Source mapping:
 *   - angular `input.required<GridsterConfig>()` -> Vue `defineProps`
 *   - angular `inject(Renderer2)` / `inject(ElementRef)` -> direct DOM helpers
 *   - angular `effect()` / `viewChild` -> Vue `watch` / template ref
 *   - angular `Subject + debounceTime` -> microtask debouncer in `gridster.ts`
 *
 * IMPORTANT: `provide(GridsterKey, …)` MUST run during setup synchronously,
 * not inside `onMounted`, otherwise child `<GridsterItem>` components fail to
 * inject during their own setup phase. We therefore construct the Gridster
 * instance up front (with a placeholder element) and wire up the real DOM
 * ref once mounted; class methods that need `el` are only called after el
 * is attached.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, toRef } from 'vue'
import { Gridster } from './gridster'
import GridsterPreview from './GridsterPreview.vue'
import { GridsterKey } from './injection-keys'

const props = defineProps<{ options: GridsterConfig }>()

const rootRef = ref<HTMLElement | null>(null)
const gridsterInstance = ref<Gridster | null>(null)

const domRenderer = {
  setStyle(el: Element, name: string, value: string | number | null) {
    if (value === null || value === '') {
      (el as HTMLElement).style.removeProperty(name)
    }
    else {
      (el as HTMLElement).style.setProperty(name, String(value))
    }
  },
  addClass(el: Element, cls: string) {
    el.classList.add(cls)
  },
  removeClass(el: Element, cls: string) {
    el.classList.remove(cls)
  },
  listen(target: string | Element, eventName: string, callback: (event: Event) => void) {
    const realTarget: Element | Window | Document
      = target === 'window' ? window : target === 'document' ? document : (target as Element)
    const handler = callback as EventListener
    realTarget.addEventListener(eventName, handler)
    return () => realTarget.removeEventListener(eventName, handler)
  },
}

// Construct + provide synchronously during setup so descendants (GridsterItem,
// GridsterPreview) can inject immediately. They don't need a live DOM el to
// register themselves — only the first layout pass does, which we trigger in
// onMounted once `rootRef.value` is populated.
//
// `layoutVersion` + `bumpLayout` together bridge a plain TS class (Gridster)
// into Vue's reactivity: every layout / grid-dimension pass bumps the version,
// the `columnsArray` / `rowsArray` computed reads it as a dependency, so the
// v-for below re-renders with the new column/row count. Angular-gridster2 gets
// this for free via its default change detection; Vue needs an explicit bump.
//
// We patch BOTH `calculateLayout` AND `updateGrid` because they have
// overlapping but distinct responsibilities:
//   - `calculateLayout` is called on full layout passes (item add, options
//     change, window resize, first mount).
//   - `updateGrid` is called many times during a drag / resize — it only
//     re-dimensions the grid (`setGridDimensions` + gridColumns.length /
//     gridRows.length mutation), which is exactly what determines how many
//     row/column lines we render. Without patching `updateGrid`, dragging an
//     item past the right / bottom edge won't grow the visible grid lines
//     live — only after the drag ends when `calculateLayout` runs.
const layoutVersion = ref(0)
let bumpPending = false
function bumpLayout() {
  // Defer the actual ref write to the next microtask so a tight
  // calculateLayout → render → (effect that re-triggers calculateLayout)
  // loop collapses into a single bump per tick. Without this guard,
  // Gridster mounts with a stale layout pass warning ("Maximum
  // recursive updates exceeded") when the algorithm writes to state
  // that's tracked by the SFC's columnsArray / rowsArray computed.
  if (bumpPending) {
    return
  }
  bumpPending = true
  nextTick(() => {
    bumpPending = false
    layoutVersion.value++
  })
}
function wrapForReactivity(instance: Gridster) {
  const originalCalculateLayout = instance.calculateLayout.bind(instance)
  instance.calculateLayout = () => {
    originalCalculateLayout()
    bumpLayout()
  }
  const originalUpdateGrid = instance.updateGrid.bind(instance)
  instance.updateGrid = () => {
    originalUpdateGrid()
    bumpLayout()
  }
}

const optionsRef = toRef(props, 'options')
const placeholderEl = document.createElement('div')
const gs = new Gridster(optionsRef, placeholderEl, domRenderer)
wrapForReactivity(gs)
gridsterInstance.value = gs
provide(GridsterKey, gs)

onMounted(() => {
  if (!rootRef.value) {
    return
  }
  // Swap the placeholder element for the real DOM root, then run the first
  // layout so children see correct geometry.
  gs.setEl(rootRef.value)
  // Defer to nextTick so children finish their setup/mount before the first
  // calculateLayout pass — equivalent to angular's `Subject + debounceTime(0)`.
  nextTick(() => gs.calculateLayout())
})

onBeforeUnmount(() => {
  gridsterInstance.value?.destroy()
  gridsterInstance.value = null
})

/**
 * Mirrors angular's `@ViewChild(Gridster)` access pattern: parent components
 * can read either the underlying class instance via `$gridster` or call into
 * `api` directly (calculateLayout / resize / getItemComponent / ...).
 */
defineExpose({
  $gridster: gridsterInstance,
  get api() {
    return gridsterInstance.value?.api
  },
})

// Reactive view of the grid's column/row arrays — used by the v-for below.
// `layoutVersion` is defined earlier (above the Gridster construction) so it
// can be bumped from inside the `calculateLayout` wrapper. Reading it inside
// these computed establishes the dependency that re-renders the v-for after
// each layout pass.
// Read the *array length* (`g.gridColumns.length`) rather than `g.columns` so
// we inherit the `Math.max(columns, floor(curWidth / curColWidth))` floor in
// `Gridster.getNewArrayLength`. That floor is what angular-gridster2 relies on
// to keep the visible grid lines stable during drag — `g.columns` shrinks the
// moment an item is dragged back inside the bounds, but the rendered columns
// stay put until the next calculateLayout pass. Without this, our v-for would
// visually retract grid lines mid-drag (inconsistent with the original).
const columnsArray = computed(() => {
  // touch `layoutVersion` to register a reactive dependency
  void layoutVersion.value
  const g = gridsterInstance.value
  return g ? new Array(g.gridColumns.length) : []
})
const rowsArray = computed(() => {
  void layoutVersion.value
  const g = gridsterInstance.value
  return g ? new Array(g.gridRows.length) : []
})

const columnStyleAt = (i: number) => gridsterInstance.value?.gridRenderer.getGridColumnStyle(i) ?? {}
const rowStyleAt = (i: number) => gridsterInstance.value?.gridRenderer.getGridRowStyle(i) ?? {}
</script>

<template>
  <div ref="rootRef" class="gridster">
    <div
      v-for="(c, i) in columnsArray"
      :key="`col-${i}`"
      class="gridster-column"
      :style="columnStyleAt(i)"
    />
    <div
      v-for="(r, i) in rowsArray"
      :key="`row-${i}`"
      class="gridster-row"
      :style="rowStyleAt(i)"
    />
    <slot />
    <GridsterPreview />
  </div>
</template>

<style>
/*
 * Note: angular-gridster2 used `gridster { ... }` (tag selector) because its
 * templates are tag-based and components opt out of view encapsulation. Vue
 * templates use plain `<div class="gridster">` (we don't have a custom
 * `gridster` element), so we must select by class. The angular-style tag
 * selectors would silently match nothing here.
 */
.gridster {
  position: relative;
  box-sizing: border-box;
  background: grey;
  width: 100%;
  height: 100%;
  user-select: none;
  display: block;
}

.gridster.fit {
  overflow-x: hidden;
  overflow-y: hidden;
}

.gridster.scrollVertical {
  overflow-x: hidden;
  overflow-y: auto;
}

.gridster.scrollHorizontal {
  overflow-x: auto;
  overflow-y: hidden;
}

.gridster.fixed {
  overflow: auto;
}

.gridster.mobile {
  overflow-x: hidden;
  overflow-y: auto;
}

.gridster.mobile .gridster-item {
  position: relative;
}

.gridster.gridSize {
  height: initial;
  width: initial;
}

.gridster.gridSize.fit {
  height: 100%;
  width: 100%;
}

.gridster .gridster-column,
.gridster .gridster-row {
  position: absolute;
  display: none;
  transition: transform 0.3s;
  box-sizing: border-box;
}

.gridster.display-grid .gridster-column,
.gridster.display-grid .gridster-row {
  display: block;
}

.gridster .gridster-column {
  border-left: 1px solid white;
  border-right: 1px solid white;
}

.gridster .gridster-row {
  border-top: 1px solid white;
  border-bottom: 1px solid white;
}
</style>
