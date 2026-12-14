import { Context } from 'cordis'
import Http from '@cordisjs/plugin-http'
import AIService from '@chatluna/ai-runtime'
import type { VoiceExtension, VoiceRequest } from '@chatluna/chat-voice'
import { afterEach, describe, expect, it } from 'vitest'
import * as plugin from '../src'
import { scopedTextOf, TAGS_PROMPT } from '../src/voice'
import { SCOPED_TAGS } from '../src/tags'

const text = (content: string) => ({ type: 'text', attrs: { content }, children: [] })
const el = (type: string, ...children: ReturnType<typeof text>[]) => ({ type, attrs: {}, children })
const requestOf = (children: unknown[], plain: string) => ({ text: plain, children, attrs: {} }) as unknown as VoiceRequest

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
    const request = requestOf([text('[excited] 你好')], '[excited] 你好')
    const passed: VoiceRequest[] = []
    await extension.handler(request, async (next) => { passed.push(next!); return [] })
    expect(passed).toEqual([request])
  })

  it('声明成对子标签，并把宿主剥掉的标签还原进文本', async () => {
    const [extension] = (await host()).extensions
    expect(Object.keys(extension.children!)).toEqual([...SCOPED_TAGS])
    const children = [text('我没事。'), el('whisper', text('你先走吧。')), el('sigh'), el('unknown', text('嗯'))]
    expect(scopedTextOf(children as never)).toBe('我没事。<whisper>你先走吧。</whisper>嗯')
    const passed: VoiceRequest[] = []
    const next = async (request?: VoiceRequest) => { passed.push(request!); return [] }
    await extension.handler(requestOf(children, '我没事。你先走吧。嗯'), next)
    expect(passed[0].text).toBe('我没事。<whisper>你先走吧。</whisper>嗯')
    // 前一个处理器已改写文本时不覆盖；空标签不还原
    await extension.handler(requestOf(children, '改写过的文本'), next)
    expect(passed[1].text).toBe('改写过的文本')
    expect(scopedTextOf([el('whisper', text('  '))] as never)).toBe('  ')
  })

  it('关闭后不注册扩展', async () => {
    expect((await host(false)).extensions).toEqual([])
  })
})
