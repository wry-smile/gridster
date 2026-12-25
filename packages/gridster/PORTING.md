# Angular 算法与 Vue 适配

本次移植依据工作区的 `reference/angular-gridster2`，版本为
`25e48ef894a1053f787dc6998ebb2c63ce28e263`。主仓库原先记录的子模块提交为
`ff33c128`。从其他分支核对时请先检查子模块版本。上游 MIT 许可见
[LICENSE.angular-gridster2](./LICENSE.angular-gridster2)。

## 维护入口

- `src/lib/core` 使用 kebab-case 文件名，与上游 `projects/angular-gridster2/src/lib` 的同名模块对应。
  碰撞与定位从 `gridster.ts` 开始，放置和失败回滚在 `gridster-placer.ts`。
  拖动、缩放、跨网格和程序化放置直接使用 `GridsterPushPlan` 与 `planPush`。
  Vue 统一采用上游 `newPush: true` 路径。旧推挤、缩放推挤、交换类及配置开关已移除。
  `pushItems`、`pushResizeItems`、`swap` 等行为选项仍由同一个计划处理。
- `src/lib/core/runtime.ts` 定义事件监听函数类型，提供 Vue 响应式访问和可取消定时器。
  网格和卡片接收宿主节点和监听函数。核心层保留尺寸测量、焦点、滚动和 DOM 顺序处理。
  测量滚动条时会临时修改 overflow，自动滚动时会暂时关闭 scroll-snap。
  切换方向或定位方式时会丢弃网格线样式缓存。
- `src/lib/vue/render-state.ts` 提供网格类名、内边距和卡片的响应式绑定。
  `gridster-renderer.ts` 的 `getItemStyle` 共用同一套卡片和预览几何计算。
  卡片的 `layout` 保存已计算的样式，只有属性变化时才发布新对象。
  `motion` 保存交互期间的像素位置和尺寸，`setSize()` 清除临时状态。
  网格线组件单独读取布局版本，拖动一张卡片时无需遍历全部卡片插槽。
  分组预览由模板直接遍历 `guestPlaces()` 渲染，布局变化会重新计算位置。
  Vue 的 `watch` 合并同一轮普通布局更新，交互位移同步更新。两者只向 `patchProp` 提交变化的属性，
  模板通过 `readStyle()` 在其他渲染时读取已应用的快照，几何变化本身不会重绘卡片插槽。
  悬停层和插入线需要在事件返回前可读，
  由同步 `watch` 配合 Vue 的 `patchProp` 更新，模板只声明它们的宿主节点。
  拖动、缩放、滚动条测量和键盘焦点也保留同步更新。应用自行设置的 `tabindex` 优先。
  全局监听和需要显式指定 passive 的触摸监听在交互结束时释放，Vue 作用域销毁时也会清理。
- `src/lib/vue` 管理组件挂载、上下文、模板、双向绑定和配置回调。
  `gridster.vue` 在 DOM 就绪后初始化网格，再按注册顺序挂载卡片。
  `bind-options.ts` 连接回调和事件。停止回调的返回值由核心处理，保留同步结束与异步取消语义。
- 同一轮 Vue 更新可能先复用旧节点，再插入新卡片。宿主在更新后按 DOM 顺序应用挂载和属性变化，
  使冲突复查和 `itemChangeCallback` 的时机与上游一致。空白区域的监听器按配置回调、组件监听和组合式订阅注册。
- 旧 Vue 实现已移除。需要追溯历史时可查看重构前的 Git 版本。

## 验证

在包目录运行 `pnpm test` 验证 Vue 绑定、样式、放置、推挤计划和随机拖动。
随机测试默认每种组合运行 300 个种子，可以通过 `RANDOM_FROM`、`RANDOM_COUNT` 复现。
运行 `pnpm test:e2e` 验证真实鼠标事件和网格几何。可以用
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` 指定已安装的 Chromium。

上游全量差分单独运行，见[差分说明](./parity/README.md)和[逐项结果](./parity/report.csv)。
本地回归和上游用例有重叠，不能将两者相加作为独立覆盖数。
