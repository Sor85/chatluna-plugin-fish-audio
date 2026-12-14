import type { Context } from 'cordis'
import { httpFetch } from '@chatluna/utils'
import type {} from '@chatluna/ai-runtime'
import type {} from '@cordisjs/plugin-http'
import { Config } from './config'
import { fishProvider, PROVIDER_ID } from './speech'
import * as voice from './voice'

export const name = 'chatluna-fish-audio'
export { Config }
export const inject = ['http', 'ai']

export function apply(ctx: Context, config: Config) {
  // 插件市场以空配置创建插件，密钥不能是必填项；未填写时插件加载但不提供模型。
  if (!config.apiKey.trim()) {
    ctx.logger.warn('未填写 API Key，Fish Audio 语音模型未注册')
    return
  }
  ctx.ai.provide(PROVIDER_ID, fishProvider(config, httpFetch(ctx.http)))
  if (config.tagsPrompt) ctx.plugin(voice)
}
