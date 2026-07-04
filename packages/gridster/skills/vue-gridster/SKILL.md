---
name: vue-gridster
description: |
  Build Vue 3 draggable / resizable widget dashboards using @wry-smile/gridster
  (Vue 3 port of angular-gridster2). Load this skill when the user asks for a
  Vue 3 grid layout with drag, resize, push, swap, compact, multi-layer
  widgets, mobile breakpoint stacking, or any "gridster"-like behavior in a
  Vue app — phrases like "vue3 gridster", "vue draggable dashboard", "vue
  resize widget layout", "@wry-smile/gridster", "vue widget grid drag resize",
  "admin dashboard tiles", "movable KPI cards", "draggable kanban-style
  grid". Do NOT load for: angular-gridster2 (Angular only — different
  package, `@wry-smile/gridster` is the Vue port), React/Angular/Svelte
  analogues (react-grid-layout, angular-gridster2, svelte-grid, etc.),
  pure CSS Grid / Flexbox layouts, or static card grids that do not need
  drag/resize behavior.
---

# vue-gridster

Author Vue 3 widget dashboards using `@wry-smile/gridster`. The library
mirrors `angular-gridster2` API 1:1 — GridsterConfig, GridsterItemConfig,
draggable / resizable / push / swap / compact / multi-layer — but exposes
them as Vue 3 components with Composition-API idioms (provide/inject,
shallowRef + watch, defineExpose for imperative handles).

## Inputs to collect

- Widget payload: list shape (x/y/cols/rows plus any extra fields you want
  to track, e.g. `{ id, title }` or `{ id, label, color }`).
- Container dimensions: grid needs a definite height to position items.
  Wrap with a fixed-height parent or full-bleed `flex-1` inside a layout.
- Behavior knobs: pick from {drag, resize, push, swap, compact, multi-layer,
  empty-cell events}. If the user is non-specific, default to a "drag +
  resize + push" dashboard.
- Mobile behavior: ask if items should stack below a breakpoint
  (`mobileBreakpoint` + `useBodyForBreakpoint`) or stay grid-like.

If the user only asks "make a widget dashboard", pick a reasonable default
(fit grid + drag + resize + push, mobileBreakpoint 640, margin 10) and
proceed. Surface the choice so they can change it.

## Procedure

### 1. Install and import

```sh
pnpm add @wry-smile/gridster
```

```ts
import {
  Gridster, GridsterItem,
  CompactType, GridType, DisplayGrid,
} from '@wry-smile/gridster'
import '@wry-smile/gridster/styles.css'
```

Three things to keep straight:
- The CSS import is **required** — grid lines, absolute item positioning,
  mobile stacking, and the resize handles all live there. CSS uses
  class selectors (not `gridster` tag selectors like the Angular original)
  because Vue templates emit `<div class="gridster">`.
- Library exports both Vue components (`Gridster`, `GridsterItem`,
  `GridsterPreview`) and the underlying plain TS classes for advanced use
  (`GridsterCore`, `GridsterItemCore`). Most apps only need the components.
- The Vue 3 port ships ESM + CJS bundles plus type declarations. No peer
  dep on Angular; `vue` is the only runtime requirement.

### 2. Build the minimal dashboard

```vue
<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { CompactType, DisplayGrid, Gridster, GridsterItem, GridType } from '@wry-smile/gridster'
import { reactive, ref } from 'vue'
import '@wry-smile/gridster/styles.css'

interface Widget extends GridsterItemConfig { id: number; title: string }

const widgets = ref<Widget[]>([
  { id: 1, x: 0, y: 0, cols: 2, rows: 1, title: 'A' },
  { id: 2, x: 2, y: 0, cols: 2, rows: 2, title: 'B' },
  { id: 3, x: 4, y: 0, cols: 1, rows: 1, title: 'C' },
])

const options = reactive<GridsterConfig>({
  gridType: GridType.Fit,
  compactType: CompactType.None,
  margin: 10,
  outerMargin: true,
  displayGrid: DisplayGrid.Always,
  swap: false,
  pushItems: true,
  pushDirections: { north: true, east: true, south: true, west: true },
  draggable: { enabled: true },
  resizable: { enabled: true },
  mobileBreakpoint: 640,
})
</script>

<template>
  <div style="height: 520px"> <!-- grid needs a definite container height -->
    <Gridster :options="options">
      <GridsterItem v-for="w in widgets" :key="w.id" :item="w">
        <div class="p-3">{{ w.title }}</div>
      </GridsterItem>
    </Gridster>
  </div>
</template>
```

