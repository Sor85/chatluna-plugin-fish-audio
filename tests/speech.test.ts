import { Context } from 'cordis'
import Http from '@cordisjs/plugin-http'
import AIService from '@chatluna/ai-runtime'
import { ModelError, type SpeakParams } from '@chatluna/ai'
import { ProviderId } from '@chatluna/symbol'
import { afterEach, describe, expect, it } from 'vitest'
import * as plugin from '../src'
import type { Config } from '../src/config'

const VOICE = '0123456789abcdef0123456789abcdef'
const OTHER = 'fedcba9876543210fedcba9876543210'
const MP3 = Buffer.from('ID3fake-mp3')

interface Request { url: string; headers: Headers; body: Record<string, unknown> }

const running: Context[] = []
afterEach(async () => { await Promise.all(running.splice(0).map((ctx) => ctx.fiber.dispose())) })

async function host(overrides: Partial<Config> = {}, respond = () => new Response(new Uint8Array(MP3))) {
  const ctx = new Context()
  running.push(ctx)
  await ctx.plugin(Http)
  await ctx.plugin(AIService, {})
  const requests: Request[] = []
  ctx.on('http/fetch', async (url, init) => {
    requests.push({ url: String(url), headers: new Headers(init?.headers), body: JSON.parse(String(init?.body)) })
    return respond()
  })
  const fiber = ctx.plugin(plugin, plugin.Config({ apiKey: 'key', voices: [{ name: '宁宁', referenceId: VOICE }], ...overrides }))
  await fiber
  const speak = async (params: SpeakParams, model = 's3-pro') => (await ctx.ai.speak(`fish-audio:${model}`).bind()).call(params)
  return { ctx, fiber, requests, speak }
}

const failing = (status: number, message: string) => () => Response.json({ status, message }, { status })

