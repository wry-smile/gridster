# Angular 算法与 Vue 适配

本次移植依据工作区的 `reference/angular-gridster2`，版本为
`25e48ef894a1053f787dc6998ebb2c63ce28e263`。主仓库原先记录的子模块提交为
`ff33c128`。从其他分支核对时请先检查子模块版本。上游 MIT 许可见
[LICENSE.angular-gridster2](./LICENSE.angular-gridster2)。

## 维护入口

- `src/lib/core` 使用 kebab-case 文件名，与上游 `projects/angular-gridster2/src/lib` 的同名模块对应。
  碰撞与定位从 `gridster.ts` 开始，放置和失败回滚在 `gridster-placer.ts`。
  拖动、缩放和程序化放置共同使用 `gridster-pushing.ts` 选择算法。
  默认 `newPush: false` 使用路径回退，开启后使用 `gridster-push-plan.ts` 和
  `gridster-push-layout.ts`。不要用旧 Vue 版覆盖当前上游的默认值。
- `src/lib/core/runtime.ts` 提供 DOM 操作、事件释放、Vue 响应式访问和可取消定时器。
  网格和卡片通过构造函数接收 DOM 与宿主依赖。对象身份比较兼容 Vue 的代理。
  切换方向或定位方式时会丢弃网格线样式缓存。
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