Why each line is there:
- `reactive(options)` + watch-on-`options` deep mode inside the lib makes
  runtime toggle of `swap` / `pushItems` reflect without a remount.
- `:key` must be stable per widget (use the id) — losing keys drops state.
- The outer `<div>` with explicit height is what makes item positioning
  resolve. `gridType: 'fit'` resizes the cell sizes to the container.

### 3. Adding runtime controls

The playground uses one `tick` ref + `Object.assign(options, options)` after
each control change. Reason: the lib's options watcher is deep, but mutating
a single nested property through a `@change` handler needs an extra nudge
so the deep watcher fires. Two equivalent patterns work:

```ts
function touchOptions() { Object.assign(options, options) }
```

```vue
<input v-model.number="options.margin" @change="touchOptions">
<input type="checkbox" v-model="options.pushItems" @change="touchOptions">
```

For most trivial cases the library's watcher already responds — try the
control without `touchOptions` first, add it only if the layout doesn't
recompute.

### 4. Drag hooks

```ts
const lastEvent = ref('')

function onDragStart(item: GridsterItemConfig, _comp: unknown, _ev: MouseEvent) {
  lastEvent.value = `start: ${(item as any).id}`
}
function onDragStop(item: GridsterItemConfig, _comp: unknown, _ev: MouseEvent) {
  lastEvent.value = `stop: ${(item as any).id}`
}
function onDropOver(source: GridsterItemConfig, target: GridsterItemConfig) {
  lastEvent.value = `over: ${(source as any).id} -> ${(target as any).id}`
}

options.draggable = {
  enabled: true,
  delayStart: 0,                       // ms — set 100-300 for touch input
  ignoreContentClass: 'gridster-item-content',
  ignoreContent: false,                // true → only `dragHandleClass` initiates drag
  dragHandleClass: 'drag-handler',
  start: onDragStart,
  stop: onDragStop,
  dropOverItems: true,                 // allow dropping on top of another
  dropOverItemsCallback: onDropOver,
}
```

Two stop semantics — `stop` returning `void` accepts the drop, returning a
`Promise<false>` cancels it. Use the promise form when you need validation
("ask backend if the move is legal, then commit").

### 5. Resize handles

```ts
options.resizable = {
  enabled: true,
  handles: {
    s: true, e: true, n: true, w: true,
    se: true, ne: true, sw: true, nw: true,
  },
}
```

Each item can narrow the grid-level defaults:

```ts
{ id: 7, x: 0, y: 3, cols: 2, rows: 2,
  resizableHandles: { se: true, e: false, s: false },
  minItemRows: 2, maxItemRows: 4,
  minItemCols: 2, maxItemCols: 4 }
```

`minItemCols/Rows`, `maxItemCols/Rows`, `minItemArea`, `maxItemArea` —
all inherited from global `options` and overridable per item.

### 6. Push vs swap vs compact

These three are the position-conflict strategy:

- `swap: true` — drop on another item → they swap positions, no ripple.
  Default behavior. Mental model: "two items trade seats".
- `pushItems: true` — drop into a wall of items → neighbors get shoved
  out of the way along `pushDirections`. Goes well with
  `pushResizeItems: true` (resize also pushes).
- `compactType` — when items shrink or get removed, refill empty cells.
  `CompactUp` packs vertically (gravity pulls up), `CompactLeft` packs
  horizontally, `CompactUp&Left` (or any diagonal combo) packs diagonally,
  `CompactGrid` does both directions greedily.

