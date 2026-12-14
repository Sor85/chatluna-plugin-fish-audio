# chatluna-plugin-fish-audio

为 ChatLuna v2 接入 [Fish Audio](https://fish.audio) 语音合成。插件把 Fish Audio 注册为语音模型，机器人通过 ChatLuna 内置的 `<voice>` 元素与「说」命令发送语音消息。

## 前置条件

- 已启用 `@chatluna/chat-voice`（`<voice>` 元素）或 `@chatluna/chat-tts`（「说」命令），以及 `@chatluna/transform`；OneBot 等平台的语音格式转换需要 ffmpeg。
- 会话的富消息设置中开启「音频」，模型才会看到 `<voice>` 元素。
- Fish Audio 账户有可用余额，或使用带 `-free` 的模型。

## 使用

1. 在 Fish Audio 控制台生成 API Key，填入插件设置。
2. 在「音色」中添加音色：名称自定，Reference ID 为音色页面地址中的 32 位 ID。第一项为默认音色。
3. 未在路由中单独设置 `@speak` 时，ChatLuna 使用第一个可用的语音模型；存在多个语音提供方时，把 `@speak` 设为 `fish-audio:s3-pro` 等地址。

之后模型输出 `<voice style="温柔地">早上好</voice>` 即发送语音；用户也可以执行：

```
说 早上好
说 -v 宁宁 -s 开心 今天天气真好
chatluna.tts.voices
```

## 映射规则

| ChatLuna 参数 | Fish Audio 请求 |
| --- | --- |
| 模型地址 `fish-audio:<模型>` | 请求头 `model` |
| `voice` | 音色表中的名称转为 `reference_id`；32 位 ID 原样使用；未配置的名称报错 |
| `style` / `-s` | 文本开头的方括号情绪标签，如 `[开心] 今天天气真好` |
| `speed` | `prosody.speed`，限制在 0.5–2.0 |
| `outputFormat` | `format`，支持 mp3、wav、opus |
| 配置 `volume` | `prosody.volume`（dB），为 0 时不发送 |
| 配置 `temperature`、`topP` | `temperature`、`top_p`，留空不发送；s3-pro 系列不生效 |
| 配置 `pronunciations` | 内联 `pronunciation_dictionary` |
| `providerOptions["fish-audio"]` | 原样并入请求体，例如 `normalize`、`chunk_length` |

## 情绪标签

模型可以在 `<voice>` 文本中插入 Fish Audio 方括号标签，控制情绪、语气、音效与停顿，标签本身不会被读出：

```
<voice>[excited] 猜猜怎么了？[whispering] 这是个秘密。[break] [laughing] 哈哈，开玩笑的。</voice>
```

- 情绪：自由描述，放在句首，如 `[excited]`、`[sad]`、`[warm and happy]`
- 语气与音效：任意位置，如 `[whispering]`、`[shouting]`、`[emphasis]`、`[laughing]`、`[sighing]`
- 停顿：`[break]` 短停顿，`[long-break]` 长停顿
- 局部语气：用成对标签包住几个字，只改变这几个字，如 `<whisper>你先走吧。</whisper>`。可用 `whisper`、`emphasis`、`soft`、`fast`、`slow`、`stress`、`forceful`；仅 s3-pro 系列与 drama-3 识别，其他模型只读出其中文字

「情绪标签提示」开启（默认）时，插件把这些用法写进 `<voice>` 元素的提示，模型才会主动使用。`@speak` 指向其他语音提供方时关闭此项，否则标签会被原样读出。「说」命令中手写标签同样生效。

合成失败时，`<voice>` 回退为文字发送，「说」返回失败原因：401 为 API Key 无效，402 为余额不足，429 为并发超限。

## 配置

| 配置 | 默认值 | 说明 |
| --- | --- | --- |
| `apiKey` | 空 | Fish Audio API Key；未填写时不注册语音模型 |
| `models` | `['s3-pro']` | 注册的模型：s3-pro、s3-pro-free、s2.1-pro、s2.1-pro-free、s2-pro、drama-3 |
| `voices` | `[]` | 音色名称与 Reference ID，第一项为默认 |
| `tagsPrompt` | `true` | 在 `<voice>` 提示中说明方括号标签 |
| `volume` | `0` | 音量增减（dB） |
| `temperature` | 空 | 表现力，0–1 |
| `topP` | 空 | 多样性，0–1 |
| `pronunciations` | `[]` | 发音词典：原文、读法、类型（音素 / 替换文本）、区分大小写 |
| `format` | `mp3` | 默认音频格式 |
| `latency` | `balanced` | normal、balanced、low（免费模型不支持 low） |
| `baseURL` | `https://api.fish.audio` | API 地址 |
| `timeout` | `60` | 单次合成超时（秒） |

## License

MIT
