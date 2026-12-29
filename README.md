# gridster

[组件文档](packages/gridster/README.zh-CN.md) · [English](packages/gridster/README.md)

## 合并与发布

功能分支通过 PR 合入 `main`。等待 CI 的 `verify` 和 `browser` 通过后再合并。
本地可执行 `pnpm check`、`pnpm build`、`pnpm pack:check` 检查代码和安装包。

在干净且已同步的 `main` 分支运行以下命令，按提示选择稳定版本。也可以用
`pnpm release --release patch` 指定升级类型。

```sh
pnpm release
```

bumpp 只更新 `packages/gridster/package.json`，推送 `release/vX.Y.Z` 分支。
有 GitHub CLI 时可直接创建 PR，否则打开命令输出的链接创建 PR。合并前核对版本和发布内容。
合入 `main` 后，`publish.yml` 验证分支与版本，在合并提交创建标签和 GitHub Release，
并把同一份经过导入检查的 tgz 公开发布到 npm。普通 PR 不触发发布。

npm 包管理员需在 [Trusted Publishers](https://docs.npmjs.com/trusted-publishers/)
中授权 GitHub Actions 仓库 `wry-smile/gridster`、工作流 `publish.yml`，环境名留空，
允许发布。无需长期 npm 令牌。若仅 npm 授权失败，修复后在原 Publish 运行中选择
`Re-run failed jobs`，复用原安装包。
