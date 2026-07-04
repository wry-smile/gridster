# Vue 3 Native 重构架构方案

本文档用于定义 `@wry-smile/gridster` 从“近似 1:1 移植
`angular-gridster2`”转向 Vue 3 原生库的方向、风格规范和迁移步骤。
目标使用方式参考 `@vue-flow/core`，但不照搬其业务模型。

当前实现刻意保持 Angular 源库的算法忠实度。下一阶段应保持布局行为
兼容，同时把框架表面改造成 Vue 3 原生形态：状态、生命周期、事件、
模板引用、插槽和 composable 都应该符合 Vue 3 使用习惯。

## 目标

- 默认保持 `angular-gridster2` 的布局行为，除非明确记录为有意破坏性变更。
- 让公开使用方式 Vue 原生化：组件 props、`v-model`、插槽、emits、
  composables、类型化 hooks。
- 用明确的 Vue state 和 computed getters 替换 class instance 的响应式桥接。
- 保持 drag、resize、push、swap、compact、empty-cell、mobile、RTL、
  multi-layer 行为可在真实浏览器中测试。
- 允许用户通过 template ref 或 `useGridster()` 控制 grid，类似
  `useVueFlow()` 的使用体验。

## 非目标

- 不先重写布局算法。当前算法是移植版中忠实度最高、风险最低的部分。
- 第一阶段不移除现有 `<Gridster>` 主入口，但不再把 `<GridsterItem>` 作为用户侧公开 API。
- 不引入 Pinia 这类全局 store。store 应该是局部、可注入、随 Vue scope
  自动释放的。
- setup 阶段不依赖只能在浏览器中存在的状态；可行时继续保留 SSR 安全防护。
- 架构迁移阶段不做 playground 视觉重设计。

## 目标使用方式

长期目标同时支持声明式和 composable 两种写法。

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'
import { Gridster, useGridster } from '@wry-smile/gridster'
import type { GridsterConfig, GridsterItemConfig } from '@wry-smile/gridster'

interface Widget extends GridsterItemConfig {
  id: string
  title: string
}

const widgets = ref<Widget[]>([])
const options = reactive<GridsterConfig>({
  draggable: { enabled: true },
  resizable: { enabled: true },
  pushItems: true,
})

const gridster = useGridster()

gridster.onItemChange(({ item }) => {
  console.log('item changed', item)
})
</script>

<template>
  <Gridster v-model:items="widgets" :options="options">
    <template #item="{ item }">
      {{ item.title }}
    </template>
  </Gridster>
</template>
```

Template ref 使用方式也应继续保留：

```ts
gridsterRef.value?.fit()
gridsterRef.value?.calculateLayout()
gridsterRef.value?.getFirstPossiblePosition(item)
```

## API 风格规范

- 应用层控制优先使用 composables，而不是导出的 core class。
- Vue 组件只使用主名称导出：`Gridster`。`GridsterPreview` / `GridsterItem`
  作为内部组件，不导出给用户侧使用。
- 算法/核心 class 只作为高级 API 导出，并统一使用 `Core` 后缀：
  `GridsterCore`、`GridsterItemCore`。
- 公开 composables 命名为 `useGridster`、`useGridsterStore`，或按具体行为
  命名，例如 `useGridsterDrag`。
- 组件事件使用 Vue 风格 emit 名称，composable hooks 使用 camelCase：
  - 组件 emit：`item-change`
  - Hook：`onItemChange`
- 布局 item 的双向绑定优先使用 `v-model:items`，同时保留 `items` prop
  作为兼容或只读入口。
- 继续保留单一 `options` 对象承载行为配置，但不再保留 `xxxCallback`
  事件回调；事件统一走 emits / hooks。
- 常规操作不应要求用户导入内部 class。

## 目录结构目标

目标结构：

```text
packages/gridster/src/lib/
  components/
    Gridster.vue
    GridsterItem.vue       # internal
    GridsterPreview.vue    # internal
  composables/
    useGridster.ts
    useGridsterDrag.ts
    useGridsterResize.ts
    useGridsterLayout.ts
  context/
    index.ts
  store/
    actions.ts
    getters.ts
    hooks.ts
    index.ts
    state.ts
  algorithms/
    compact.ts
    push.ts
    pushResize.ts
    swap.ts
    renderer.ts
    utils.ts
  types/
    config.ts
    item.ts
    hooks.ts
    store.ts
  index.ts
