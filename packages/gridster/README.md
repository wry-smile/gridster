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

## Basic Usage

```vue
<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { DisplayGrid, Gridster, GridsterItem, GridType, useGridster } from '@wry-smile/gridster'
import '@wry-smile/gridster/styles.css'

interface DashboardItem extends GridsterItemConfig {
  id: string
  title: string
}

const options: GridsterConfig = {
  gridType: GridType.Fit,
  displayGrid: DisplayGrid.Always,
  minCols: 6,
  minRows: 4,
  pushItems: true,
  draggable: {
    enabled: true,
    ignoreContentClass: 'gridster-item-content',
  },
  resizable: {
    enabled: true,
  },
}

const gridster = useGridster(options)
const items = gridster.items

gridster.setItems([
  { id: 'a', title: 'Sales', x: 0, y: 0, cols: 2, rows: 1 },
  { id: 'b', title: 'Traffic', x: 2, y: 0, cols: 2, rows: 2 },
])

function addWidget() {
  gridster.addItem({
    id: crypto.randomUUID(),
    title: 'New widget',
    x: -1,
    y: -1,
    cols: 1,
    rows: 1,
  })
}
</script>

<template>
  <button type="button" @click="addWidget">
    Add widget
  </button>

  <Gridster>
    <GridsterItem
      v-for="item in items"
      :key="item.id"
      :item="item"
    >
      <article class="gridster-item-content">
        {{ item.title }}
      </article>
    </GridsterItem>
  </Gridster>
</template>
```

## Usage Model

`Gridster` creates and provides the grid store. `GridsterItem` registers each
item into that store and owns the item-level drag, resize, and style bindings.
`useGridster()` returns the public API for the closest provided grid store, so it
can be called in the dashboard view or inside child widgets rendered within a
`GridsterItem`.

Prefer an API-owned item collection. The component renders from
`gridster.items`, and all collection changes go through the public API:

```vue
<script setup lang="ts">
const gridster = useGridster(options)
const items = gridster.items

gridster.setItems(initialItems)
</script>

<template>
  <Gridster>
    <GridsterItem
      v-for="item in items"
      :key="item.id"
      :item="item"
    >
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
  item.update(current => ({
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
  <button type="button" @click.stop="grow">
    Grow
  </button>
  <button type="button" @click.stop="remove">
    Remove
  </button>
  <button type="button" @click.stop="addSibling">
    Add sibling
  </button>
</template>
```

`v-model:items` is still supported for external controlled models, but it is not
the primary style for this package. Use it when another store must own the array
and Gridster should only emit collection updates to that store:

```vue
<Gridster v-model:items="externalDashboard">
  <GridsterItem
    v-for="item in gridster.items"
    :key="item.id"
    :item="item"
  >
    <Widget :item="item" />
  </GridsterItem>
</Gridster>
```

Use stable keys such as `id`; avoid using array index as the only identity for
dashboards that add, remove, or reorder items.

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

The recommended mode is to let the Gridster store own the collection:

```ts
const gridster = useGridster(options)
const items = gridster.items

gridster.setItems(initialItems)
gridster.addItem({ id: 'new', x: -1, y: -1, cols: 1, rows: 1 })
gridster.updateItem(item => item.id === 'new', { cols: 2 })
gridster.removeItem(item => item.id === 'new')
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

gridster.setOptions(current => ({
  ...current,
  minCols: 8,
}))
```

For UI derived from current options, read the reactive public ref:

```ts
const dragEnabled = computed(() => gridster.options.value.draggable?.enabled ?? false)
```

Prefer `setOptions` or `updateOptions` for runtime changes. Mutating an old
plain options object directly is easy to miss because the grid normalizes and
stores its own reactive copy.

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
`onItemChange`, `onItemResize`, `onItemRemoved`, `onDragStart`, `onDragStop`,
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
