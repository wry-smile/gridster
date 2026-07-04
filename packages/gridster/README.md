# @wry-smile/gridster

Drag, resize, push, swap, compact, multi-layer widget dashboards for Vue 3.

This is the Vue 3 port of [angular-gridster2](https://github.com/tiberiuzuld/angular-gridster2). The option surface, the layout algorithm, and the collision strategies are kept 1:1 with the upstream — the implementation is rewritten for Vue 3 Composition API (`provide` / `inject`, `shallowRef`, `<script setup>`) with full TypeScript strict.

## Install

```sh
pnpm add @wry-smile/gridster
```

The CSS file is shipped at `@wry-smile/gridster/styles.css` and **must** be imported once in your app entry — it carries the `.gridster` container, `.gridster-item` absolute positioning, mobile-stacking rules, and the eight resize handles.

## Quick start

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { CompactType, DisplayGrid, Gridster, GridsterItem, GridType } from '@wry-smile/gridster'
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
  displayGrid: DisplayGrid.Always,
  pushItems: true,
  pushDirections: { north: true, east: true, south: true, west: true },
  draggable: { enabled: true },
  resizable: { enabled: true },
  mobileBreakpoint: 640,
})
</script>

<template>
  <div style="height: 520px">
    <Gridster :options="options">
      <GridsterItem v-for="w in widgets" :key="w.id" :item="w">
        <div class="p-3">{{ w.title }}</div>
      </GridsterItem>
    </Gridster>
  </div>
</template>
```

The wrapper `div` needs a definite height — `px`, `vh`, or `flex-1` inside a flex parent — because item coordinates resolve against the container size.

## Core options

| Option | Default | Notes |
|---|---|---|
| `gridType` | `'fit'` | `'fit'` / `'scrollVertical'` / `'scrollHorizontal'` / `'fixed'` / `'verticalFixed'` / `'horizontalFixed'` |
| `compactType` | `'none'` | `'compactUp'` / `'compactLeft'` / 4 diagonals / `'compactGrid'` |
| `margin` | `10` | Gap between items, px |
| `outerMargin` | `true` | Apply gap to container edges |
| `minCols` / `maxCols` | `1` / `100` | Column count bounds |
| `minRows` / `maxRows` | `1` / `100` | Row count bounds |
| `mobileBreakpoint` | `640` | Stack below this width (use `useBodyForBreakpoint` for body width) |
| `swap` | `true` | Drop on another item swaps positions |
| `pushItems` | `false` | Push neighbours out of the way while dragging/resizing |
| `pushDirections` | `{north,east,south,west}` all true | Limit push vectors |
| `pushResizeItems` | `false` | Resize also pushes neighbours |
| `displayGrid` | `'onDrag&Resize'` | Show row/column lines: `'always'` / `'onDrag&Resize'` / `'none'` |
| `draggable` | `{ enabled: false, ... }` | Whole-grid drag settings |
| `resizable` | `{ enabled: false, ... }` | Whole-grid resize settings |
| `allowMultiLayer` | `false` | Multiple widgets on the same cell, different layers |
| `useTransformPositioning` | `true` | `transform: translate3d` instead of `top` / `left` (smoother on mobile) |

See `GridsterConfig` in `dist/gridster.d.ts` for the full set.

## Collision strategies

Three independent switches, all runtime-toggleable:

- **Swap** (`swap: true`, default) — drop on top of an item → the two trade seats. Mental model: "two items trade places".
- **Push** (`pushItems: true`) — drop into a wall → neighbours get shoved along `pushDirections`. Combine with `pushResizeItems` to make resize also push.
- **Compact** (`compactType: CompactUp` / `CompactLeft` / `CompactGrid` / …) — when items shrink or get removed, refill empty cells automatically.

For dashboards use `pushItems + compactType: CompactUp`; for kanban / scheduler UIs keep `swap` on.

## Per-item overrides

```ts
const item: GridsterItemConfig = {
  x: 0, y: 0, cols: 2, rows: 2,
  dragEnabled: true,
  resizeEnabled: true,
  resizableHandles: { se: true, e: false, s: false },
  minItemCols: 2, maxItemCols: 4,
  minItemRows: 2, maxItemRows: 4,
  layerIndex: 1,           // for multi-layer stacking
}
```

Inherits everything from the grid-level defaults, can be overridden per item.

## Events

The components emit; `GridsterConfig` carries callbacks for grid-level events.

**GridsterItem events** (Vue emits):

- `item-init` — `({ item, itemComponent })` first mount
- `item-change` — `({ item, itemComponent })` `x` / `y` / `cols` / `rows` mutated
- `item-resize` — `({ item, itemComponent })` pixel width / height changed

**Grid callbacks** (`GridsterConfig`):

- `initCallback(gridster, api)` — first layout pass done
- `destroyCallback(gridster)` — before teardown
- `gridSizeChangedCallback(gridster)` — column or row count changed
- `itemInitCallback(item, itemComponent)` / `itemChangeCallback` / `itemResizeCallback` / `itemRemovedCallback`
- `draggable.start` / `draggable.stop` — drag hooks (return `Promise<false>` from `stop` to cancel a drop)
- `emptyCellClickCallback` / `emptyCellContextMenuCallback` / `emptyCellDropCallback` / `emptyCellDragCallback` — only fire when the matching `enableEmptyCell*` flag is on

## Imperative API

```ts
const gridsterRef = ref<InstanceType<typeof Gridster> | null>(null)

