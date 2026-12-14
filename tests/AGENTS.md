# tests 说明

适用范围：`tests/`。同时遵守根 `AGENTS.md`；实现契约见 `src/AGENTS.md`。

- 在宿主 external 副本运行 Vitest；单元测试不请求公网、不使用真实 API Key。
- 语音测试加载真实 Cordis、`@cordisjs/plugin-http`、`@chatluna/ai-runtime` 与插件入口，经 `ctx.ai.speak(...).bind().call()` 调用；HTTP 用 `http/fetch` 钩子截获，断言请求头、请求体与错误归类，不替换运行时。
- `voice.test.ts` 用 `ctx.provide`/`ctx.set` 放一个只记录 `extend` 调用的假 `voice` 服务，不加载真实 chat-voice（它依赖 chat 服务）；子节点用 `{ type, attrs, children }` 字面量构造；扩展随 fiber 释放由宿主 `ctx.effect` 负责，不在此断言。
- 沙盒验收使用 onebot-sandbox 新建测试空间：私聊或群聊中让模型输出 `<voice>`、或执行 `说`，以机器人实际发出的 `record` 段和 OneBot 调试记录为准；真实合成需要有效的 Fish Audio API Key 与余额。
- 根说明登记所有子目录 AGENTS.md，并由 `structure.test.ts` 守卫。