```

迁移过程中可以临时保留旧文件名，但新增代码应逐步向该结构收敛。

## Store 模型

store 应由 `useGridster(options?)` 创建，并由 `<Gridster>` provide。
默认是局部 store，可选支持通过 id 定位实例。

Store 职责：

- 持有响应式状态：items、options、dimensions、columns、rows、mobile、
  drag/resize 状态、preview item、已注册 item 元素。
- 持有 computed getters：effective options、可见网格线、item lookup、
  canDrag/canResize、display-grid 状态。
- 持有 actions：calculate layout、resize、add/remove/register item、
  move item、resize item、compact、push、swap、bring/send layer、
  find possible position。
- 持有 hooks：init、destroy、grid size change、item init/change/resize/remove、
  drag start/drag/drag stop、resize start/resize/resize stop、empty-cell 事件。

组件不应 patch store 方法来触发响应式更新。组件应直接从 store 的 refs
和 computed values 渲染。

## 数据模型：Store 作为运行时真源

参考 `vue-flow` 的模型，Gridster 后续应采用“store 为运行时真源，
`v-model` 双向同步”的策略。

含义：

- 拖拽、缩放、push、swap、compact、auto-position 等运行时行为都读写
  `store.items`。
- 外部传入的 `v-model:items` 是业务层持久化状态，但不是交互过程中的直接操作对象。
- `<Gridster>` 负责把外部 model 同步进 store，也负责把 store 变化同步回
  `update:items`。

推荐使用方式：

```vue
<Gridster v-model:items="widgets" :options="options" />
```

运行流程：

```text
父组件 widgets
  -> v-model:items
  -> Gridster store.items
  -> drag / resize / layout 修改 store.items
  -> emit update:items
  -> 父组件 widgets 更新
```

实现要求：

- 外部 model 变化时调用 `store.setItems(items)`。
- store items 变化时 emit `update:items`，输出新数组引用。
- 双向 watcher 必须避免循环触发，可参考 `vue-flow` 的 `watchPausable`
  策略：model -> store 时暂停 store -> model，store -> model 时暂停
  model -> store。
- store 内部应持有自己的运行时 items 引用，不能在交互热路径上依赖父组件
  是否同步响应 emit。

迁移策略：

- 第一阶段可继续保留算法对 item 的原地 mutation，以降低行为回归风险。
- 新文档只推荐 `v-model:items` + `#item` scoped slot；用户侧
  `<GridsterItem v-for>` 不再作为支持 API。

受控与非受控语义：

- `v-model:items`：推荐主模式，store 与外部数组双向同步。
- `:items`：可作为只读/半受控输入，store 可基于其初始化或同步，但变更只通过
  `items-change` / hooks 通知用户。
- 无 `items` / `v-model:items`：允许 store 自主管理 items，用户通过
  `useGridster().addItem()` 等 actions 操作。

Slot 渲染策略：

- 新 API 应改为由 `<Gridster>` 根据 `items` 渲染 slot，不再要求用户手写
  `<GridsterItem v-for>`。
- 用户通过 scoped slot 自定义每个 item 的内容。
- `<GridsterItem>` 作为内部实现组件，不再作为用户侧公开主组件使用。
- 不再兼容支持用户手写 `<GridsterItem v-for>` 的方式。

目标写法：

```vue
<Gridster v-model:items="widgets" :options="options">
  <template #item="{ item }">
    <WidgetCard :widget="item" />
  </template>
</Gridster>
```

不再支持的旧写法：

```vue
<Gridster :options="options">
  <GridsterItem
    v-for="widget in widgets"
    :key="widget.id"
    :item="widget"
  >
    <WidgetCard :widget="widget" />
  </GridsterItem>
</Gridster>
```

原因：

- 新架构下 store 是运行时真源，items 由 `<Gridster>` 统一注册、布局和渲染。
- 允许用户手写 `GridsterItem v-for` 会让 item 注册顺序、状态来源、
  scoped slot payload、`v-model:items` 同步关系变复杂。
- 当前项目仍处于待开发版本，不需要为旧写法保留兼容层。

Slot payload 原则：

- `#item` slot 只用于渲染 item 内部内容。
- 不暴露可直接影响内部 store 的对象或控制权。
- 不暴露内部 wrapper 的 `style` / `class` / DOM ref / item state mutable handle。
- 不暴露内部 drag/resize controller。
- payload 应保持只读语义；如果需要操作布局，应通过 `useGridster()` actions。
- slot payload 不暴露 actions。删除、复制、置顶、移动等操作统一通过
  `useGridster()` 调用。

推荐 payload：

```ts
interface GridsterItemSlotPayload {
  item: GridsterItemConfig
  itemId?: string | number
  index: number
}
```

如果后续需要提供便捷状态，例如 `dragging` / `resizing`，也应作为只读 boolean
暴露，不能暴露能修改 store 的引用。

Public export 策略：

- 不再导出 `GridsterItem` 作为用户侧组件。
- `GridsterItem` 仅作为内部实现组件存在。
- 不再导出 `GridsterPreview` 作为用户侧组件。
- `GridsterPreview` 仅作为内部实现组件存在。
- 用户只导入 `Gridster`、`useGridster`、必要工具函数、enums 和 types。
- Public exports 第一阶段收敛为：
  - `Gridster`
  - `useGridster`
  - `GridsterConfig` / `GridsterItemConfig` / hook payload types / store public types
  - `GridType` / `DisplayGrid` / `CompactType` / `DirTypes`
  - 必要工具函数，例如纯类型辅助或布局辅助函数