Default config sets `pushItems: false, swap: true, compactType: none`.
For a dashboard feel, flip to `pushItems: true, swap: false,
compactType: CompactUp`. For a kanban / scheduler, keep `swap: true`.
For an editor where the user can both drop and resize, turn all three on.

### 7. Multi-layer (z-stack) widgets

```ts
options.allowMultiLayer = true
options.defaultLayerIndex = 0
options.maxLayerIndex = 3
options.baseLayerIndex = 1

const itemRefs = new Map<number, InstanceType<typeof GridsterItem> | null>()
```

```vue
<GridsterItem
  v-for="w in widgets"
  :key="w.id"
  :ref="(el) => { itemRefs.set(w.id, el as InstanceType<typeof GridsterItem> | null) }"
  :item="{ ...w, layerIndex: 1 }"
/>
```

```ts
itemRefs.get(1)?.bringToFront(1)   // bring item 1 up one layer
itemRefs.get(1)?.sendToBack(1)     // down one layer
itemRefs.get(1)?.getLayerIndex()   // current layer number
```

The SFC exposes `bringToFront / sendToBack / getLayerIndex /
canBeDragged / canBeResized` via `defineExpose`, so consumer code never
needs to import `GridsterItemCore` or dig through
`gridster.api.getItemComponent()`.

### 8. Imperative grid API

Get a handle to the underlying instance through a template ref:

```vue
<Gridster ref="gs" :options="options">...</Gridster>
```

```ts
const gsRef = ref<InstanceType<typeof Gridster> | null>(null)
gsRef.value?.api.calculateLayout()              // recompute after data change
gsRef.value?.api.resize()                       // trigger size recalc
gsRef.value?.api.getNextPossiblePosition({ x: 0, y: 0, cols: 1, rows: 1 })
gsRef.value?.api.getFirstPossiblePosition({ x: 0, y: 0, cols: 1, rows: 1 })
gsRef.value?.api.getLastPossiblePosition({ x: 0, y: 0, cols: 1, rows: 1 })
gsRef.value?.api.getItemComponent(myItem)      // raw GridsterItem instance
```

Call `calculateLayout()` whenever external state changes (data fetch
complete, prop update, async add). The library debounces these internally
via a microtask scheduler, but imperative addition of items still benefits
from an explicit nudge.

### 9. Container styling gotchas

- The grid host `div` (your wrapper) **must have a definite height** —
  `px`, `vh`, `flex-1` inside a flex parent, etc. Without it, the grid
  collapses to zero and items stack.
- `gridType: 'fit'` (the default) squeezes cells to fill width.
  `gridType: 'scrollVertical'` keeps fixed-row-height fitting, scrolls
  vertically. `gridType: 'fixed'` uses `fixedColWidth` / `fixedRowHeight`
  for both axes. See the playground `GridTypesView` for side-by-side.
- `useTransformPositioning: true` (default) uses `transform: translate3d`
  for hot-path drags, smoother on mobile. Set `false` to debug layout via
  `top` / `left` in DevTools.
- `outerMargin: false` removes the gap between the outer item and the
  container border. Use when you want edge-to-edge tiles.
- Import `@wry-smile/gridster/styles.css` once in your app entry — every
  gridder needs the `.gridster` / `.gridster-item` / `.gridster-preview`
  base rules.

### 10. Mobile breakpoint

```ts
options.mobileBreakpoint = 640          // px threshold
options.useBodyForBreakpoint = false     // measure container, not window
```

