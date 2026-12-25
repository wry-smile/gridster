# Angular 与 Vue 逐项验证

以工作区 `reference/angular-gridster2` 的检出版本为准。本次对应
`25e48ef894a1053f787dc6998ebb2c63ce28e263`。复现前确认子模块 HEAD，
主仓库原先记录的提交与此不同。测试原文和许可属于上游，见[许可](../LICENSE.angular-gridster2)。

## 如何运行

从仓库根目录准备好工作区依赖。上游工程需要自己的依赖，在干净的子模块中可按上游说明执行
`npm ci --legacy-peer-deps`。下列命令从 `packages/gridster` 运行，需安装项目 Playwright 对应的 Chromium。

```sh
node parity/run.mjs --unit
node parity/run.mjs --classic
```

第二条命令包含单元测试、默认 Chromium 和占宽滚动条环境。只运行默认矩阵可省略
`--classic`。追加 `--firefox` 会运行 Firefox，保留上游浏览器条件跳过。
使用本机 Chrome 时，`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` 应指向完整浏览器。
本地服务器监听 127.0.0.1，Chromium 使用端口 4321、4324，Firefox 使用 4331、4334。

本次已有 Angular 22.0.3、Vitest 4.1.9 和 jsdom 29.1.1。旧版 jsdom 未能从
`overflow` 简写读取按轴的滚动样式，导致双方相同的 3 项失败。以下命令使用上游锁定的
jsdom 31.3.0，保留现有依赖。此模式需要支持 `node:module.registerHooks` 的 Node.js，本次为 22.23.2。

```sh
npm install --prefix parity/generated/dom --no-audit --no-fund --ignore-scripts --save-exact jsdom@31.3.0
node parity/run.mjs --local-dom --classic
```

## 验证范围

- `unit-specs.mjs` 读取 28 个库测试文件，生成 730 个用例。上游原版由 Angular CLI 运行。
  Vue 端复用测试主体和断言，由 `fixture.ts` 适配 TestBed、信号、模板、生命周期和 DOM 选择器。
  直接访问初始化前 DOM 的用例使用 Vue 核心实例和实际网格线组件。宿主用例挂载 Vue 组件。
  公共导出断言经过包入口。生成的测试仅在 Vitest 下转译执行。
- `build-browser.mjs` 构建原版演示站和带 Vue 网格的测试站。两端使用同一工作台、
  初始数据和控件。Vue 适配层连接工作台的信号和 Vue 组件，调试查询改为按实例读取，
  标签选择器和键盘焦点检查对应 Vue 的根节点类。演示站外部字体请求在两端都移除。
  12 个 Playwright 文件共 86 项，含工作台与演示站冒烟检查。
- `classic.mjs` 仅向两份独立的测试站副本追加 15px 的滚动条样式，保留默认浏览器结果。
  本机 Chromium 1243 默认滚动条实测占宽 0px，布局用例 #669、#899 要求存在占宽的滚动条。
  默认环境两端均在相同断言处失败。
- `compare.mjs` 以文件名和完整用例名称配对，核对执行状态和失败信息首行。
  这是相同测试输入与断言下的差分，未逐帧比较所有中间状态。重复标识、中断、遗漏、
  单侧失败或共有失败均不会记为通过。共有失败也使命令返回非零。

[逐项报告](./report.csv)包含环境、测试名、两端状态和失败摘要。重复环境不增加独立用例数。
原始 JSON 和失败现场在 `results/`，临时站点和生成用例在 `generated/`，均不入库。
重新汇总已有结果可执行 `node parity/compare.mjs unit chromium classic`。
Firefox 在本机启动阶段失败，未计入报告。