- 若确实需要保留底层 class，使用 `GridsterItemCore` 这类 advanced/internal
  命名，并在文档中明确不属于主 API。

## 多实例与 `useGridster()` 解析策略

多实例策略采用 `vue-flow` 的整体思路：

- `useGridster()` 优先从当前 Vue setup scope inject 最近的 Gridster store。
- `useGridster(id)` 按 id 查找指定 store。
- 如果当前 scope 没有可用 store，但传入 options，则创建一个新 store。
- 创建 store 后，在当前 scope 内 provide，并登记到 id registry。
- scope dispose 时销毁 store 并从 registry 移除。

目标形态：

```vue
<Gridster id="main" v-model:items="widgets" :options="options" />
```

```ts
const gridster = useGridster('main')
```

实现要求：

- 支持无 id 自动生成稳定实例 id。
- 支持 `<Gridster id="main">` 与 `useGridster('main')` 关联。
- 支持嵌套 Gridster：无 id 的 `useGridster()` 必须优先解析最近的 inject。
- id registry 只作为跨组件显式查找的兜底，不应替代 provide/inject。
- 找不到实例时应给出明确错误；只有显式传 options 时才创建新 store。

## Mutation 策略：保持原库自动提交，Changes 仅作为事件描述

参考 `vue-flow` 的 change 描述思想，但当前阶段不采用 `vue-flow`
那种 `applyDefault=false` 后由用户自行应用 changes 的复杂受控模型。
Gridster 仍保持与原库一致的默认行为：拖拽、缩放、push、swap、compact
直接提交到内部 items 状态。

核心思想：

- 交互行为可以生成变化描述 `GridsterItemChange[]`，用于 emits/hooks payload。
- 统一触发 `items-change` emit 和 `onItemsChange` hook。
- 状态提交仍由库内部完成，不要求用户调用 `applyGridsterItemChanges`。
- 当前阶段不设计 public `applyItemChanges` / `applyGridsterItemChanges` 工具。

示例 change：

```ts
type GridsterItemId = string | number

interface GridsterChangeTransaction {
  id: string
  source: 'drag' | 'resize' | 'api' | 'layout'
  activeItem?: GridsterItemConfig
  activeItemId?: GridsterItemId
  changes: GridsterItemChange[]
}

type GridsterItemChange =
  | { type: 'add', item: GridsterItemConfig }
  | { type: 'remove', item: GridsterItemConfig }
  | {
      type: 'position'
      reason: 'drag' | 'push' | 'swap' | 'compact' | 'api'
      item: GridsterItemConfig
      itemId?: GridsterItemId
      previous: GridsterItemConfig
      current: GridsterItemConfig
    }
  | {
      type: 'size'
      reason: 'resize' | 'pushResize' | 'api'
      item: GridsterItemConfig
      itemId?: GridsterItemId
      previous: GridsterItemConfig
      current: GridsterItemConfig
    }
  | {
      type: 'position-size'
      reason: 'resize' | 'pushResize' | 'api'
      item: GridsterItemConfig
      itemId?: GridsterItemId
      previous: GridsterItemConfig
      current: GridsterItemConfig
    }
  | {
      type: 'layer'
      reason: 'api'
      item: GridsterItemConfig
      itemId?: GridsterItemId
      previous: GridsterItemConfig
      current: GridsterItemConfig
    }
```

Change schema 决策：

- 引入 `getItemId?: (item: GridsterItemConfig) => string | number`，用于稳定识别 item。
- 若用户未提供 `getItemId`，则优先读取 `item.id`；仍不存在时使用 item object
  reference 作为内部识别，但事件 payload 中 `itemId` 可以为空。
- `getItemId` 不强制必填；开发环境可以提示用户稳定 id 更适合
  `v-model:items`、事件追踪和测试。
- `items-change` 使用 transaction + changes 的批量结构。
- `type` 与 `reason` 分离：
  - `type` 表示变化了什么，例如 `position`、`size`、`position-size`。
  - `reason` 表示为什么变化，例如 `drag`、`push`、`swap`、`compact`。
- `previous` / `current` snapshot 记录完整 item，而不是只记录布局字段。
  这样事件消费者可以直接拿到业务字段快照，代价是实现时必须做浅拷贝。
- 保留单个 `item-change` 事件：对 transaction 中的每条 change 单独派发一次，
  便于简单场景使用。
- `items-change` 是主事件；`item-change` 是便捷事件，不作为内部状态入口。

默认流程：

```text
用户拖拽 item
  -> 算法计算新位置
  -> 生成 GridsterChangeTransaction
  -> store.items 自动提交更新
  -> 触发 onItemsChange / emit items-change，payload 携带 transaction
  -> 对每条 change 触发 onItemChange / emit item-change
  -> emit update:items
```

取消流程：