describe('Fish Audio 语音模型', () => {
  it('注册为语音提供方，只列出所选模型并声明音色', async () => {
    const { ctx } = await host({ models: ['s3-pro', 's3-pro-free'] })
    expect((await ctx.ai.models(ProviderId('fish-audio'), 'speak')).map(({ id }) => id)).toEqual(['s3-pro', 's3-pro-free'])
    expect(await ctx.ai.models(ProviderId('fish-audio'), 'chat')).toEqual([])
    expect((await ctx.ai.speak('fish-audio:s3-pro').bind()).caps.voices).toEqual(['宁宁'])
  })

  it('请求 /v1/tts：模型放在请求头，默认使用第一个音色，返回 data 音频', async () => {
    const { requests, speak } = await host()
    const { audio } = await speak({ text: '早上好' }, 's3-pro-free')
    expect(requests).toHaveLength(1)
    const [request] = requests
    expect(request.url).toBe('https://api.fish.audio/v1/tts')
    expect(request.headers.get('authorization')).toBe('Bearer key')
    expect(request.headers.get('model')).toBe('s3-pro-free')
    expect(request.body).toEqual({ text: '早上好', format: 'mp3', latency: 'balanced', reference_id: VOICE })
    expect(audio).toEqual({ type: 'file', mediaType: 'audio/mpeg', data: { type: 'data', data: MP3.toString('base64') } })
  })

  it('音色名称转为 reference_id，32 位 ID 原样使用，未配置的名称报错且不请求', async () => {
    const { requests, speak } = await host()
    await speak({ text: 'a', voice: '宁宁' })
    await speak({ text: 'b', voice: OTHER })
    expect(requests.map((request) => request.body['reference_id'])).toEqual([VOICE, OTHER])
    await expect(speak({ text: 'c', voice: 'alloy' })).rejects.toSatisfy((error) => ModelError.is(error, 'UNSUPPORTED'))
    expect(requests).toHaveLength(2)
  })

  it('无音色配置时不发送 reference_id', async () => {
    const { requests, speak } = await host({ voices: [] })
    await speak({ text: 'a' })
    expect(requests[0].body).not.toHaveProperty('reference_id')
  })

  it('朗读方式写成方括号情绪标签，语速限制在 0.5–2，格式可覆盖', async () => {
    const { requests, speak } = await host({ format: 'wav', latency: 'low', baseURL: 'https://proxy.example/fish/' })
    const { audio } = await speak({ text: '晚安', instructions: 'softly, a little sleepy', speed: 3 })
    expect(requests[0].url).toBe('https://proxy.example/fish/v1/tts')
    expect(requests[0].body).toMatchObject({ text: '[softly, a little sleepy] 晚安', format: 'wav', latency: 'low', prosody: { speed: 2 } })
    expect(audio.mediaType).toBe('audio/wav')
    await speak({ text: 'x', speed: 0.1, outputFormat: 'OGG' })
    expect(requests[1].body).toMatchObject({ format: 'opus', prosody: { speed: 0.5 } })
    await expect(speak({ text: 'y', outputFormat: 'flac' })).rejects.toSatisfy((error) => ModelError.is(error, 'UNSUPPORTED'))
  })

  it('默认不发送采样参数、音量与发音词典', async () => {
    const { requests, speak } = await host()
    await speak({ text: 'a' })
    for (const field of ['temperature', 'top_p', 'prosody', 'pronunciation_dictionary']) expect(requests[0].body).not.toHaveProperty(field)
  })

  it('音量并入 prosody，采样参数与发音词典映射到请求体', async () => {
    const { requests, speak } = await host({
      volume: -3,
      temperature: 0.9,
      topP: 0.5,
      pronunciations: [
        { key: '重', value: 'chong2', type: 'phoneme', caseSensitive: false },
        { key: 'km/h', value: '千米每小时', type: 'alias', caseSensitive: true }
      ]
    })
    await speak({ text: 'a' })
    await speak({ text: 'b', speed: 1.5 })
    expect(requests[0].body).toMatchObject({
      prosody: { volume: -3 },
      temperature: 0.9,
      top_p: 0.5,
      pronunciation_dictionary: [{ items: [
        { key: '重', value: 'chong2', type: 'phoneme', case_sensitive: false },
        { key: 'km/h', value: '千米每小时', type: 'alias', case_sensitive: true }
      ] }]
    })
    expect(requests[1].body['prosody']).toEqual({ speed: 1.5, volume: -3 })
  })

  it('成对标签只发给识别它的模型，其他模型保留其中文字', async () => {
    const { requests, speak } = await host({ models: ['s3-pro', 'drama-3', 's2.1-pro'] })
    const text = '我没事。<whisper>你先走吧。</whisper>'
    await speak({ text }, 's3-pro')
    await speak({ text }, 'drama-3')
    await speak({ text, instructions: 'sad' }, 's2.1-pro')
    expect(requests.map((request) => request.body['text'])).toEqual([text, text, '[sad] 我没事。你先走吧。'])
  })

  it('providerOptions["fish-audio"] 透传并覆盖插件字段', async () => {
    const { requests, speak } = await host()
    await speak({ text: 'a', providerOptions: { 'fish-audio': { normalize: false, latency: 'normal' }, other: {} } })
    expect(requests[0].body).toMatchObject({ normalize: false, latency: 'normal' })
    expect(requests[0].body).not.toHaveProperty('other')
  })

  it.each([
    [401, 'AUTH'],
    [402, 'QUOTA_EXHAUSTED']
  ] as const)('HTTP %i 归类为 %s 并带上 Fish Audio 的错误信息', async (status, code) => {
    const { speak } = await host({}, failing(status, 'Fish says no'))
    await expect(speak({ text: 'a' })).rejects.toSatisfy((error) =>
      ModelError.is(error, code) && error.failure.providerStatus === status && error.message.includes('Fish says no'))
  })

  it('空音频视为协议错误', async () => {
    const { speak } = await host({}, () => new Response(new Uint8Array()))
    await expect(speak({ text: '。' })).rejects.toSatisfy((error) => ModelError.is(error, 'PROTOCOL'))
  })

  it('未填写 API Key 时插件照常加载，但不注册提供方', async () => {
    const ctx = new Context()
    running.push(ctx)
    await ctx.plugin(Http)
    await ctx.plugin(AIService, {})
    await ctx.plugin(plugin, plugin.Config({}))
    expect(ctx.ai.providers().some(({ id }) => id === 'fish-audio')).toBe(false)
  })

  it('插件卸载时注销提供方', async () => {
    const { ctx, fiber } = await host()
    expect(ctx.ai.providers().some(({ id }) => id === 'fish-audio')).toBe(true)
    await fiber.dispose()
    expect(ctx.ai.providers().some(({ id }) => id === 'fish-audio')).toBe(false)
  })
})
