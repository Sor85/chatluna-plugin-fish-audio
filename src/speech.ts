import { type ModelInfo, ProtocolError, type Provider, type SpeakCall, type SpeakCaps, type SpeakModel, type SpeakResult, SPEC_VERSION, UnsupportedError } from '@chatluna/ai'
import { httpError } from '@chatluna/provider-aisdk'
import { ModelId, ProviderId } from '@chatluna/symbol'
import { assignDefined, isRecord } from '@chatluna/utils/object'
import type { Config, FishFormat } from './config'
import { SCOPED_TAG } from './tags'

export const PROVIDER_ID = ProviderId('fish-audio')

const FORMATS: Record<FishFormat, string> = { mp3: 'audio/mpeg', wav: 'audio/wav', opus: 'audio/ogg' }
const REFERENCE_ID = /^[0-9a-f]{32}$/
/** Models that read the paired tags; the others would speak them, so they get the enclosed words only. */
const SCOPED_MODELS: ReadonlySet<string> = new Set(['s3-pro', 's3-pro-free', 'drama-3'])

export function fishProvider(config: Config, fetch: typeof globalThis.fetch): Provider {
  const models: ModelInfo[] = config.models.map((model) => ({ id: ModelId(model), capabilities: ['speak'] }))
  return {
    id: PROVIDER_ID,
    name: 'Fish Audio',
    declared: true,
    speak: (id) => new FishSpeakModel(id, config, fetch),
    list: async (modality) => modality === 'speak' ? models : []
  }
}

export class FishSpeakModel implements SpeakModel {
  readonly spec = SPEC_VERSION
  readonly modality = 'speak'
  readonly provider = PROVIDER_ID
  readonly timeout: number

  constructor(readonly id: ModelId, private config: Config, private fetch: typeof globalThis.fetch) {
    this.timeout = config.timeout
  }

  caps(): SpeakCaps {
    return { voice: true, voices: this.config.voices.map((voice) => voice.name), speed: true }
  }

  async speak({ params, signal }: SpeakCall): Promise<SpeakResult> {
    const format = formatOf(params.outputFormat ?? this.config.format)
    const body = {
      ...assignDefined(
        {
          text: this.textOf(params.text, params.instructions),
          format,
          latency: this.config.latency
        },
        {
          reference_id: this.referenceOf(params.voice),
          prosody: this.prosodyOf(params.speed),
          temperature: this.config.temperature,
          top_p: this.config.topP,
          pronunciation_dictionary: this.dictionaryOf()
        }
      ),
      ...fishOptionsOf(params.providerOptions)
    }
    const url = `${this.config.baseURL.replace(/\/+$/, '')}/v1/tts`
    const response = await this.fetch(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${this.config.apiKey}`, 'content-type': 'application/json', model: this.id },
      body: JSON.stringify(body),
      signal
    })
    if (!response.ok) {
      throw httpError({
        message: response.statusText,
        url,
        statusCode: response.status,
        responseBody: await response.text(),
        responseHeaders: Object.fromEntries(response.headers)
      })
    }
    const audio = Buffer.from(await response.arrayBuffer())
    if (!audio.length) throw new ProtocolError({ message: 'Fish Audio returned no audio; the text may have nothing to speak' })
    return { audio: { type: 'file', mediaType: FORMATS[format], data: { type: 'data', data: audio.toString('base64') } } }
  }

  private textOf(text: string, instructions: string | undefined) {
    const spoken = SCOPED_MODELS.has(this.id) ? text : text.replace(SCOPED_TAG, '')
    return instructions ? `[${instructions}] ${spoken}` : spoken
  }

  private prosodyOf(speed: number | undefined) {
    const { volume } = this.config
    if (!speed && !volume) return undefined
    return assignDefined({}, { speed: speed ? Math.min(2, Math.max(0.5, speed)) : undefined, volume: volume || undefined })
  }

  private dictionaryOf() {
    const { pronunciations } = this.config
    if (!pronunciations.length) return undefined
    const items = pronunciations.map(({ key, value, type, caseSensitive }) => ({ key, value, type, case_sensitive: caseSensitive }))
    return [{ items }]
  }

  /** A listed name maps to its reference id, a bare id passes through, and no voice takes the first listed one. */
  private referenceOf(voice: string | undefined) {
    const { voices } = this.config
    if (!voice) return voices[0]?.referenceId
    const listed = voices.find((item) => item.name === voice)
    if (listed) return listed.referenceId
    if (REFERENCE_ID.test(voice)) return voice
    throw new UnsupportedError({ message: `Fish Audio voice "${voice}" is not configured; use a listed name or a 32-character reference id` })
  }
}

function formatOf(format: string): FishFormat {
  const normalized = format.trim().toLowerCase()
  if (normalized === 'mp3' || normalized === 'wav' || normalized === 'opus') return normalized
  if (normalized === 'ogg') return 'opus'
  throw new UnsupportedError({ message: `Fish Audio cannot output "${format}"; use mp3, wav or opus` })
}

/** Operators tune Fish-only request fields under providerOptions["fish-audio"]; they override the plugin's own. */
function fishOptionsOf(options: SpeakCall['params']['providerOptions']) {
  const fish = options?.['fish-audio']
  return isRecord(fish) ? fish : {}
}
