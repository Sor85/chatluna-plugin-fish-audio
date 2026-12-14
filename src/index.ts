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
  ctx.ai.provide(PROVIDER_ID, fishProvider(config, httpFetch(ctx.http)))
  if (config.tagsPrompt) ctx.plugin(voice)
}