Below the breakpoint the `.gridster.mobile` class is added; items become
relatively positioned and stack vertically. If your grid lives inside a
narrow sidebar, leave `useBodyForBreakpoint: false` so the grid measures
its own width (not the user's phone-screen width).

### 11. Empty cell events

The grid supports click / contextmenu / drop / drag on empty cells
(useful for grid-as-selector UIs):

```ts
options.enableEmptyCellClick = true
options.enableEmptyCellDrop = true
options.emptyCellClickCallback = (ev, item) => { /* item is a default-sized candidate */ }
options.emptyCellDragCallback  = (ev, item) => { /* excel-style marquee selection */ }
options.emptyCellDragMaxCols = 50
options.emptyCellDragMaxRows = 50
```

`item` is a fully-formed `GridsterItemConfig` you can mutate and pass to
your `addItem` flow.

## Output contract

A working Vue 3 dashboard in **one** `.vue` SFC plus the necessary
imports. The deliverable typically has:

- `<script setup>` with `reactive<GridsterConfig>` and a
  `ref<GridsterItemConfig[]>` for widget data.
- `<Gridster>` + `<GridsterItem v-for :item :key>`.
- Outer wrapper with definite height.
- One `@wry-smile/gridster/styles.css` import in app entry.

When the request is more involved (multi-layer + drag/resize + swap +
compact + mobile), still ship the file count the user wants — don't
shard into sub-components unless they ask.

### Cross-platform install notes

All package manager commands in this skill work identically on macOS,
Linux, and Windows (PowerShell, cmd, or WSL). `pnpm add`,
`npm install`, and `yarn add` are cross-platform — no shell-specific
syntax is required beyond the package-manager invocation itself.

## Failure handling

- **Items stack on top of each other at (0,0)** — outer wrapper has no
  height, OR mobileBreakpoint tripped and the grid is in `.mobile` mode.
  Fix: give container a height; lower `mobileBreakpoint` or set
  `useBodyForBreakpoint` to match the container.
- **Drag/Resize doesn't work** — check `draggable.enabled` /
  `resizable.enabled` aren't stuck on the per-item default (`true`),
  and remember `:ref="(el) => ..."` on `<GridsterItem>` is needed to
  call imperative methods.
- **Layout doesn't update when options change** — wire `@change` on
  each control to bump a `tick` ref / `Object.assign(options, options)`.
  This is rare with deep watchers but happens with nested mutations
  the watcher didn't traverse.
- **`Maximum recursive updates exceeded` warning** — happens when the
  SFC reactivity bridge + a watcher re-triggers layout continuously.
  Don't fight it; the library's `scheduleLayout` microtask debouncer is
  idempotent. The warning is a Vue-side artifact, not a real bug, and
  doesn't block functionality.
- **Type errors on `draggable.start/stop`** — signatures are
  `(item: GridsterItemConfig, itemComponent: GridsterItem, event: MouseEvent)`
  but `item` is your own extended interface; narrow with `(item as any).id`
  inside the callback or cast at the top.
- **Need to support legacy Angular API** — `@wry-smile/gridster` is the
  Vue port; the original Angular package is `angular-gridster2`. They
  share option names but **not** import paths. Don't import from the
  wrong package — the runtime API surfaces differ on templates.

## Examples

### A: draggable resize dashboard with push

Input: "I want a Vue 3 dashboard where I can drag and resize cards around,
and when a card bumps into others they shift out of the way."

Output: see Procedure step 2 with `pushItems: true, swap: false,
compactType: CompactUp`.

### B: multi-layer stacked widget

Input: "Three overlapping widgets at the same coordinates, with buttons
to bring each to front."

Output: see Procedure step 7. Wrap each `<GridsterItem>` in a colored
div and call `itemRefs.get(id)?.bringToFront(1)` from a button
(`@mousedown="$event.preventDefault();"` to keep the click from
starting a drag). The `playground/src/views/MultiLayerView.vue`
file is the canonical implementation.

### C: dynamic widget list driven by fetched data

Input: "The widgets come from an API and the user can add a new one."

```ts
const widgets = ref<Widget[]>([])

onMounted(async () => {
  widgets.value = await fetchWidgets()
})

function addWidget() {
  const id = Math.max(0, ...widgets.value.map(w => w.id)) + 1
  widgets.value.push({
    id,
    x: 0, y: 0,
    cols: 1, rows: 1,
    // Gridster auto-places if x/y are 0,0 if no collision;
    // use api.getFirstPossiblePosition() for an explicit slot.
    item: undefined as any,
  })
}
```

For guaranteed placement, set `x: 0, y: 0, cols: 1, rows: 1` on the new
item and the library auto-positions it on the first free spot via
the `compactType` strategy.
