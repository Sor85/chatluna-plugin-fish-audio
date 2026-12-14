# Agent Note: Fish Audio as a speech model provider

Status: implemented

## Problem

The bot needs to send voice messages in Fish Audio voices. ChatLuna v2 already ships the `<voice>` element (`@chatluna/chat-voice`), the 说 command (`@chatluna/chat-tts`), the `chat/before-speak` hooks and platform voice transcoding, all of which call the `@speak` model through `ctx.speak`.

## Decision

- The plugin only registers the `fish-audio` provider (`fishProvider` in `src/speech.ts`) implementing `SpeakModel`; the model id is Fish's `model` header. Delivery, transcoding, the rich-message switch and hooks are the host's.
- Voices are configured as name → reference_id with the first as default; `caps.voices` exposes the names, and an unknown name fails instead of silently using the default voice.
- `instructions` become a bracketed emotion tag, `speed` is clamped to 0.5–2.0, and `providerOptions["fish-audio"]` is merged into the request body.
- Bracket tags in the text reach Fish unchanged; with `tagsPrompt` (on by default) `src/voice.ts` registers a pass-through `ctx.voice.extend` that only adds the tag usage to the `<voice>` prompt, since the model would not know to write them otherwise.
- Paired tags (`<whisper>` and others) are declared as extension `children`; the handler restores them into the text from the child nodes, and `speech.ts` strips them for models that do not read them.
- Volume, `temperature`, `top_p` and an inline pronunciation dictionary are plugin settings, unset by default so existing requests do not change.
- HTTP failures reuse `httpError` from `@chatluna/provider-aisdk`; the runtime enforces `model.timeout`.

## Alternatives considered

- Toggling the tag prompt by the model `@speak` actually resolves to: the prompt renders synchronously, role resolution is async and route edits emit no event, so a cache would go stale; a config switch is used instead.

- A `ctx.voice.handler`: covers only `<voice>`; the 说 command and `chat/before-speak` hooks bypass it, and transcoding would be ours.
- A dedicated model tool: duplicates `<voice>` and bypasses the rich-message switch and censor hooks.
- Fish's SDK or msgpack: JSON covers the needed fields; inline reference-audio cloning is out of scope.

## Consequences

- The host must load chat-voice or chat-tts plus transform; with several speech providers, route `@speak` to `fish-audio:<model>`.
- The s1 model is not offered; its parenthesised emotion tags differ from the bracket syntax.
