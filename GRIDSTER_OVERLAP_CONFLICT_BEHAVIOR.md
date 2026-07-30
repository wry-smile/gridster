# Gridster 重叠冲突行为记录

本文记录当前 `@wry-smile/gridster` 在 dashboard 拖拽场景中的一个易混淆行为，供交给原库 agent 进一步评估是否属于预期设计或潜在 bug。

## 背景

项目位置：

- dashboard 配置入口：[apps/ui-scada/src/views/dashboard/shared/dashboard-grid.ts](/Users/weiwen/GithubProject/svg-scada/apps/ui-scada/src/views/dashboard/shared/dashboard-grid.ts:8)
- 当前消费包：`@wry-smile/gridster`
- 安装来源：`file:/Users/weiwen/GithubProject/gridster/packages/gridster/wry-smile-gridster-0.0.0.tgz`

当前 dashboard 目标是尽量对齐 ThingsBoard 普通 dashboard 布局行为：

- 不允许通过 push 把其他 item 挤走
- 不允许 swap
- 不启用 compact

## 当前配置

当前实际传给 gridster 的关键配置如下：

来源：[dashboard-grid.ts](/Users/weiwen/GithubProject/svg-scada/apps/ui-scada/src/views/dashboard/shared/dashboard-grid.ts:8)

```ts
{
  compactType: CompactType.None,
  gridType: GridType.ScrollVertical,
  disableAutoPositionOnConflict: false,
  pushItems: false,
  pushResizeItems: false,
  swap: false,
  setGridSize: false,
  draggable: {
    enabled: editMode,
    delayStart: 100,
    dragHandleClass: 'scada-dashboard-drag-handle',
    ignoreContentClass: 'scada-dashboard-widget-content',
  },
  resizable: {
    enabled: editMode,
    delayStart: 50,
  },
}
```

关键点：

- `pushItems: false`
- `pushResizeItems: false`
- `swap: false`
- `compactType: None`
- `disableAutoPositionOnConflict: false`
- 当前未显式开启 `allowMultiLayer`

## 默认样例数据

为了保证别人能稳定复现，这里补充当前 dashboard 默认样例 `items` 初始布局。

来源：[dashboard-model.ts](/Users/weiwen/GithubProject/svg-scada/apps/ui-scada/src/views/dashboard/shared/dashboard-model.ts:549)

默认会创建以下 7 个 item：

| id       | title                | x    | y   | cols | rows |
| -------- | -------------------- | ---- | --- | ---- | ---- |
| `item-1` | `Overview`           | `0`  | `0` | `8`  | `4`  |
| `item-2` | `KPI strip`          | `8`  | `0` | `8`  | `2`  |
| `item-3` | `Alerts`             | `16` | `0` | `8`  | `2`  |
| `item-4` | `Efficiency`         | `8`  | `2` | `8`  | `2`  |
| `item-5` | `Tasks`              | `16` | `2` | `8`  | `2`  |
| `item-6` | `Large content area` | `0`  | `4` | `16` | `5`  |
| `item-7` | `Side rail`          | `16` | `4` | `8`  | `5`  |

对应源码片段：

```ts
createDashboardLayoutItemDefinition(1, { x: 0, y: 0, cols: 8, rows: 4 }, ...)
createDashboardLayoutItemDefinition(2, { x: 8, y: 0, cols: 8, rows: 2 }, ...)
createDashboardLayoutItemDefinition(3, { x: 16, y: 0, cols: 8, rows: 2 }, ...)
createDashboardLayoutItemDefinition(4, { x: 8, y: 2, cols: 8, rows: 2 }, ...)
createDashboardLayoutItemDefinition(5, { x: 16, y: 2, cols: 8, rows: 2 }, ...)
createDashboardLayoutItemDefinition(6, { x: 0, y: 4, cols: 16, rows: 5 }, ...)
createDashboardLayoutItemDefinition(7, { x: 16, y: 4, cols: 8, rows: 5 }, ...)
```

## 复现前提

