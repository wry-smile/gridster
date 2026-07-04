# @wry-smile/gridster

Vue 3 的可拖拽、可缩放、支持 push / swap / compact / 多层 widget 仪表盘库。

[angular-gridster2](https://github.com/tiberiuzuld/angular-gridster2) 的 Vue 3 移植版。option 表面、布局算法、冲突策略全部 1:1 对齐上游,实现层用 Vue 3 Composition API(`provide` / `inject`、`shallowRef`、`<script setup>`)重写,TypeScript 严格模式全开。

## 安装

```sh
pnpm add @wry-smile/gridster
```

样式文件路径是 `@wry-smile/gridster/styles.css`,**必须**在 app 入口全局引入一次——它携带 `.gridster` 容器规则、`.gridster-item` 绝对定位、移动端堆叠、以及八个缩放手柄的样式。

## 快速上手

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

外层 `div` 必须有明确高度(`px`、`vh`,或在 flex 父容器里 `flex-1`)——item 坐标是基于容器尺寸算出来的。

## 核心选项

| 选项 | 默认值 | 说明 |
|---|---|---|
| `gridType` | `'fit'` | `'fit'` / `'scrollVertical'` / `'scrollHorizontal'` / `'fixed'` / `'verticalFixed'` / `'horizontalFixed'` |
| `compactType` | `'none'` | `'compactUp'` / `'compactLeft'` / 4 个对角方向 / `'compactGrid'` |
| `margin` | `10` | item 之间的间距,单位 px |
| `outerMargin` | `true` | 容器边缘也应用间隙 |
| `minCols` / `maxCols` | `1` / `100` | 列数上下界 |
| `minRows` / `maxRows` | `1` / `100` | 行数上下界 |
| `mobileBreakpoint` | `640` | 低于该宽度切换为堆叠(可用 `useBodyForBreakpoint` 用 body 宽度判定) |
| `swap` | `true` | 拖到另一个 item 上时互换位置 |
| `pushItems` | `false` | 拖 / 缩放时推开相邻 item |
| `pushDirections` | `{north,east,south,west}` 全 true | 限制 push 的方向向量 |
| `pushResizeItems` | `false` | 缩放也触发 push |
| `displayGrid` | `'onDrag&Resize'` | 显示行 / 列参考线:`'always'` / `'onDrag&Resize'` / `'none'` |
| `draggable` | `{ enabled: false, ... }` | 整 grid 的拖拽设置 |
| `resizable` | `{ enabled: false, ... }` | 整 grid 的缩放设置 |
| `allowMultiLayer` | `false` | 同一格允许多个 item(不同 layer) |
| `useTransformPositioning` | `true` | 用 `transform: translate3d` 而不是 `top` / `left`(移动端更流畅) |

完整选项见 `dist/gridster.d.ts` 里的 `GridsterConfig` 类型。

## 冲突策略

三个开关互相独立,都可以在运行时切换:

- **Swap**(`swap: true`,默认)——拖到另一个 item 上时,两者交换座位。直觉模型:"两个 item 互换位置"。
- **Push**(`pushItems: true`)——拖到一面墙上时,相邻 item 沿 `pushDirections` 被推开。可叠加 `pushResizeItems` 让缩放也产生 push。
- **Compact**(`compactType: CompactUp` / `CompactLeft` / `CompactGrid` / ...)——item 缩小或删除后,自动填空出现的空位。

Dashboard 风格用 `pushItems + compactType: CompactUp`;看板 / 排期类 UI 保持 `swap` 开启。

## 每个 item 的覆盖

```ts
const item: GridsterItemConfig = {
  x: 0, y: 0, cols: 2, rows: 2,
  dragEnabled: true,
  resizeEnabled: true,
  resizableHandles: { se: true, e: false, s: false },
  minItemCols: 2, maxItemCols: 4,
  minItemRows: 2, maxItemRows: 4,
  layerIndex: 1,           // 多层堆叠用
}
```

默认继承 grid 级设置,可在 item 层覆盖。

## 事件

组件 emit 事件;`GridsterConfig` 承载 grid 级回调。

**GridsterItem 事件**(Vue emits):

- `item-init` —— `({ item, itemComponent })` 首次挂载
- `item-change` —— `({ item, itemComponent })` `x` / `y` / `cols` / `rows` 变化
- `item-resize` —— `({ item, itemComponent })` 像素级 width / height 变化

**Grid 回调**(`GridsterConfig`):

- `initCallback(gridster, api)` —— 首次布局完成
- `destroyCallback(gridster)` —— 销毁前
- `gridSizeChangedCallback(gridster)` —— 列数 / 行数变化
- `itemInitCallback` / `itemChangeCallback` / `itemResizeCallback` / `itemRemovedCallback`
- `draggable.start` / `draggable.stop` —— 拖拽 hooks(`stop` 返回 `Promise<false>` 可取消本次落点)
- `emptyCellClickCallback` / `emptyCellContextMenuCallback` / `emptyCellDropCallback` / `emptyCellDragCallback` —— 仅在对应的 `enableEmptyCell*` 打开时才会触发

## 命令式 API

```ts
const gridsterRef = ref<InstanceType<typeof Gridster> | null>(null)

gridsterRef.value?.api.calculateLayout()                 // 重算布局
gridsterRef.value?.api.resize()                          // 触发尺寸重算
gridsterRef.value?.api.getFirstPossiblePosition(newItem) // 从 (0, 0) 扫描
gridsterRef.value?.api.getNextPossiblePosition(newItem, { x: 2, y: 5 })
gridsterRef.value?.api.getLastPossiblePosition(newItem)
gridsterRef.value?.api.getItemComponent(item)            // 原始 GridsterItem 类实例
```

`<GridsterItem>` 上的命令式方法:

```ts
itemRefs.get(id)?.bringToFront(1)
itemRefs.get(id)?.sendToBack(1)
itemRefs.get(id)?.getLayerIndex()
itemRefs.get(id)?.canBeDragged()
itemRefs.get(id)?.canBeResized()
```

## 多层堆叠(z-stack)

```ts
options.allowMultiLayer = true
options.defaultLayerIndex = 0
options.maxLayerIndex = 3
options.baseLayerIndex = 1
```

让多个 widget 占在同一个 `(x, y)`,靠 `layerIndex` 区分 layer;用命令式的 `bringToFront` / `sendToBack` 调整层叠顺序。

## RTL

```ts
import { DirTypes } from '@wry-smile/gridster'
options.dirType = DirTypes.RTL
```

## 样式

引入的 `styles.css` 提供了基础规则。需要定制时,你可以覆盖:

- `.gridster` —— 容器根
- `.gridster-item` —— 每个 item
- `.gridster-preview` —— 拖 / 缩放预览层
- `.gridster-item-resizable-handler.handle-{n,s,e,w,ne,nw,se,sw}` —— 缩放手柄
- `.gridster.mobile` —— 移动端断点触发后被添加

CSS 都用 class 选择器(不是 `<gridster>` 标签选择器),因为 Vue 模板用的是 `<div class="gridster">`。普通 CSS,没有 CSS-in-JS,没有运行时开销。

## TypeScript

所有公开接口都带 `.d.ts`。完整的类型树由 `vue-tsc` + `unplugin-dts` 生成,通过 `@microsoft/api-extractor` 打包到单个 `dist/gridster.d.ts`。在 IDE 里能拿到每个选项的自动补全和 JSDoc。

## 浏览器

Modern evergreen(Chrome / Edge / Firefox / Safari 最近两个版本)。库用 `Promise.resolve().then()` 的 microtask debounce 和 ES2022 语法——不支持 IE / 老版本。

## License

ISC。详见 `package.json`。

## 相关链接

- [`angular-gridster2`](https://github.com/tiberiuzuld/angular-gridster2) —— 上游原版
- [AI 写作 skill](./skills/vue-gridster/SKILL.md) —— 供其他 AI 加载后直接生成 dashboard 代码
