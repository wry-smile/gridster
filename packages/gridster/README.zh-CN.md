# @wry-smile/gridster

这是一个面向 Vue 3 的 Gridster 组件与组合式 API 实现，核心行为移植自
`angular-gridster2`。

使用 `Gridster` 和 `GridsterItem` 渲染可拖拽、可缩放的仪表盘布局，并通过
`useGridster` 在 Vue 组件中管理 items、配置和事件 hook。

## 安装

```bash
pnpm add @wry-smile/gridster
```

在应用入口、布局组件或仪表盘页面中引入一次样式：

```ts
import '@wry-smile/gridster/styles.css'
```

## 用 Vue 管理布局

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

`#item` 自动创建卡片，默认按 `id` 跟踪，缺少时按下标跟踪。可以传入
`item-key="uuid"` 或返回稳定键的函数。插槽还提供 `index`、`grid`、`resizing`、
`bringToFront` 和 `sendToBack`。用 `#hover` 自定义空白单元格悬停内容。
需要直接控制卡片属性时，使用默认插槽手动渲染 `GridsterItem`，避免重复渲染同一份列表。

`v-model:items` 需要可写的卡片对象。布局提交时核心就地更新坐标和尺寸，组件发出新数组。
`selected` 保存同一批对象的引用。挂载后使用 `grid.api.canPlace(item, change)` 试放，
`grid.api.updateItem(item, change)` 或 `grid.api.addItem(item)` 提交。
返回值包含 `ok`、`place`、`moved` 和 `reason`。初始化回调期间放置会返回 `busy`。
所有网格统一使用上游推挤规划器。迁移时请删除 `newPush` 配置。原先使用旧算法的布局在快速拖动或碰撞时可能得到不同的落点。
同一父组件下的多个网格可通过各自的组件 ref 访问 `.grid` 和 `.api`。

## 使用模型

`Gridster` 负责创建并 provide 网格 store。`GridsterItem` 负责注册单个 item，
并持有 item 级别的拖拽、缩放和样式绑定。`useGridster()` 会返回距离当前组件
最近的 Gridster public API，因此既可以在仪表盘页面调用，也可以在
`GridsterItem` 内部渲染的子组件中调用。

也可以在组合式 API 中持有列表，手动渲染卡片。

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

这种方式的数据流更集中：`setItems` 初始化或替换集合，`addItem` 和
`removeItem` 修改集合，`updateItem` 写回单个 item 变化，`items` 作为响应式
渲染来源。

渲染在 `GridsterItem` 下面的子组件，可以调用 `useGridsterItem()` 获取当前 item
controller。如果还需要新增兄弟 item、更新 options 等 grid 级操作，也可以不传
参数调用 `useGridster()` 获取当前 Gridster 上下文 API：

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
  <button type="button" @click.stop="grow">放大</button>
  <button type="button" @click.stop="remove">删除</button>
  <button type="button" @click.stop="addSibling">新增同级</button>
</template>
```

## Item 数据

每个 item 必须包含：

| 字段   | 含义     |
| ------ | -------- |
| `x`    | 所在列   |
| `y`    | 所在行   |
| `cols` | 占用列数 |
| `rows` | 占用行数 |

常用可选字段包括 `id`、`layerIndex`、`dragEnabled`、`resizeEnabled`、
`compactEnabled`、`minItemRows`、`maxItemRows`、`minItemCols`、`maxItemCols`、
`itemAspectRatio` 和 `resizableHandles`。

新增 item 时，如果希望由网格自动寻找位置，可以传入 `x: -1`、`y: -1`。

## API 持有 Items

通过组合式 API 持有集合时，可以这样操作。

```ts
const gridster = useGridster(options)
const items = gridster.items

