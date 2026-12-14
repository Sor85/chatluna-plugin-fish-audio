# scripts 说明

适用范围：`scripts/`。同时遵守根 `AGENTS.md`。

- 脚本只使用 Node.js 内置模块，直接通过 `node scripts/<脚本>.mjs` 运行；源码目录不安装依赖。
- `sync-to-v2.mjs` 把源码单向同步到 `$CHATLUNA_V2_ROOT/external/fish-audio`（默认 `../../chatluna-v2-mirror`），跳过 `node_modules`、`lib`、`dist`、`data`、`.env*` 与 `*.tsbuildinfo`，目标为符号链接或源码目录本身时拒绝执行。
