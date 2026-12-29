# @wry-smile/gridster

Vue 3 Gridster components and composables, ported from `angular-gridster2`.

Use `Gridster` and `GridsterItem` to render draggable, resizable dashboard
layouts, and use `useGridster` to manage items, options, and event hooks from
Vue components.

## Installation

```bash
pnpm add @wry-smile/gridster
```

Import the stylesheet once in your app entry, layout, or dashboard view:

```ts
import '@wry-smile/gridster/styles.css'
```

## Reactive layout

```vue
<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { Gridster, useGridster } from '@wry-smile/gridster'
import { reactive, ref } from 'vue'
import '@wry-smile/gridster/styles.css'

const items = ref<GridsterItemConfig[]>([
  { id: 'visits', title: 'Visits', x: 0, y: 0, cols: 2, rows: 1 },
  { id: 'orders', title: 'Orders', x: 2, y: 0, cols: 1, rows: 1 },
])
const selected = ref<GridsterItemConfig[]>([])
const options = reactive<GridsterConfig>({
  minCols: 4,
  minRows: 3,
  pushItems: true,
  draggable: { enabled: true, keyboard: true },
  resizable: { enabled: true, keyboard: true },
  selectable: { enabled: true, multiple: true },
})
const grid = useGridster(options)

function grow() {
  const item = items.value[0]
  const result = grid.api?.updateItem(item, { cols: item.cols + 1 })
  if (result && !result.ok) console.info(result.reason)
}
</script>

<template>
  <button @click="grow">Grow Visits</button>
  <Gridster v-model:items="items" v-model:selected="selected" style="height: 480px">
    <template #item="{ item, moving, selected: active }">
      <strong :class="{ moving, active }">{{ item.title }}</strong>
    </template>
  </Gridster>
</template>
```

The `#item` slot renders a card per item. Keys default to `id`, then the index.
Pass `item-key="uuid"` or a key function when using another identifier.
The slot also exposes `index`, `grid`, `resizing`, `bringToFront` and `sendToBack`.
Use `#hover` for empty-cell hover content. For direct control of card attributes,
render `GridsterItem` in the default slot and omit `#item`.

Use writable objects for `v-model:items`. The engine updates geometry in place
and the component emits a new array. The selection holds references to these objects.
After mount, preview with `grid.api.canPlace(item, change)` and commit with
`grid.api.updateItem(item, change)` or `grid.api.addItem(item)`. Results include
`ok`, `place`, `moved` and `reason`. Placement returns `busy` during initialization.
The upstream push planner is always active. Remove `newPush` from existing options. For sibling grids,
use each component ref's `.grid` and `.api`.

## Usage Model

`Gridster` creates and provides the grid store. `GridsterItem` registers each
item into that store and owns the item-level drag, resize, and style bindings.
`useGridster()` returns the public API for the closest provided grid store, so it
can be called in the dashboard view or inside child widgets rendered within a
`GridsterItem`.

You can also own the list in the composable and render the cards manually.

```vue
<script setup lang="ts">
const gridster = useGridster(options)
const items = gridster.items

gridster.setItems(initialItems)
</script>

<template>
  <Gridster>
    <GridsterItem v-for="item in items" :key="item.id" :item="item">
      <Widget :item="item" />
    </GridsterItem>
  </Gridster>
</template>
```

This keeps the dashboard data flow centered on the grid store:
`setItems` initializes or replaces the collection, `addItem` and `removeItem`
change the collection, `updateItem` writes item-level updates, and `items` is the
reactive render source.

Child components rendered under `GridsterItem` can call `useGridsterItem()` to
access the current item controller. They can also call `useGridster()` without
arguments when they need grid-level actions such as adding a sibling item or
updating options:

```vue
<script setup lang="ts">
import { useGridster, useGridsterItem } from '@wry-smile/gridster'

const gridster = useGridster()
const item = useGridsterItem()

function grow() {
  item.update((current) => ({
    ...current,
    cols: current.cols + 1,
    rows: current.rows + 1,
  }))
}

function remove() {
  item.remove()
}

function addSibling() {
  const current = item.getItem()
  gridster.addItem({
    id: crypto.randomUUID(),
    x: current.x + current.cols,
    y: current.y,
    cols: 1,
    rows: 1,
  })
}
</script>

<template>
  <button type="button" @click.stop="grow">Grow</button>
  <button type="button" @click.stop="remove">Remove</button>
  <button type="button" @click.stop="addSibling">Add sibling</button>
</template>
```

## Items

Every item must provide:

| Field  | Meaning         |
| ------ | --------------- |
| `x`    | Column position |
| `y`    | Row position    |
| `cols` | Column span     |
| `rows` | Row span        |

Common optional item fields include `id`, `layerIndex`, `dragEnabled`,
`resizeEnabled`, `compactEnabled`, `minItemRows`, `maxItemRows`, `minItemCols`,
`maxItemCols`, `itemAspectRatio`, and `resizableHandles`.

Use `x: -1` and `y: -1` when adding an item that should be auto-positioned by
the grid.

## API-Owned Items

When the composable owns the collection, use its methods to update items.

```ts
const gridster = useGridster(options)
const items = gridster.items

gridster.setItems(initialItems)
gridster.addItem({ id: 'new', x: -1, y: -1, cols: 1, rows: 1 })
gridster.updateItem((item) => item.id === 'new', { cols: 2 })
gridster.removeItem((item) => item.id === 'new')
```

