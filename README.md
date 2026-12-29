# Gridster for Vue 3

Build dashboards where users can drag, resize, and rearrange widgets. Gridster
keeps each widget's position and size in your Vue data, so you can save a layout
and restore it on another screen without storing pixel coordinates.

[Component guide](packages/gridster/README.md) · [中文文档](packages/gridster/README.zh-CN.md) · [Playground examples](playground/src/views)

## Quick start

Install the package in a Vue 3.5+ project.

```sh
pnpm add @wry-smile/gridster
```

This dashboard starts with two widgets on a four-column grid. Drag a widget
over its neighbor to push it out of the way, or drag a handle to resize it.

```vue
<script setup lang="ts">
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'
import { Gridster } from '@wry-smile/gridster'
import { ref } from 'vue'
import '@wry-smile/gridster/styles.css'

const widgets = ref<GridsterItemConfig[]>([
  { id: 'traffic', title: 'Traffic', x: 0, y: 0, cols: 2, rows: 2 },
  { id: 'orders', title: 'Orders', x: 2, y: 0, cols: 2, rows: 1 },
])

const options: GridsterConfig = {
  minCols: 4,
  maxCols: 4,
  minRows: 3,
  pushItems: true,
  draggable: { enabled: true, keyboard: true },
  resizable: { enabled: true, keyboard: true },
}
</script>

<template>
  <Gridster v-model:items="widgets" :options="options" style="height: 480px">
    <template #item="{ item }">
      <h2>{{ item.title }}</h2>
      <p>{{ item.cols }} columns × {{ item.rows }} rows</p>
    </template>
  </Gridster>
</template>
```

Give the grid a height so it can calculate row sizes. Each widget starts at a
zero-based column and row (`x`, `y`) and spans `cols` × `rows` cells. Keep
`id` stable when reordering widgets. The grid updates the writable item objects
and emits a new array through `v-model:items`.

## Explore the examples

| Goal                                            | Example                                                                                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Add and remove widgets at runtime               | [Dynamic widgets](playground/src/views/dynamic-widgets-view.vue)                                 |
| Preview a placement before moving a widget      | [Placement API](playground/src/views/api-view.vue)                                               |
| Control how neighboring widgets move            | [Push](playground/src/views/push-view.vue) and [swap](playground/src/views/swap-view.vue)        |
| Close gaps after a move                         | [Compaction](playground/src/views/compact-view.vue)                                              |
| Use overlapping layers or right-to-left layouts | [Layers](playground/src/views/multi-layer-view.vue) and [RTL](playground/src/views/rtl-view.vue) |

Use the `#item` slot for a list of widgets. For per-widget attributes and
content, render `GridsterItem` components in the default slot instead.
The [component guide](packages/gridster/README.md) covers `useGridster()`,
selection, event hooks, and programmatic layout changes.

## Run the playground

From the repository root, use Node.js 24 and the pnpm version pinned in
`package.json`.

```sh
pnpm install --frozen-lockfile
pnpm playground
```

The playground imports the library source directly. Edit [the components](packages/gridster/src/lib/vue)
or [the layout engine](packages/gridster/src/lib/core) and try the changes in the browser.

## License and attribution

[MIT](LICENSE). The layout algorithms are adapted from
[angular-gridster2](https://github.com/tiberiuzuld/angular-gridster2) under its
[MIT license](packages/gridster/LICENSE.angular-gridster2).