当前 dashboard 会通过 `localforage` 从 IndexedDB 读取已保存布局；如果当前 URL 路径下已经存在本地保存版本，那么实际打开的布局可能不是上面的默认样例。

来源：[dashboard-storage.ts](/Users/weiwen/GithubProject/svg-scada/apps/ui-scada/src/views/dashboard/shared/dashboard-storage.ts:18)

当前存储 key 规则是：

```ts
const path = `${window.location.pathname}${window.location.search}` || '/dashboards'
return `scada-dashboard:${path}`
```

也就是：

- 页面地址如果是 `http://localhost:4200/dashboards/58804160-8116-11f1-b097-dfce4d9e3775`
- 那么对应存储 key 就是
- `scada-dashboard:/dashboards/58804160-8116-11f1-b097-dfce4d9e3775`

为了稳定复现，建议先满足下面任一条件：

1. 使用一个当前未保存过的新 dashboard 路径。
2. 手动删除当前路径对应的 IndexedDB 记录。
3. 或者确认当前页面加载出来的 item 坐标仍然和上表一致。

## 复现步骤

这里给一个最小、最稳定的复现路径。

### 复现用例 A

1. 打开 dashboard 编辑模式。
2. 确认当前布局里：
   - `item-1` 在 `(x: 0, y: 0, cols: 8, rows: 4)`
   - `item-2` 在 `(x: 8, y: 0, cols: 8, rows: 2)`
3. 从 `item-2` 的拖拽手柄开始拖拽。
4. 向左拖，把 `item-2` 拖到 `item-1` 当前所在区域，也就是目标位置接近 `(x: 0, y: 0)`。
5. 让 `item-2` 与 `item-1` 形成明显重叠后松手。
6. 观察松手后的最终位置。

### 复现用例 B

1. 确认当前布局里：
   - `item-4` 在 `(x: 8, y: 2, cols: 8, rows: 2)`
   - `item-6` 在 `(x: 0, y: 4, cols: 16, rows: 5)`
2. 从 `item-6` 的拖拽手柄开始向上拖拽。
3. 让 `item-6` 试图覆盖 `item-1` / `item-2` / `item-4` 区域。
4. 松手后观察是否停留在重叠位置。

### 预期可观察结果

- 在拖拽目标进入已占用网格时，不会把被覆盖的 item 推走。
- 但松手后，当前拖拽 item 也不会停在该重叠位置。
- 它会回到上一个合法位置，表现上像“回弹”或“退回原位”。

## 现象

当前观察到的表现是：

1. 虽然 `pushItems` 已经是 `false`，但拖拽到已有 item 上方时，视觉上仍然会出现“item 被推走”或“item 没停在当前位置”的感觉。
2. 更准确地说，拖拽中的 item 在重叠冲突发生后，会回到上一个合法位置。
3. 从使用者视角，这种表现很容易被误解为：
   - `pushItems` 没有真正关闭
   - 或者 gridster 仍然在偷偷重排 item

## 预期

这里需要和原库确认的预期有两种可能解释：

### 解释 A：这是预期行为

如果 `allowMultiLayer` 未开启，则重叠本身就是非法状态。

此时即使 `pushItems: false`，gridster 也仍然应该：

- 不推动其他 item
- 但拒绝把当前 item 停在冲突位置
- 将当前 item 回退到最近一个合法位置

如果这是原设计，那么当前表现不是 bug，只是“`pushItems: false` 不等于允许重叠”。

### 解释 B：这是易混淆或需要额外配置提示的行为

从消费者角度，常见理解是：

- `pushItems: false` => 不应该出现任何“像推开一样”的行为

但当前实际表现是“虽然没推别人，但自己回退了”，这会让人误判为 push 仍在生效。

如果原库认为这是正常行为，可能仍值得在文档中更明确说明：

- `pushItems` 只控制是否推动其他 item
- 不控制冲突位置是否允许停放
- 若要允许重叠，应结合 `allowMultiLayer`

## 目前定位到的源码行为

### 1. 冲突时自动找可放置位置