```text
用户拖拽 item
  -> drag stop 校验 / 用户取消逻辑返回 false
  -> 回滚到拖拽前状态
  -> 不触发 commit 类型的 items-change
  -> 可触发 drag-cancel 通知事件
```

缩放取消同理：不触发 commit 类型的 `items-change`，但可触发
`resize-cancel` 通知事件。

临时交互状态：

- 拖拽/缩放过程中允许 store 维护临时坐标、preview、moving item、
  hover target 等交互状态。
- 这些临时状态用于视觉反馈；最终是否提交由 drag/resize stop 阶段决定。
- 取消时必须回滚到交互开始前的 snapshot。

与旧 callback 的关系：

- 新 `GridsterConfig` 不再保留 `xxxCallback` 事件回调。
- `itemChangeCallback` / `itemResizeCallback` / `itemRemovedCallback` 等旧 callback
  不进入新 API。
- 数据变化统一由 `items-change` / `item-change` emits 和
  `onItemsChange` / `onItemChange` hooks 表达。
- `onDragStop` / `onResizeStop` 这类可取消控制流保持与原库 stop 逻辑一致；
  仍在 commit 前执行，并允许返回 `false` / `Promise<false>` 取消。
- 若取消发生：
  取消后不产生最终 commit change，只产生 `drag-cancel` / `resize-cancel`
  这类通知型事件。

暂不采用：

- 暂不提供 `applyDefault: false`。
- 暂不要求用户手动应用 changes。
- 暂不导出 `applyGridsterItemChanges` public utility。

## 事件分类：交互事件与数据事件分离

新事件体系必须区分“用户交互过程”和“数据已经提交变化”。

数据事件：

- `items-change`：主数据事件。一次提交对应一个 transaction，可能包含多个
  item change。
- `item-change`：便捷数据事件。对 transaction 中的每条 change 单独派发。
- 数据事件只在最终 commit 成功后触发。
- drag/resize 被取消时，不触发 commit 类型的数据事件。

交互事件：

- `drag-start`
- `drag`
- `drag-stop`
- `drag-cancel`
- `resize-start`
- `resize`
- `resize-stop`
- `resize-cancel`
- `item-drop-over`

规则：

- 交互事件描述过程，不等价于数据变化。
- `drag-stop` / `resize-stop` 表示交互结束，不代表一定发生了 item commit。
- `items-change` / `item-change` 才表示 store.items 已经提交变化。
- 取消时触发 `drag-cancel` / `resize-cancel`，不触发 `items-change`。
- 如果一次交互结束但布局没有变化，可以触发 `drag-stop` / `resize-stop`，
  但不触发数据事件。

推荐 payload：

```ts
interface GridsterInteractionEvent {
  item: GridsterItemConfig
  itemId?: string | number
  event?: PointerEvent | MouseEvent | TouchEvent
  store: GridsterStore
}

interface GridsterDataChangeEvent {
  transaction: GridsterChangeTransaction
  store: GridsterStore
}

interface GridsterItemChangeEvent {
  transaction: GridsterChangeTransaction
  change: GridsterItemChange
  item: GridsterItemConfig
  store: GridsterStore
}
```

## 状态规范

- DOM 元素、class-like 算法 helper、Map、大数组等不需要深度追踪的对象使用
  `shallowRef`。
- Vue 需要结构化追踪的 store state 使用 `reactive`。
- 当前依赖 `layoutVersion` bump 的派生状态，后续都应改成 `computed`。
- `watch` 只用于集成边界：props 同步到 store、model sync、DOM size observer、
  cleanup。
- 新代码避免使用 `JSON.parse(JSON.stringify(...))` 克隆 options。
  优先使用显式默认值 factory 和 shallow/deep merge 工具。
- store state 应随 effect scope 自动释放。

## 事件与 Hook 规范

采用类似 Vue Flow 的 hook 模型：

```ts
const {
  onInit,
  onItemChange,
  onDragStart,
  onDragStop,
} = useGridster()
```

规则：

- Hooks 必须有类型，并且在 scope dispose 时自动取消订阅。
- 组件 emits 应由同一套 hook pipeline 驱动。
- 新架构不再桥接 `GridsterConfig.xxxCallback`，事件统一走 hooks 和 emits。
- 为保持原库 stop 语义，drag/resize stop hooks 可以返回 `false` 或
  `Promise<false>` 来取消操作。

## 组件规范

`Gridster.vue` 最终应：

- 通过 `useGridster(props)` 创建或复用 store。
- 在 setup 中同步 provide store。
- 持有 root DOM ref 和 resize observer。
- 根据 store computed getters 渲染 grid lines。
- 根据 store state 渲染 preview。
- 通过 `defineExpose` 暴露 store actions。

`GridsterItem.vue` 最终应：

- mount 时向 store 注册，unmount 时注销。
- 从 computed item layout state 绑定样式。
- 使用 pointer/drag/resize composables 桥接交互事件。
- 暴露 item 级 actions，例如 `bringToFront`、`sendToBack`、
  `canBeDragged`、`canBeResized`。

