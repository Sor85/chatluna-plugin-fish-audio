# scripts 说明

适用范围：`scripts/`。同时遵守根 `AGENTS.md`。

- 脚本只使用 Node.js 内置模块，直接通过 `node scripts/<脚本>.mjs` 运行；源码目录不安装依赖。
- `sync-to-v2.mjs` 把源码单向同步到 `$CHATLUNA_V2_ROOT/external/fish-audio`（默认 `../../chatluna-v2-mirror`），跳过 `node_modules`、`lib`、`dist`、`data`、`.env*` 与 `*.tsbuildinfo`，目标为符号链接或源码目录本身时拒绝执行。
- `publish.mjs` 在本机构建并发布到 npm：`node scripts/publish.mjs`，`--dry-run` 只演练，账号开了两步验证时加 `--otp=<验证码>`（无交互终端时 npm 不等浏览器授权，直接 `EOTP`）。不经 yarn：源码目录没有 `yarn.lock`，Yarn 4 会在启动脚本前报错。
  - 前置检查：工作区干净、当前分支已推送、npm 已登录、`v<版本>` tag 不存在，保证包内容就是某个已推送的提交。
  - 流程：同步到副本 → 清空副本 `lib`、`dist`、`tsconfig.tsbuildinfo`（同步不清理旧产物；tsbuildinfo 残留时 tsc 不再生成类型声明）→ `yarn yakumo build fish-audio` → 副本内 `yarn test` → `yarn pack`（改写 `workspace:*`）→ 解压后从目录 `npm publish --access public`（直接发布 tgz 时版本元数据没有 `readme`，插件市场显示「暂无说明」）→ 打 `v<版本>` tag 并推送。预发布版本按 alpha/beta/rc/next 设置 dist-tag。
  - npm 可能先建 `0.0.0-stage` 占位版本，确认 `latest` 指向新版本前不判定为失败。
  - 不在 CI 发布：v2-mirror 是私有仓库，公开仓库的 Actions 检出它需要在 Secret 放读私有仓库的 PAT。`@chatluna/*` 发布到 npm 后再改用 Trusted Publishing（OIDC），届时 `package.json` 的 `repository` 须与发布仓库一致。
