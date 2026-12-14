import { Context } from 'cordis'
import Http from '@cordisjs/plugin-http'
import AIService from '@chatluna/ai-runtime'
import type { VoiceExtension, VoiceRequest } from '@chatluna/chat-voice'
import { afterEach, describe, expect, it } from 'vitest'
import * as plugin from '../src'
import { TAGS_PROMPT } from '../src/voice'

const running: Context[] = []
afterEach(async () => { await Promise.all(running.splice(0).map((ctx) => ctx.fiber.dispose())) })

async function host(tagsPrompt?: boolean) {
  const ctx = new Context()
  running.push(ctx)
  await ctx.plugin(Http)
  await ctx.plugin(AIService, {})
  const extensions: VoiceExtension[] = []
  ctx.provide('voice')
  ctx.set('voice', {
    extend: (extension: VoiceExtension) => extensions.push(extension)
  })
  await ctx.plugin(plugin, plugin.Config({ apiKey: 'key', ...(tagsPrompt === undefined ? {} : { tagsPrompt }) }))
  return { extensions }
}

describe('<voice> 情绪标签提示', () => {
  it('默认向 <voice> 提示注入方括号标签说明，请求原样传给下一个处理器', async () => {
    const { extensions } = await host()
    expect(extensions).toHaveLength(1)
    const [extension] = extensions
    expect(extension.prompt).toBe(TAGS_PROMPT)
    for (const tag of ['[excited]', '[laughing]', '[whispering]', '[break]', '[long-break]']) expect(TAGS_PROMPT).toContain(tag)
    const request = { text: '[excited] 你好' } as VoiceRequest
    const passed: VoiceRequest[] = []
    await extension.handler(request, async (next) => { passed.push(next!); return [] })
    expect(passed).toEqual([request])
  })

  it('关闭后不注册扩展', async () => {
    expect((await host(false)).extensions).toEqual([])
  })
})