## 算法边界

算法应变成纯函数或近似纯函数模块，围绕普通数据工作：

- 输入：effective options、item list、active item、grid dimensions。
- 输出：由 store 应用的 mutation 或 patches。
- 不直接访问 DOM。
- 算法文件不 import Vue。
- 算法文件不持有组件 refs。

DOM 相关工作属于组件或 composables：

- Pointer events
- Resize observer
- Scroll handling
- Element style application
- Empty-cell event binding

## Angular 移植痕迹处理方案

本节专门定义当前代码中“为了 1:1 移植 Angular 而存在”的差异点应该如何
Vue 化。后续实现必须先遵守这些方案，再进入代码迁移。

### 1. `domRenderer.setStyle/addClass/removeClass`

当前状态：

- `Gridster.vue` 和 `GridsterItem.vue` 内部构造了一个类似 Angular
  `Renderer2` 的 `domRenderer`。
- 核心 class 通过 `renderer.setStyle()`、`renderer.addClass()`、
  `renderer.removeClass()` 直接修改 DOM。
- 这保证了移植速度和算法对齐，但不符合 Vue 的声明式渲染模型。

迁移方案：

- 新代码不再把 `setStyle/addClass/removeClass` 作为主要渲染机制。
- grid root 的 class 应由 computed class map 驱动，例如：

```vue
<div :class="gridClass" :style="gridStyle">
```

- item 的位置、尺寸、z-index、移动/缩放状态应由 computed style/class 驱动：

```vue
<div :class="itemClass" :style="itemStyle">
```

- grid lines 和 preview 的样式也应从 store getters 派生，而不是在算法中写 DOM。
- `GridsterRenderer` 后续应改名或拆分为“样式计算器”，职责是返回 style object，
  不接收 DOM element。
- 迁移期允许保留一个 `RendererCompatAdapter`，只服务旧 core class；新 store
  和新组件不得继续扩大该 adapter 的使用范围。

保留例外：

- pointer capture、focus、scrollIntoView、真实滚动位置读取/写入属于浏览器命令，
  可以保留 imperative DOM 操作。
- 这些命令必须放在组件或 composables 中，不放在算法模块中。

目标结果：

- `Gridster.vue` 不再需要 `wrapForReactivity()` 和 `layoutVersion` bump。
- class/style 更新由 Vue dependency tracking 自动触发。
- 算法只产出 layout state 或 patches，不直接触碰 DOM。

### 2. `renderer.listen(...)` 和全局事件监听

当前状态：

- drag、resize、empty-cell、window resize 使用 `renderer.listen()` 绑定事件。
- 这是 Angular `Renderer2.listen()` 的迁移形式。

迁移方案：

- 普通元素事件使用模板绑定：`@pointerdown`、`@dragover`、`@drop` 等。
- document/window 级事件放进 composables：
  - `useGridsterDrag`
  - `useGridsterResize`
  - `useGridsterEmptyCell`
  - `useGridsterWindowResize`
- composables 负责注册和清理事件，必须随 `effectScope` 或组件 unmount 自动释放。
- 优先评估 Pointer Events 统一 mouse/touch；只有 Playwright 证明兼容性不足时，
  才保留 mouse/touch 双路径。
- 全局 listener 的状态不进入 algorithm class，不通过 renderer 抽象传递。

目标结果：

- 事件生命周期由 Vue scope 管理。
- 不再需要在 core class 中保存大量 `mousemove/mouseup/touchend` cleanup 字段。

### 2.1 拖拽 handle 与 ignore content 策略

当前决策：

- 继续采用原库的 class-based 配置：
  - `dragHandleClass`
  - `ignoreContentClass`
  - `ignoreContent`
- 暂不引入 slot payload 形式的 `dragHandleProps`。
- 原因是 `dragHandleProps` 会把交互控制权暴露到 slot payload，与“slot 只渲染
  item 内部内容，不暴露可影响内部 store 的控制权”的原则冲突。

实现要求：

- 用户在 slot 内部仍可通过 class 标记拖拽 handle：

```vue
<Gridster v-model:items="widgets" :options="options">
  <template #item="{ item }">
    <article>
      <header class="drag-handler">{{ item.title }}</header>
      <main class="gridster-item-content">...</main>
    </article>
  </template>
</Gridster>
```

- `options.draggable.dragHandleClass = 'drag-handler'` 时，只允许该 class
  命中的区域启动拖拽。
- `options.draggable.ignoreContentClass` / `ignoreContent` 继续按原语义工作。

### 2.2 Resize handle 策略

当前决策：

- 第一版不开放 resize handle 自定义 slot。
- 内部继续渲染 8 个 resize handles。
- 用户通过 `options.resizable.handles` 控制各方向 handle 是否启用。
- 样式通过现有 class 覆盖：
  - `.gridster-item-resizable-handler`
  - `.handle-n`
  - `.handle-s`
  - `.handle-e`
  - `.handle-w`
  - `.handle-ne`
  - `.handle-nw`
  - `.handle-se`
  - `.handle-sw`

