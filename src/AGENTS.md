# src 说明

适用范围：`src/`。同时遵守根 `AGENTS.md`；测试见 `tests/AGENTS.md`。

- `index.ts` 只把 `fishProvider` 交给 `ctx.ai.provide`；`apiKey` 不设必填（插件市场以空配置创建插件，必填项会让安装校验失败并回滚），为空时记一条警告、不注册提供方。注册随插件 fiber 释放。HTTP 走 `httpFetch(ctx.http)`，宿主代理与测试的 `http/fetch` 钩子都生效。
- 模型 ID 就是 Fish Audio 的 `model` 请求头值，配置只列出文档中的现役模型；已弃用的 `s1` 不提供。`list('speak')` 只返回配置所选模型，其他 modality 返回空。
- 音色：配置表第一项是默认音色；`voice` 先按名称查表，再接受 32 位十六进制 reference_id，其余名称抛 `UnsupportedError` 且不发请求，避免静默换成别的声音。表为空且未指定时不发送 `reference_id`。`caps.voices` 只列名称，供 `说 -v` 与 `<voice voice>` 使用。
- `instructions`（`<voice style>`）写成文本开头的方括号标签：s2 及以后的模型把方括号当自由描述的情绪/语气控制。`speed` 映射到 `prosody.speed` 并夹到 Fish 允许的 0.5–2.0。
- `voice.ts` 在 `tagsPrompt` 开启且存在 `voice` 服务时 `ctx.voice.extend` 一个扩展：往 `<voice>` 提示追加 Fish 方括号标签（情绪、语气、音效、`[break]`/`[long-break]`）的用法，并把 `tags.ts` 的成对标签（`<whisper>` 等）声明为子标签。文本中的方括号由宿主原样传给 `speak`；成对标签会被宿主的纯文本投影剥掉，处理器用 `scopedTextOf` 从 children 还原，且只在 `request.text` 仍等于剥掉标签后的文本时替换，不覆盖前序处理器的改写。提示无法得知 `@speak` 实际指向谁（角色解析是异步的，改路由也没有事件），所以用配置开关让运维在换用其他语音提供方时关闭。
- 成对标签只有 `SCOPED_MODELS`（s3-pro 系列、drama-3）识别，`speech.ts` 对其他模型删去标签只留文字，否则会被读出。
- 「表现」分组：`volume` 非 0 时并入 `prosody.volume`；`temperature`、`topP` 留空不发送（s3-pro 系列由服务端固定采样，发送也不生效）；`pronunciations` 非空时作为一份内联 `pronunciation_dictionary` 发送，不支持已发布词典的 ID 引用（Fish 不允许与内联混用）。
- `outputFormat` 只接受 mp3、wav、opus（ogg 视为 opus），返回的 mediaType 按请求格式确定；pcm 没有容器，转码器无法识别，不提供。语音气泡由宿主 transform 按平台转码。
- `providerOptions["fish-audio"]` 原样并入请求体并覆盖插件字段，供运维调整 `normalize`、`chunk_length` 等未单列的参数；其他命名空间忽略。
- 失败用 `@chatluna/provider-aisdk` 的 `httpError` 归类（401 AUTH、402 QUOTA_EXHAUSTED、429 RATE_LIMIT、5xx TRANSPORT），错误信息取 Fish 返回体的 `message`。空音频抛 `ProtocolError`。超时交给运行时按 `model.timeout`（秒）执行，不自建计时器。