`items` is a readonly reactive ref for rendering. Mutate the collection through
the public API instead of pushing into `items.value` directly.

Each rendered item only needs `:item`. `GridsterItem` commits drag, resize, push,
swap, compact, and passive layout changes back into the current grid store
internally. The `update:item` event is still emitted as an optional notification
or low-level escape hatch, but it is not required for the normal data flow.

## Options

Options can be passed as a plain object or a Vue `Ref<GridsterConfig>`.

```ts
const gridster = useGridster({
  gridType: GridType.Fit,
  draggable: { enabled: true },
  resizable: { enabled: true },
})

gridster.updateOptions({
  displayGrid: DisplayGrid.OnDragAndResize,
  pushItems: true,
})

gridster.setOptions((current) => ({
  ...current,
  minCols: 8,
}))
```

For UI derived from current options, read the reactive public ref:

```ts
const dragEnabled = computed(() => gridster.options.value.draggable?.enabled ?? false)
```

Use reactive objects, refs, computed refs or getters for live options. Use `updateOptions` for plain objects.

## Styling

Import `@wry-smile/gridster/styles.css` once, then override CSS variables on the
grid instance or an ancestor scope:

```css
.dashboard-theme .gridster {
  --gridster-background: #111827;
  --gridster-grid-line-color: rgba(255, 255, 255, 0.18);
  --gridster-item-background: #ffffff;
  --gridster-item-transition-duration: 180ms;
  --gridster-grid-line-transition-duration: 180ms;
  --gridster-preview-background: rgba(59, 130, 246, 0.18);
  --gridster-resize-handle-color: #3b82f6;
}
```

Common variables include `--gridster-background`,
`--gridster-grid-line-color`, `--gridster-grid-line-width`,
`--gridster-item-background`, `--gridster-item-transition-duration`,
`--gridster-item-active-shadow`, `--gridster-preview-background`,
`--gridster-resize-handle-size`, and `--gridster-resize-handle-color`.

## Public API

`useGridster()` returns:

| API                                                       | Purpose                                                        |
| --------------------------------------------------------- | -------------------------------------------------------------- |
| `items`                                                   | Readonly reactive render source for API-owned item collections |
| `options`, `optionsStrict`                                | Reactive current options                                       |
| `getOptions()`, `getOptionsStrict()`                      | Snapshot current options                                       |
| `setOptions()`, `updateOptions()`                         | Replace or patch options                                       |
| `calculateLayout()`, `resize()`                           | Force layout recalculation                                     |
| `getItems()`, `getItem()`                                 | Read item data                                                 |
| `getItemController()`, `getItemControllers()`             | Access consumer APIs for rendered items                        |
| `getItemComponent()`, `getItemComponents()`               | Advanced access to registered item components                  |
| `addItem()`, `removeItem()`, `updateItem()`, `setItems()` | Mutate the collection                                          |
| `getNextPossiblePosition()`                               | Find the next available position                               |
| `getFirstPossiblePosition()`, `getLastPossiblePosition()` | Position helpers                                               |

Event hooks return an unsubscribe function:

```ts
const stop = gridster.onItemChange(({ item }) => {
  console.log(item.x, item.y, item.cols, item.rows)
})

stop()
```

Available hooks are `onInit`, `onDestroy`, `onGridSizeChanged`, `onItemInit`,
`onItemChange`, `onItemPush`, `onItemResize`, `onItemRemoved`, `onDragStart`, `onDragStop`,
`onResizeStart`, `onResizeStop`, `onDropOverItems`, `onEmptyCellClick`, and
`onEmptyCellDrop`.

## Common Options

| Option                                                               | Notes                                                                                    |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `gridType`                                                           | `fit`, `scrollVertical`, `scrollHorizontal`, `fixed`, `verticalFixed`, `horizontalFixed` |
| `displayGrid`                                                        | `always`, `onDrag&Resize`, or `none`                                                     |
| `draggable.enabled`                                                  | Enables drag gestures                                                                    |
| `resizable.enabled`                                                  | Enables resize handles                                                                   |
| `pushItems`                                                          | Push colliding items while dragging                                                      |
| `pushResizeItems`                                                    | Allow resize to shrink or move neighbors                                                 |
| `swap`, `swapWhileDragging`                                          | Swap item positions                                                                      |
| `compactType`                                                        | Compact after layout changes                                                             |
| `margin`, `outerMargin`                                              | Item gap and container edge gap                                                          |
| `allowMultiLayer`                                                    | Allow overlapping items on different layers                                              |
| `enableBoundaryControl`                                              | Keep interactions inside configured bounds                                               |
| `dirType`                                                            | `ltr` or `rtl`                                                                           |
| `enableEmptyCellClick`, `enableEmptyCellDrop`, `enableEmptyCellDrag` | Empty-cell interactions                                                                  |

## Interactive Content

If an item contains buttons, form controls, menus, or custom interactive content,
prevent that content from starting a drag. The usual options are:

```ts
const options: GridsterConfig = {
  draggable: {
    enabled: true,
    ignoreContentClass: 'gridster-item-content',
    dragHandleClass: 'drag-handler',
  },
}
```

Then place normal content inside `.gridster-item-content` and put the drag handle
on a smaller element such as a header.

## Development

```bash
pnpm -C packages/gridster build
pnpm -C packages/gridster test
pnpm -C packages/gridster test:coverage
pnpm -C packages/gridster test:e2e
```

See [README.zh-CN.md](./README.zh-CN.md) for Chinese documentation.