原因：

- 自定义 handle slot 会把内部 resize controller 的绑定细节暴露给用户。
- 当前阶段目标是收敛 API，不扩大 slot payload 和交互控制面。
- 视觉定制先通过 CSS class 完成。

### 3. 移除 `GridsterConfig.xxxCallback` 回调

当前状态：

- `GridsterConfig` 中存在大量 Angular 风格 callback：
  - `initCallback`
  - `destroyCallback`
  - `gridSizeChangedCallback`
  - `itemInitCallback`
  - `itemChangeCallback`
  - `itemResizeCallback`
  - `itemRemovedCallback`
  - `emptyCellClickCallback`
  - `emptyCellDropCallback`
  - `draggable.start/stop`
  - `resizable.start/stop`
  - `dropOverItemsCallback`
- 在 Vue 组件中，更自然的机制是 emits 和 composable hooks。

迁移方案：

- 新 API 只使用组件 emits 和 hooks。
- `GridsterConfig` 不再保留 `xxxCallback` 事件回调字段。
- 当前项目仍处于待开发版本，不需要为旧 callback API 保留兼容层。
- 同一事件只允许有一个内部派发入口：store hooks。
- 组件 emits 由 store hooks 转发。
- `options` 只保留行为配置，不承载事件监听。

事件映射：

| 原 callback 概念 | Vue emit | composable hook |
| --- | --- | --- |
| `initCallback` | `init` | `onInit` |
| `destroyCallback` | `destroy` | `onDestroy` |
| `gridSizeChangedCallback` | `grid-size-change` | `onGridSizeChange` |
| `itemInitCallback` | `item-init` | `onItemInit` |
| `itemChangeCallback` | `item-change` | `onItemChange` |
| `itemResizeCallback` | `item-resize` | `onItemResize` |
| `itemRemovedCallback` | `item-remove` | `onItemRemove` |
| `emptyCellClickCallback` | `empty-cell-click` | `onEmptyCellClick` |
| `emptyCellContextMenuCallback` | `empty-cell-contextmenu` | `onEmptyCellContextMenu` |
| `emptyCellDropCallback` | `empty-cell-drop` | `onEmptyCellDrop` |
| `emptyCellDragCallback` | `empty-cell-drag` | `onEmptyCellDrag` |
| `dropOverItemsCallback` | `item-drop-over` | `onItemDropOver` |
| `draggable.start` | `drag-start` | `onDragStart` |
| `draggable.stop` | `drag-stop` | `onDragStop` |
| `resizable.start` | `resize-start` | `onResizeStart` |
| `resizable.stop` | `resize-stop` | `onResizeStop` |

可取消 stop 逻辑：

- 保持原库语义：drag/resize stop 阶段允许返回 `false` 或
  `Promise<false>` 取消提交。
- 新架构中该能力由 `onDragStop` / `onResizeStop` hooks 承担，不再通过
  `options.draggable.stop` / `options.resizable.stop`。
- stop hook 在 commit 前执行。
- 返回 `false` 时回滚到开始交互前的 snapshot，不触发 commit 类型
  `items-change`，只触发 `drag-cancel` / `resize-cancel` 通知事件。

命名规则：

- emits 用 kebab-case。
- hooks 用 camelCase。
- payload 使用对象，不使用多参数散列：

```ts
emit('items-change', { transaction, store })
emit('item-change', { transaction, change, item: change.item, store })

onItemsChange(({ transaction, store }) => {})
onItemChange(({ transaction, change, item, store }) => {})
```

兼容规则：

- 不以旧 callback 执行顺序作为兼容约束。
- 新 emit/hook payload 使用对象形式，并保持类型稳定。
- 不新增 callback alias。

### 4. 同步控制逻辑不能简单替换成 emit

有些逻辑不只是通知事件，而是参与控制流：

- `validateItem(item): boolean`
- `onDragStop(...): Promise<false> | false | void`
- `onResizeStop(...): Promise<false> | false | void`

处理方案：

- item validation 不是事件，它是同步校验策略。新 API 命名为
  `validateItem`，放在 options/store action 配置中，而不是 emit。
- `validateItem` 明确放在 `options.validateItem` 中，作为布局校验策略。
- `drag-stop` / `resize-stop` 虽然可以 emit，但真正用于取消操作的控制流应走
  hook/action pipeline。
- 如果多个 hook 都能返回取消值，规则必须明确：
  - 任意一个返回 `false` 或 resolve `false`，则取消操作。
  - hooks 按注册顺序执行。
  - 执行顺序固定，避免竞态。

推荐形态：

```ts
const gridster = useGridster()

gridster.onDragStop(async ({ item }) => {
  const allowed = await api.canMove(item)
  return allowed ? undefined : false
})
```

### 5. Options 深度 watch 与配置合并

当前状态：