gridsterRef.value?.api.calculateLayout()                 // recompute layout
gridsterRef.value?.api.resize()                          // trigger a size recalculation
gridsterRef.value?.api.getFirstPossiblePosition(newItem) // scan from (0, 0)
gridsterRef.value?.api.getNextPossiblePosition(newItem, { x: 2, y: 5 })
gridsterRef.value?.api.getLastPossiblePosition(newItem)
gridsterRef.value?.api.getItemComponent(item)            // raw GridsterItem class instance
```

Per-item imperative actions on `<GridsterItem>`:

```ts
itemRefs.get(id)?.bringToFront(1)
itemRefs.get(id)?.sendToBack(1)
itemRefs.get(id)?.getLayerIndex()
itemRefs.get(id)?.canBeDragged()
itemRefs.get(id)?.canBeResized()
```

## Multi-layer (z-stack) widgets

```ts
options.allowMultiLayer = true
options.defaultLayerIndex = 0
options.maxLayerIndex = 3
options.baseLayerIndex = 1
```

Stack widgets at the same `(x, y)` on different `layerIndex` values; use the imperative `bringToFront` / `sendToBack` to reorder them.

## RTL

```ts
import { DirTypes } from '@wry-smile/gridster'
options.dirType = DirTypes.RTL
```

## Styling

The imported `styles.css` provides the base rules. Override by targeting:

- `.gridster` — root container
- `.gridster-item` — each item
- `.gridster-preview` — drag/resize preview overlay
- `.gridster-item-resizable-handler.handle-{n,s,e,w,ne,nw,se,sw}` — resize handles
- `.gridster.mobile` — applied when `mobileBreakpoint` triggers

CSS uses class selectors (not `<gridster>` tag selectors like the Angular original) because Vue templates use `<div class="gridster">`. Everything is plain CSS — no CSS-in-JS or runtime cost.

## TypeScript

Every public surface ships `.d.ts`. The full type tree is generated by `vue-tsc` + `unplugin-dts` and rolled up into a single `dist/gridster.d.ts` via `@microsoft/api-extractor`. Open it in your IDE for autocomplete and JSDoc on every option.

## Browser support

Modern evergreen browsers (Chrome / Edge / Firefox / Safari latest two). The library uses `Promise.resolve().then()` microtask debouncing and ES2022 syntax — no IE / legacy support.

## License

ISC. See `package.json` for details.

## Related

- [`angular-gridster2`](https://github.com/tiberiuzuld/angular-gridster2) — the upstream library
- [AI authoring skill](./skills/vue-gridster/SKILL.md) — `SKILL.md` loaded by other AIs to author dashboards directly
