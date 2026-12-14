import { Schema } from '@chatluna/schema'

export const MODELS = ['s3-pro', 's3-pro-free', 's2.1-pro', 's2.1-pro-free', 's2-pro', 'drama-3'] as const
export type FishModel = (typeof MODELS)[number]
export type FishFormat = 'mp3' | 'wav' | 'opus'

export interface FishVoice {
  name: string
  referenceId: string
}

export interface FishPronunciation {
  key: string
  value: string
  type: 'phoneme' | 'alias'
  caseSensitive: boolean
}

export interface Config {
  apiKey: string
  models: FishModel[]
  voices: FishVoice[]
  tagsPrompt: boolean
  volume: number
  temperature?: number
  topP?: number
  pronunciations: FishPronunciation[]
  format: FishFormat
  latency: 'normal' | 'balanced' | 'low'
  baseURL: string
  timeout: number
}

export const Config: Schema<Config> = Schema.intersect([
  Schema.object({
    apiKey: Schema.string().role('secret').default('').label('API Key')
      .description('Fish Audio 控制台「API Keys」页面生成的密钥。未填写时不注册语音模型。')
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
      .description('在 <voice> 元素的提示中说明 Fish Audio 方括号标签（[excited]、[laughing]、[break] 等）与 <whisper>、<emphasis> 等成对标签，模型可在语音文本中控制情绪、语气、音效、停顿与局部语气。成对标签仅 s3-pro 系列与 drama-3 识别，其他模型只读出其中文字。@speak 指向其他语音提供方时关闭，否则标签会被读出。')
  }).description('语音'),
  Schema.object({
    volume: Schema.number().step(1).default(0).label('音量（dB）')
      .description('在原始响度上增减的分贝数，正数更响，负数更轻。'),
    temperature: Schema.number().min(0).max(1).step(0.05).label('表现力（temperature）')
      .description('越高越富于变化，越低越稳定；留空使用 Fish Audio 默认值 0.7。s3-pro 系列由服务端固定采样，此项不生效。'),
    topP: Schema.number().min(0).max(1).step(0.05).label('多样性（top_p）')
      .description('核采样阈值；留空使用 Fish Audio 默认值 0.7。s3-pro 系列不生效。'),
    pronunciations: Schema.array(Schema.object({
      key: Schema.string().required().label('原文').description('文本中要匹配的字词，按子串匹配。'),
      value: Schema.string().required().label('读法'),
      type: Schema.union([
        Schema.const('phoneme').description('音素'),
        Schema.const('alias').description('替换文本')
      ]).default('phoneme').label('类型'),
      caseSensitive: Schema.boolean().default(false).label('区分大小写')
    })).role('table').default([]).label('发音词典')
      .description('固定人名、术语等的读法，每次合成随请求发送。音素：中文写带声调数字的拼音，如 `chong2`；英文写 CMU Arpabet，如「SQL」写 `EH1 S K Y UW1 EH1 L`。替换文本：把原文换成另一段文字朗读，如「km/h」读作「千米每小时」，此时原文不能含括号与方括号。')
  }).description('表现').collapse(),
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
