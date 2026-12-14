import type { Context } from 'cordis'
import type { VoiceExtension } from '@chatluna/chat-voice'

/** Every model the plugin offers reads square-bracket cues; s1's parenthesized set is not offered. */
export const TAGS_PROMPT = [
  'Fish Audio reads square-bracket cues inside <voice> text; they shape the delivery and are not spoken.',
  '- Emotion, free-form and short, at the start of the sentence it colors: [excited], [sad], [nervous], [warm and happy].',
  '- Tone and sounds, anywhere: [whispering], [shouting], [soft tone], [emphasis] right before a stressed word, [laughing], [sighing], [clear throat]. Follow a sound with matching words, such as [laughing] Ha ha.',
  '- Pauses: [break] for a short one, [long-break] for a long one.',
  'Use at most three cues per sentence, and only where the delivery changes.',
  'Example: <voice>[excited] Guess what? [whispering] It is a secret. [break] [laughing] Ha ha, just kidding.</voice>'
].join('\n')

/** Passes every request on unchanged; it only joins the `<voice>` prompt so the model knows the cues exist. */
export const tagsExtension: VoiceExtension = {
  name: 'fish-audio-tags',
  prompt: TAGS_PROMPT,
  handler: (request, next) => next(request)
}

export function apply(ctx: Context) {
  ctx.inject(['voice'], (ctx) => {
    ctx.voice.extend(tagsExtension)
  })
}