- `GridsterCore` 内部 watch `options`，并用 `GridsterUtils.merge` 合并默认值。
- 默认值 cloning 使用 `JSON.parse(JSON.stringify(...))`。
- 某些 playground 控件需要额外 `Object.assign(options, options)` 才能触发布局。

迁移方案：

- options 进入 store 后拆成两层：
  - `rawOptions`：用户传入对象。
  - `resolvedOptions`：computed 合并默认值后的只读结果。
- 默认值使用 factory：

```ts
function createDefaultGridsterOptions(): GridsterConfigStrict
```

- 合并逻辑应该是显式、可测试的纯函数：

```ts
function resolveGridsterOptions(input: GridsterConfig): GridsterConfigStrict
```

- 对 options 的响应不依赖 deep watch 触发大重算；应按影响范围拆分：
  - 尺寸相关变化触发布局。
  - 交互开关变化更新 drag/resize 能力。
  - 事件/hook 配置变化只更新 handlers。
- 不再要求用户手动 `touchOptions()`。

### 6. `GridsterCore` / `GridsterItemCore` 生命周期耦合

当前状态：

- `GridsterItem.vue` mount 后创建 `new GridsterItem(...)`。
- `GridsterItemCore` 内部持有 DOM、renderer、drag、resize、gridster。
- 组件只是 core class 的外壳。

迁移方案：

- `GridsterItem.vue` 应变成真正的 Vue component：
  - mount 时向 store 注册 item 和 element ref。
  - unmount 时注销。
  - drag/resize composables 读取 store state 并调用 store actions。
- `GridsterItemCore` 降级为兼容/算法 adapter，不再是组件生命周期中心。
- item style、handles 可见性、z-index 都从 store getters/computed 派生。

目标结果：

- 普通用户不需要知道 `GridsterItemCore` 存在。
- item 生命周期由 Vue 管理，而不是由 class 模拟 Angular component。

### 7. Placeholder element 与 setup 同步 provide

当前状态：

- `Gridster.vue` 为了 setup 阶段同步 provide，先创建 detached placeholder
  element，再在 mounted 后 `setEl(rootRef.value)`。
- 这是为了绕开 Vue provide/inject 时序和旧 core class 需要 DOM 的矛盾。

迁移方案：

- store 可以在 setup 阶段创建和 provide，但不能要求 root DOM 已存在。
- DOM ref 应作为 `shallowRef<HTMLElement | null>` 存在 store 中。
- mounted 后只设置 `rootRef.value`，由依赖 root ref 的 effect/composable 自己启动。
- 不再创建 placeholder element。

目标结果：

- setup 阶段只建立 reactive graph。
- DOM 相关行为只在 mounted 后启动。

### 8. Preview 渲染

当前状态：

- `GridsterPreviewCore` 通过 `renderer.setStyle()` 控制 preview element。
- `Gridster.vue` 通过 `GridsterPreview` 子组件桥接。

迁移方案：

- preview 应是 store 中的 `previewItem` / `previewStyle` computed。
- `GridsterPreview.vue` 只负责：

```vue
<div v-show="previewVisible" class="gridster-preview" :style="previewStyle" />
```

- preview 位置计算可以复用算法函数，但不能直接写 DOM。

### 9. CSS class 状态

当前状态：

- `mobile`、`gridSize`、`display-grid`、`fit/fixed/scrollVertical` 等 class
  由 `addClass/removeClass` 修改。
- item moving/resizing class 也由 drag/resize class 操作。

迁移方案：

- root class 使用 computed：

```ts
const gridClass = computed(() => ({
  gridster: true,
  mobile: state.mobile,
  gridSize: resolvedOptions.value.setGridSize,
  'display-grid': getters.shouldDisplayGrid.value,
  [resolvedOptions.value.gridType]: getters.shouldApplyGridTypeClass.value,
}))
```

- item class 使用 computed：

```ts
const itemClass = computed(() => ({
  'gridster-item': true,
  'gridster-item-moving': itemState.isMoving,
  'gridster-item-resizing': itemState.isResizing,
}))
```

- 旧 class 名必须保留，避免破坏 CSS 兼容性。

### 10. Window resize 与尺寸测量

当前状态：

- 通过 `window.resize` 触发布局。
- grid 尺寸通过 DOM offset/client 读取。

迁移方案：

- 优先使用 `ResizeObserver` 监听 grid root 尺寸变化。
- `window.resize` 仅作为 fallback 或兼容 `useBodyForBreakpoint` 的辅助。
- 尺寸测量放入 `useGridsterSize()` composable。
- 测量结果写入 store state，布局计算依赖该 state。

目标结果：

- 容器尺寸变化、侧栏展开、flex layout 改变都能触发布局，不只依赖窗口 resize。

### 11. Empty Cell 事件

当前状态：

- `GridsterEmptyCell` 根据 callback 是否存在决定是否绑定 click/drop/drag listener。
- 事件启用条件和回调调用耦合在 class 中。

