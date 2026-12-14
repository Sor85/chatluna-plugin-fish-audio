# AGENTS.md — chatluna-plugin-fish-audio

ChatLuna v2 外部插件：把 Fish Audio 语音合成注册为 ChatLuna 的语音模型（provider `fish-audio`，modality `speak`），让机器人通过内置 `<voice>` 元素与「说」命令发送语音消息。独立源码目录是唯一编辑入口，宿主 `external/fish-audio` 是单向同步的构建/运行副本。

## 开发与验证

- `@chatluna/*` 依赖来自 v2 workspace；源码目录不安装依赖、不生成锁文件。同步使用 `node scripts/sync-to-v2.mjs --once`，不加 `--once` 持续监听；宿主默认 `../../chatluna-v2-mirror`，可用 `CHATLUNA_V2_ROOT` 覆盖。
- 首次同步或依赖变化后，在宿主执行 `yarn install`；构建执行 `yarn yakumo build fish-audio`。在宿主 `external/fish-audio` 执行 `yarn typecheck` 和 `yarn test`。
- 测试凭据只通过环境变量或宿主配置传入，不写入源码、报告或日志。不自行创建分支、提交或发布。协议 MIT。
- 发布到 npm：修改 `package.json` 的 `version` 并提交推送后，执行 `node scripts/publish.mjs`，细节见 `scripts/AGENTS.md`。源码仓库为 `Sor85/chatluna-plugin-fish-audio`。

## 通用约定

- 插件只做语音模型提供方，不注册工具、命令或元素（唯一例外是 `src/voice.ts` 给宿主 `<voice>` 追加标签提示）：发送入口、平台语音转码、富消息「音频」开关和 `chat/before-speak` 钩子都由宿主 `@chatluna/chat-voice`、`@chatluna/chat-tts` 与 `@chatluna/transform` 负责。决策见 `.agents/notes/implemented/feature/2026-12-14-fish-audio-speak-provider.{zh,en}.md`。
- 使用 Cordis 4 生命周期、`@chatluna/schema` 与 `ctx.ai.provide`；不引入 Koishi v1 插件依赖、LangChain 或 Zod。

## 子目录说明

- `src/AGENTS.md`：配置、请求映射与错误归类。
- `scripts/AGENTS.md`：源码同步与 npm 发布。
- `tests/AGENTS.md`：单元测试与沙盒验收。
