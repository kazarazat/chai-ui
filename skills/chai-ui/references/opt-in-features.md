# Composer's opt-in features

The Composer props for these are in [components.md](components.md). Create
speech, Create music, Create world and voice input have no default model:
ask the builder which model to use, and never pick one for them.

## Create speech and Create music

Opt-in, and Chai suggests no models. Pass your own with `voices` (speech) or `genres` (music) and route them with
`useComposer({ engineByKind: { audio } })`. No music model on Fal takes genre
as an input, so genres go into the prompt. For a Fal model whose schema takes
the words as `text`, set `falInput: { prompt: "text" }` and pass your models to
`createFalEngine({ models })`.

## Create code

On by default. It returns text, so `useComposer` sends it
to the text engine (`ChaiProvider`'s reasoning engine, or `textEngine`), and
the Model menu offers `SUGGESTED_CODE_MODELS` with auto-select. On Auto
(no language picked), the prompt gets `AUTO_CODE_LANGUAGE_INSTRUCTION`: use
the language the request names, or the one that suits the task best. A
picked language is written in instead. Never pick a language for the person.

## Create world

Chai suggests no world models. Fal hosts some (for example
`robbyant/lingbot-world-2` and `minimax/h3-max/director/start-session`),
but they run as live WebRTC sessions, not as one request with one result,
so Chai's Fal engine can't run them. Pass your own `models` (with
`frameRates`) and route worlds to your own engine with
`useComposer({ engineByKind: { world } })`; `character` and `frameRate`
reach its `generate()`. Show the world in your own viewer.

## Voice input

Chai records (WebM in Chrome and Firefox, MP4 in Safari),
shows a waveform and a stop button, and hides submit until the transcript
is in the prompt. Fal speech-to-text ids include `fal-ai/wizper`,
`fal-ai/elevenlabs/speech-to-text/scribe-v2`, `fal-ai/cohere-transcribe`
and `fal-ai/speech-to-text/turbo`.
The builder chooses; never pick one for them.

