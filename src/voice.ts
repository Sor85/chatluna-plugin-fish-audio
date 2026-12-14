import type { Context } from 'cordis'
import type { VoiceChildSpec, VoiceExtension, VoiceRequest } from '@chatluna/chat-voice'
import { SCOPED_DESCRIPTIONS, SCOPED_TAG, SCOPED_TAGS, type ScopedTag } from './tags'

/** Every model the plugin offers reads square-bracket cues; s1's parenthesized set is not offered. */
export const TAGS_PROMPT = [
  'Fish Audio reads square-bracket cues inside <voice> text; they shape the delivery and are not spoken.',
  '- Emotion, free-form and short, at the start of the sentence it colors: [excited], [sad], [nervous], [warm and happy].',
  '- Tone and sounds, anywhere: [whispering], [shouting], [soft tone], [emphasis] right before a stressed word, [laughing], [sighing], [clear throat]. Follow a sound with matching words, such as [laughing] Ha ha.',
  '- Pauses: [break] for a short one, [long-break] for a long one.',
  'Use at most three cues per sentence, and only where the delivery changes.',
  'Example: <voice>[excited] Guess what? <whisper>It is a secret.</whisper> [break] [laughing] Ha ha, just kidding.</voice>'
].join('\n')

const CHILDREN = Object.fromEntries(
  SCOPED_TAGS.map((tag) => [tag, { description: SCOPED_DESCRIPTIONS[tag], shape: 'paired' } satisfies VoiceChildSpec])
)

/** The host's plain text drops the paired tags; they go back in so Fish hears them. */
export function scopedTextOf(children: VoiceRequest['children']): string {
  let out = ''
  for (const child of children) {
    if (child.type === 'text') out += String(child.attrs['content'] ?? '')
    else if (SCOPED_TAGS.includes(child.type as ScopedTag)) {
      const inner = scopedTextOf(child.children)
      out += inner.trim() ? `<${child.type}>${inner}</${child.type}>` : inner
    } else out += scopedTextOf(child.children)
  }
  return out
}

/** Only restores the tags; any other handler's rewrite of the text wins. */
export const tagsExtension: VoiceExtension = {
  name: 'fish-audio-tags',
  prompt: TAGS_PROMPT,
  children: CHILDREN,
  handler: (request, next) => {
    const scoped = scopedTextOf(request.children)
    const plain = scoped.replace(SCOPED_TAG, '')
    return next(scoped !== plain && request.text === plain ? { ...request, text: scoped } : request)
  }
}

export function apply(ctx: Context) {
  ctx.inject(['voice'], (ctx) => {
    ctx.voice.extend(tagsExtension)
  })
}
