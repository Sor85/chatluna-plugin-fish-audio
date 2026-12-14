/** Fish Audio's paired tags; each changes how only the enclosed words are said. */
export const SCOPED_TAGS = ['whisper', 'emphasis', 'soft', 'fast', 'slow', 'stress', 'forceful'] as const
export type ScopedTag = (typeof SCOPED_TAGS)[number]
/** Matches the tags themselves, not the words they enclose. */
export const SCOPED_TAG = new RegExp(`</?(?:${SCOPED_TAGS.join('|')})>`, 'g')

export const SCOPED_DESCRIPTIONS: Record<ScopedTag, string> = {
  whisper: 'Whisper the enclosed words.',
  emphasis: 'Emphasize the enclosed words.',
  soft: 'Say the enclosed words softly.',
  fast: 'Say the enclosed words faster.',
  slow: 'Say the enclosed words slower.',
  stress: 'Put stress on the enclosed words.',
  forceful: 'Say the enclosed words forcefully.'
}