迁移方案：

- 启用条件由 resolved options + 是否有 hook/emit listener 共同决定。
- 事件监听由 `useGridsterEmptyCell()` 负责。
- empty cell candidate item 由纯函数计算。
- 事件结果走统一 hook pipeline，再桥接 emits 和 legacy callbacks。

### 12. Scroll 与 auto-scroll

当前状态：

- `gridsterScroll.ts` 是接近纯工具，但由 drag/resize class 调用。

迁移方案：

- 保留纯 scroll 计算/执行工具。
- 调用入口移动到 drag/resize composables。
- requestAnimationFrame 生命周期由 composable 管理，scope dispose 时取消。

### 13. 类型策略

当前状态：

- 为避免 circular import，部分 callback/itemComponent 类型使用 `any` 或 `unknown`。

迁移方案：

- 新 public types 放入 `types/`，避免从 runtime class 反向 import。
- hook payload 类型以 store/component public handle 为中心，不暴露内部 class。
- 对 legacy callback 保持宽类型；对新 hooks/emits 使用严格类型。

## 兼容性规则

迁移期间保持以下内容稳定：

- 导入名称：`Gridster`、`useGridster`、`GridsterConfig`、
  `GridsterItemConfig`、`GridType`、`DisplayGrid`、`CompactType`、`DirTypes`。
- 必需 CSS import 路径：`@wry-smile/gridster/styles.css`。
- 现有 options 名称和默认值。
- 现有 item shape：`x`、`y`、`cols`、`rows`，以及 per-item overrides。
- push、swap、compact、resize 的现有碰撞行为。

破坏性变更必须写入迁移说明。

## 测试规则

每个迁移步骤都必须保持以下命令通过：

```sh
pnpm -C packages/gridster typecheck
pnpm -C packages/gridster test
pnpm -C packages/gridster test:e2e
pnpm -C packages/gridster build
```

测试策略：

- Unit tests 覆盖纯布局算法和 store actions。
- Component tests 覆盖 provide/inject、slot rendering、emits、model sync。
- Playwright 覆盖真实 pointer 行为：drag、resize、swap、push、
  boundary control、mobile stacking、destroy races。
- 依赖真实布局测量的行为不要用 jsdom 测。

## 迁移阶段

### Phase 0：基线冻结

- 确认当前分支从测试全绿状态开始。
- 在 `ANGULAR_VS_VUE3.md` 中记录已知差异。
- 不改变公开行为。

### Phase 1：公开 API 契约

- 定义 store、actions、getters、hooks、events 的新导出类型。
- 增加 `useGridster()` 的 API 形态，但暂不替换内部实现。
- 同时记录声明式和 composable 两种使用方式。

### Phase 2：Store Shell

- 引入 `store/state.ts`、`store/actions.ts`、`store/getters.ts`、
  `store/hooks.ts`。
- 把 options merge 和 lifecycle callbacks 移入 store。
- 暂时保留现有 `GridsterCore` 作为内部 engine adapter。

### Phase 3：组件重接线

- 让 `Gridster.vue` 从 store state 渲染，而不是依赖 `layoutVersion`
  和 monkey-patched methods。
- 让 `GridsterItem.vue` 通过 store 注册 item，而不是自己持有完整 core item
  class 生命周期。
- 继续保持兼容 emits 和 template refs。

### Phase 4：交互 Composables

- 抽出 drag、resize、scroll、empty-cell 处理到 composables。
- 在兼容性允许时优先使用 Pointer Events；只有测试证明需要时才保留
  mouse/touch fallback。
- 确保 timers 和 listeners 随 scope 自动清理。

### Phase 5：算法抽取

- 把 compact、push、push-resize、swap、renderer、positioning 逻辑移动到
  不 import Vue、不触碰 DOM 的算法模块。
- 在可行时，用显式输入和 patches 替换可变 class 耦合。

### Phase 6：清理与废弃策略

- 移除 `wrapForReactivity`。
- 从常规组件流程中移除 core class 依赖。
- 在文档中把高级 core exports 标记为 internal/compat API。
- 更新 README、中文 README 和 skill 文档到新的使用方式。

## Review Checklist

每个阶段合并前检查：

- 公开行为仍匹配当前测试。
- 新 API 至少有一个最小示例。
- 没有引入新的组件方法 monkey patch。
- 新文件符合目标目录结构。
- Hooks 和 listeners 能随 scope dispose 清理。
- 涉及布局测量的浏览器行为由 Playwright 覆盖。
- 核心算法不 import Vue。

## 待决策问题

- `useGridster()` 默认是否允许在 `<Gridster>` 外创建 store，还是默认只注入
  已存在 store。
- `v-model:items` 是否立即成为推荐 API，还是等 model sync 稳定后再推荐。
- mouse/touch 事件拆分是否保留，还是迁移到 Pointer Events。
- 未来是否引入插件式子组件，例如 `<GridsterControls>` 或
  `<GridsterMiniMap>`。