来源：
[gridster.es.js](/Users/weiwen/GithubProject/svg-scada/apps/ui-scada/node_modules/@wry-smile/gridster/dist/gridster.es.js:627)

```js
n.x === -1 || n.y === -1
  ? e.autoPositionItem(t)
  : e.checkCollision(n) && (
      ...,
      i.disableAutoPositionOnConflict ? t.notPlaced = !0 : e.autoPositionItem(t)
    )
```

说明：

- 在初始化或程序设置 item 时，如果坐标冲突且 `disableAutoPositionOnConflict` 为 `false`，会尝试自动重新放置。

这影响的是：

- `setItems`
- 新增 item
- 初始化 layout

不一定直接等同于拖拽中的行为，但属于相关冲突处理路径。

### 2. 未开启 `allowMultiLayer` 时，重叠直接算冲突

来源：
[gridster.es.js](/Users/weiwen/GithubProject/svg-scada/apps/ui-scada/node_modules/@wry-smile/gridster/dist/gridster.es.js:729)

```js
if (!(overlap)) return !1;
if (!e.config.$options().allowMultiLayer) return !0;
```

说明：

- 只要发生矩形重叠，并且 `allowMultiLayer` 没开，就直接判定为冲突。

这意味着：

- `pushItems: false` 并不会让重叠变成合法状态

## 3. 拖拽冲突时回退到备份位置

来源：
[gridster.es.js](/Users/weiwen/GithubProject/svg-scada/apps/ui-scada/node_modules/@wry-smile/gridster/dist/gridster.es.js:2142)

```js
n.positionXBackup = t.x
n.positionYBackup = t.y
...
n.collision = i().checkCollision(t)
n.collision
  ? (t.x = n.positionXBackup, t.y = n.positionYBackup)
  : n.path.push({ x: t.x, y: t.y })
```

说明：

- 拖拽过程中，gridster 会先记录当前位置备份
- 再尝试将 item 放到新的目标格子
- 如果检测到冲突，则把当前 item 的坐标恢复为备份位置

这就是当前“看起来像被推开/回到上个位置”的直接来源。

## 当前判断

基于现有定位，当前更像是：

- 不是 `pushItems` 仍然生效
- 而是“冲突回退”生效

也就是：

1. `pushItems: false` 仅关闭“推动其他 item”
2. 但当前并未开启 `allowMultiLayer`
3. 所以重叠位置仍然非法
4. 非法后当前 item 会回退到上一个合法位置

## 希望原库 agent 帮忙确认的问题

建议让原库 agent 重点确认下面几点：

1. 当前行为是否为明确预期？
   - 即：`pushItems: false` 且 `allowMultiLayer: false` 时，发生重叠冲突，当前 item 回退到上一个合法位置。

2. `disableAutoPositionOnConflict` 的设计边界是否仅针对：
   - 初始化
   - `setItems`
   - `addItem`
   - 程序性更新

   而不影响拖拽中的冲突回退？

3. 如果消费者的目标是：
   - 不 push
   - 不 swap
   - 不 compact
   - 且不允许重叠

   那么“拖拽回退”是否就是推荐且唯一的正常行为？

4. 如果消费者希望：
   - 不 push
   - 但允许 item 真正重叠停放

   是否必须启用 `allowMultiLayer: true`，并且是否还需要配合 `layerIndex` 等额外配置？

5. 当前文档是否需要补充更明确的说明，避免用户把“冲突回退”误解为“push 未关闭”？

## 建议附给原库 agent 的一句话

当前 consumer 配置为 `pushItems: false`, `pushResizeItems: false`, `swap: false`, `compactType: None`, `allowMultiLayer` 未开启。拖拽 item 到另一个 item 上方时，最终不会停在重叠位置，而是回退到上一个合法位置。请确认这是否属于预期的 collision fallback 行为，而不是 push 行为；同时请确认 `disableAutoPositionOnConflict` 是否只影响初始化/程序设值冲突，不影响拖拽中的回退。
