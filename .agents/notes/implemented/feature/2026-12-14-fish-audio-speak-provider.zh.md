# Agent Note: Fish Audio 作为语音模型提供方

Status: implemented

## Problem

机器人需要用 Fish Audio 的音色发送语音消息。ChatLuna v2 已有 `<voice>` 元素（`@chatluna/chat-voice`）、「说」命令（`@chatluna/chat-tts`）、`chat/before-speak` 钩子和平台语音转码，它们都经 `ctx.speak` 调用 `@speak` 角色解析出的语音模型。

## Decision

- 插件只注册 `fish-audio` 提供方（`src/speech.ts` 的 `fishProvider`），实现 `SpeakModel`，模型 ID 即 Fish 的 `model` 请求头。发送、转码、富消息开关和钩子全部复用宿主。
- 音色在插件配置中以「名称 → reference_id」列出，第一项为默认；`caps.voices` 暴露名称，未知名称报错而不是静默改用默认音色。
- `instructions` 转为方括号情绪标签，`speed` 夹到 0.5–2.0，`providerOptions["fish-audio"]` 透传请求体。
- 文本中的方括号标签由宿主原样传给 Fish；`tagsPrompt`（默认开）时 `src/voice.ts` 用 `ctx.voice.extend` 注册一个透传扩展，只往 `<voice>` 提示追加标签用法，否则模型不知道可以写标签。
- 成对标签（`<whisper>` 等）通过扩展的 `children` 声明，处理器从子节点还原进文本；不识别它们的模型由 `speech.ts` 去掉标签。
- 音量、`temperature`、`top_p` 与内联发音词典作为插件配置，默认不发送，不改变原有请求。
- HTTP 错误复用 `@chatluna/provider-aisdk` 的 `httpError` 归类，超时交给运行时的 `model.timeout`。

## Alternatives considered

- 注册 `ctx.voice.handler`：只覆盖 `<voice>`，「说」命令与 `chat/before-speak` 钩子不经过它，还要自行处理转码。
- 注册独立工具让模型调用：与 `<voice>` 重复，且绕开富消息开关和审查钩子。
- 用 Fish 官方 SDK 或 msgpack：JSON 已覆盖所需字段，内联参考音频克隆不在范围内。

- 标签提示按 `@speak` 实际模型动态开关：提示是同步渲染，角色解析是异步的，改路由也没有事件，只能缓存且会过时；改用配置开关。

## Consequences

- 需要宿主加载 chat-voice 或 chat-tts、transform；路由中有多个语音提供方时需把 `@speak` 指向 `fish-audio:<模型>`。
- s1 模型不提供；它的圆括号情绪标签与方括号写法不兼容。
