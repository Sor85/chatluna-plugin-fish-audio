import { Schema } from '@chatluna/schema'

export const MODELS = ['s3-pro', 's3-pro-free', 's2.1-pro', 's2.1-pro-free', 's2-pro', 'drama-3'] as const
export type FishModel = (typeof MODELS)[number]
export type FishFormat = 'mp3' | 'wav' | 'opus'

export interface FishVoice {
  name: string
  referenceId: string
}

export interface Config {
  apiKey: string
  models: FishModel[]
  voices: FishVoice[]
  tagsPrompt: boolean
  format: FishFormat
  latency: 'normal' | 'balanced' | 'low'
  baseURL: string
  timeout: number
}

export const Config: Schema<Config> = Schema.intersect([
  Schema.object({
    apiKey: Schema.string().role('secret').required().label('API Key')
      .description('Fish Audio 控制台「API Keys」页面生成的密钥。')
  }).description('连接'),
  Schema.object({
    models: Schema.array(Schema.union(MODELS.map((model) => Schema.const(model)))).role('checkbox')
      .default(['s3-pro']).label('语音模型')
      .description('注册为 ChatLuna 语音模型的 Fish Audio 模型，地址为 `fish-audio:<模型>`。未单独设置 @speak 时，ChatLuna 使用第一个可用的语音模型。'),
    voices: Schema.array(Schema.object({
      name: Schema.string().required().label('名称').description('在 ChatLuna 中使用的音色名称。'),
      referenceId: Schema.string().pattern(/^[0-9a-f]{32}$/).required().label('Reference ID')
        .description('Fish Audio 音色页面地址中的 32 位模型 ID。')
    })).role('table').default([]).label('音色')
      .description('第一项为默认音色。<voice> 与「说」指定的音色名称按此表转换为 reference_id，也可直接写 32 位 ID；表为空且未指定音色时由 Fish Audio 选择音色。'),
    tagsPrompt: Schema.boolean().default(true).label('情绪标签提示')
      .description('在 <voice> 元素的提示中说明 Fish Audio 方括号标签（[excited]、[laughing]、[whispering]、[break] 等），模型可在语音文本中控制情绪、语气、音效与停顿。@speak 指向其他语音提供方时关闭，否则标签会被读出。')
  }).description('语音'),
  Schema.object({
    format: Schema.union([
      Schema.const('mp3').description('MP3'),
      Schema.const('wav').description('WAV'),
      Schema.const('opus').description('Ogg Opus')
    ]).default('mp3').label('音频格式')
      .description('未指定输出格式时请求的格式。语音消息由 ChatLuna 按平台转码。'),
    latency: Schema.union([
      Schema.const('normal').description('normal：质量优先'),
      Schema.const('balanced').description('balanced：均衡'),
      Schema.const('low').description('low：延迟优先，免费模型不支持')
    ]).default('balanced').label('延迟模式')
  }).description('输出').collapse(),
  Schema.object({
    baseURL: Schema.string().role('link').default('https://api.fish.audio').label('API 地址'),
    timeout: Schema.number().min(5).max(600).step(1).default(60).label('超时（秒）')
      .description('单次合成请求的总时长上限。')
  }).description('高级').collapse()
])