gridster.setItems(initialItems)
gridster.addItem({ id: 'new', x: -1, y: -1, cols: 1, rows: 1 })
gridster.updateItem((item) => item.id === 'new', { cols: 2 })
gridster.removeItem((item) => item.id === 'new')
```

`items` 是只读响应式 ref，用来渲染列表。不要直接 `items.value.push(...)`，
集合变更统一通过 public API 完成。

每个渲染出来的 item 只需要传 `:item`。`GridsterItem` 会在内部把拖拽、缩放、
push、swap、compact 以及被动联动产生的最终坐标提交回当前 grid store。
`update:item` 事件仍然会作为可选通知或低层逃生口发出，但常规数据流不再需要
手写监听。

## 配置 Options

`useGridster` 可以接收普通对象，也可以接收 `Ref<GridsterConfig>`。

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

如果 UI 需要根据当前配置联动，请读取 public API 上的响应式 options：

```ts
const dragEnabled = computed(() => gridster.options.value.draggable?.enabled ?? false)
```

配置支持 `reactive`、`ref`、`computed` 和 getter。普通对象的变化可通过 `updateOptions` 提交。

## 样式定制

在应用中引入一次 `@wry-smile/gridster/styles.css` 后，可以在单个 grid 实例或
外层作用域上覆盖 CSS 变量：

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

常用变量包括 `--gridster-background`、`--gridster-grid-line-color`、
`--gridster-grid-line-width`、`--gridster-item-background`、
`--gridster-item-transition-duration`、`--gridster-item-active-shadow`、
`--gridster-preview-background`、`--gridster-resize-handle-size` 和
`--gridster-resize-handle-color`。

## Public API

`useGridster()` 返回：

| API                                                       | 用途                                  |
| --------------------------------------------------------- | ------------------------------------- |
| `items`                                                   | API 持有 items 时的只读响应式渲染来源 |
| `options`, `optionsStrict`                                | 当前响应式配置                        |
| `getOptions()`, `getOptionsStrict()`                      | 获取当前配置快照                      |
| `setOptions()`, `updateOptions()`                         | 替换或局部更新配置                    |
| `calculateLayout()`, `resize()`                           | 手动触发布局计算                      |
| `getItems()`, `getItem()`                                 | 读取 item 数据                        |
| `getItemController()`, `getItemControllers()`             | 获取已渲染 item 的消费级 API          |
| `getItemComponent()`, `getItemComponents()`               | 高级场景下读取已注册的 item 组件实例  |
| `addItem()`, `removeItem()`, `updateItem()`, `setItems()` | 修改 item 集合                        |
| `getNextPossiblePosition()`                               | 查找下一个可用位置                    |
| `getFirstPossiblePosition()`, `getLastPossiblePosition()` | 位置查找辅助方法                      |

事件 hook 会返回取消订阅函数：

```ts
const stop = gridster.onItemChange(({ item }) => {
  console.log(item.x, item.y, item.cols, item.rows)
})

stop()
```

当前可用 hook 包括 `onInit`、`onDestroy`、`onGridSizeChanged`、`onItemInit`、
`onItemChange`、`onItemPush`、`onItemResize`、`onItemRemoved`、`onDragStart`、`onDragStop`、
`onResizeStart`、`onResizeStop`、`onDropOverItems`、`onEmptyCellClick` 和
`onEmptyCellDrop`。

## 常用配置

| 配置                                                                 | 说明                                                                                     |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `gridType`                                                           | `fit`、`scrollVertical`、`scrollHorizontal`、`fixed`、`verticalFixed`、`horizontalFixed` |
| `displayGrid`                                                        | `always`、`onDrag&Resize` 或 `none`                                                      |
| `draggable.enabled`                                                  | 开启拖拽                                                                                 |
| `resizable.enabled`                                                  | 开启缩放                                                                                 |
| `pushItems`                                                          | 拖拽时推动冲突 item                                                                      |
| `pushResizeItems`                                                    | 缩放时允许挤压或移动相邻 item                                                            |
| `swap`, `swapWhileDragging`                                          | 交换 item 位置                                                                           |
| `compactType`                                                        | 布局变化后的压缩策略                                                                     |
| `margin`, `outerMargin`                                              | item 间距与容器边缘间距                                                                  |
| `allowMultiLayer`                                                    | 允许不同层级 item 重叠                                                                   |
| `enableBoundaryControl`                                              | 交互时限制在配置边界内                                                                   |
| `dirType`                                                            | `ltr` 或 `rtl`                                                                           |
| `enableEmptyCellClick`, `enableEmptyCellDrop`, `enableEmptyCellDrag` | 空白格交互                                                                               |

## Item 内部交互内容

如果 item 内部包含按钮、表单、菜单或其他可交互内容，需要避免这些内容触发拖拽。
常见做法是：

```ts
const options: GridsterConfig = {
  draggable: {
    enabled: true,
    ignoreContentClass: 'gridster-item-content',
    dragHandleClass: 'drag-handler',
  },
}
```

普通内容放在 `.gridster-item-content` 内，拖拽手柄放在更小的区域，例如卡片头部。

## 开发命令

```bash
pnpm -C packages/gridster build
pnpm -C packages/gridster test
pnpm -C packages/gridster test:coverage
pnpm -C packages/gridster test:e2e
```

English documentation is available in [README.md](./README.md).
