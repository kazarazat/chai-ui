# Components

Props and wiring for every Chai component. Names are React's; Vue and
Svelte differences are in [frameworks.md](frameworks.md). The full prop
list with JSDoc is in each package's types (`ComposerProps` and so on).

## `Composer`: the prompt bar

```ts
interface ComposerProps {
  value: string;                                   // required, controlled
  onChange: (value: string) => void;               // required
  onSubmit: (payload: ComposerSubmitPayload) => void; // required; retry re-fires it with the same payload
  placeholder?: string;
  attachments?: ComposerAttachment[];              // DroppedMedia & { id }
  onAttachmentsChange?: (next: ComposerAttachment[]) => void;
  onUnsupportedFile?: (fileName: string) => void;
  onAttachMenuSelect?: (action: "add-media" | "create-image" | "create-video" | "create-world" | "edit-image" | "create-speech" | "create-music") => void;
  attachMenuActions?: ComposerAttachMenuAction[];  // which + items show; default all except "create-world", "create-speech" and "create-music", which are opt-in
  regions?: EditRegion[];                          // edit mode only: colored region chips (see EditCard)
  onRegionsChange?: (next: EditRegion[]) => void;  // removing a chip removes its region
  useCase?: { kind: OutputKind; label: string; edit?: boolean; audio?: "speech" | "music" } | null; // the chip; OutputKind = MediaKind | "world"; aspect ratio only for image/video, not edits. CREATE_SPEECH_USE_CASE / CREATE_MUSIC_USE_CASE are { kind: "audio", audio }
  onClearUseCase?: () => void;
  defaultUseCase?: ComposerUseCase;                // used when no use case is picked; default TEXT_USE_CASE
  models?: ModelOption[];                          // optional: leave it out and the Model menu offers Chai's suggested Fal models for the use case (nothing picked: submit waits for a pick or auto-select; with no onModelChange there's no menu and the first one runs); pass [] for none. Labels are short names, no parentheses; each model's `aspectRatios` (e.g. ["1:1", "16:9"]) fills the Aspect ratio menu. Attachments don't change the list: with images attached, the Fal engine calls each model's `withImages` endpoint, and the picked ratio still applies
  modelId?: string | null;
  onModelChange?: (id: string | null) => void;    // null when auto-select turns on, until a submit routes. The Model menu shows only with this (onModelIdsChange for multi-select); the Aspect ratio menu only with onAspectRatioChange
  // Builder opt-ins, both off by default:
  multiSelectModels?: boolean;                     // pick several models; each gives its own result
  modelIds?: string[];                             // used instead of modelId when multi-select is on
  onModelIdsChange?: (ids: string[]) => void;
  multiSelectUseCases?: boolean;                   // advanced: Image and Video from one prompt, a Model menu each, a model needed in each before submit. Every other use case runs alone: in onAttachMenuSelect, setUseCases(prev => nextUseCases(prev, picked)). Show each run in its own ResultCard
  useCases?: ComposerUseCase[];                    // used instead of useCase when on
  onUseCasesChange?: (next: ComposerUseCase[]) => void;
  modelsByKind?: Partial<Record<OutputKind, ModelOption[]>>; // the Model menu's list per picked use case
  autoSelectModel?: boolean;                       // true = useComposer picks the model at submit (see "Auto-select" under useComposer)
  showAutoSelectToggle?: boolean;                  // lets the end user flip autoSelectModel
  onAutoSelectModelChange?: (value: boolean) => void;
  aspectRatios?: ParameterOption<string>[];        // optional: the menu comes from the selected models' `aspectRatios`; this only relabels or shortens it
  aspectRatio?: string | null;
  onAspectRatioChange?: (value: string) => void;
  onEnhance?: (value: string, field: "prompt" | "environment" | "character", mode?: GenerationUseCase) => void; // omit = no "optimize prompt" button; field = which box (world has two); mode = the use case on screen ("text-to-text" with none picked). Pass useComposer's `enhance` directly
  enhancing?: boolean;
  // Create world (opt-in: add "create-world" to attachMenuActions). With useCase { kind: "world" }, the prompt
  // becomes two fields: Environment (= value, required) and Character (optional, shows with onCharacterChange).
  character?: string;
  onCharacterChange?: (value: string) => void;
  frameRate?: number | null;                       // menu from the selected models' `frameRates`
  onFrameRateChange?: (value: number) => void;
  // Create speech and Create music (opt-in: add "create-speech" / "create-music" to attachMenuActions).
  speechVoice?: string | null;                     // Voice menu, once exactly one model is picked: that model's `voices` ({ value, label, group? }). Not voiceInput (dictation)
  onSpeechVoiceChange?: (value: string) => void;
  genres?: string[];                               // Genre menu, several at once: the genres every picked music model lists in `genres`
  onGenresChange?: (values: string[]) => void;
  // Create code (in the + menu by default; set CREATE_CODE_USE_CASE on the "create-code" pick).
  codeLanguage?: string | null;                    // Language menu: a `value` from codeLanguages, or null = Auto (reads "Language (auto)")
  onCodeLanguageChange?: (value: string | null) => void;
  codeLanguages?: { value: string; label: string }[]; // default DEFAULT_CODE_LANGUAGES (15)
  // Which way every menu in the bar opens (+, Model, Aspect ratio, Voice, Genre, Language, Frame rate):
  menuPlacement?: "auto" | "above" | "below";      // "above" for a bar docked to the bottom of the screen, "below" for one docked to the top. Default "auto": measured when a menu opens, below if it fits, else above if that fits, else toward the side with more room
  // Voice input (opt-in, no default model): a mic left of submit; the transcript is added to the prompt
  // (in a world, to the field the person was last in), never sent.
  voiceInput?: { model: string; maxSeconds?: number } | { transcribe: (audio: { src: string; kind: "audio"; mimeType: string }, options?: { signal?: AbortSignal }) => Promise<string>; maxSeconds?: number };
  // { model: "fal-ai/wizper" } = any Fal speech-to-text model, through your /api/chai/fal route (list it in allowedModels if set).
  // { transcribe } = any other provider. maxSeconds defaults to 60.
  submitError?: string | null;                     // app-owned; submit becomes retry + inline message
  submitting?: boolean;                            // request in flight
  onAbort?: () => void;                            // with submitting: submit becomes a stop button
  onEvent?: (event: ChaiEvent) => void;            // front-end analytics: one event per interaction, see analytics.md
  extraMenuItems?: { id: string; label: string; icon?: ReactNode; onSelect: () => void }[]; // your own + menu items, above the built-in ones
  contextChips?: { id: string; label: string; icon?: ReactNode; onRemove?: () => void }[];  // chips for context sent with the prompt, e.g. "This page"; removable with onRemove
  submitDisabled?: boolean;
  disabled?: boolean;
}

interface ComposerSubmitPayload {
  value: string;
  attachments: ComposerAttachment[];
  useCase: ComposerUseCase;          // picked, or defaultUseCase; the first with multiSelectUseCases
  modelId: string | null;            // the first picked model; null = engine default
  aspectRatio: string | null;
  selections: { useCase: ComposerUseCase; modelIds: string[]; models: ModelOption[] }[]; // one per use case; models = what auto-select picks from
  autoSelectModel: boolean;
  character?: string;                // world only: the Character field
  frameRate?: number | null;         // world only: the picked frame rate
  speechVoice?: string | null;       // speech only: the picked voice (the engine gets it as `voice`)
  genres?: string[];                 // music only: also written into the prompt as "Genre: …" (promptWithGenres)
  codeLanguage?: string | null;      // code only: the picked language's label, written into the prompt as "Language: …"; null = Auto (promptWithCodeLanguage)
}
```

Create code, Create speech, Create music, Create world and voice input
are in [opt-in-features.md](opt-in-features.md).

With no use case picked, a submit is a text request (`TEXT_USE_CASE`,
`{ kind: "text", label: "Text" }`): it gets a text reply. Set
`defaultUseCase` to change that, e.g. to image for an image app. The
default is never shown as a chip.

## `MediaAnalyzer`: media in, prompt out

Takes an image (up to 5), a video or an audio clip, one media kind at a
time, and turns it into a generation-ready prompt. The person picks the
analysis model and the prompt length. Most props are required:

```ts
interface MediaAnalyzerProps {
  attachments: MediaAnalyzerAttachment[];          // required, controlled
  onAttachmentsChange: (next: MediaAnalyzerAttachment[]) => void;
  modelId: string | null;
  onModelChange: (id: string | null) => void;      // null when auto-select turns on
  autoSelectModel: boolean;
  onAutoSelectModelChange: (next: boolean) => void;
  promptLength: MediaAnalysisPromptLength | null;  // "terse" | "concise" | "detailed"; null = "concise"
  onPromptLengthChange: (value: MediaAnalysisPromptLength) => void;
  promptLengthOptions: { value: MediaAnalysisPromptLength; label: string }[]; // pass MEDIA_ANALYSIS_PROMPT_LENGTHS
  onSubmit: (payload: MediaAnalyzerSubmitPayload) => void; // pass useMediaAnalyzer's submit
  models?: ModelOption[];                          // default: Chai's suggested OpenRouter models per kind
  modelsByKind?: Partial<Record<MediaKind, ModelOption[]>>;
  maxAttachmentsByKind?: Record<MediaKind, number>;
  onUnsupportedFile?: (fileName: string) => void;
  submitting?: boolean;
  submitError?: string | null;
  onAbort?: () => void;                            // with submitting: submit becomes stop
  disabled?: boolean;
  onEvent?: (event: ChaiEvent) => void;
}
```

`useMediaAnalyzer()` makes the model call. It uses `ChaiProvider`'s
reasoning engine (OpenRouter by default), so put a `ChaiProvider` around
it; without one it falls back to a mock that returns placeholder text.

```ts
const { submit, cancel, reset, analyzing, error, prompt } = useMediaAnalyzer({
  engine?: GenerationEngine,          // default: ChaiProvider's reasoning engine, then a mock
  model?: string,                     // when none is picked; default: the reasoning model for the media's kind
  onModelChange?: (id: string) => void, // auto-select: the routed analysis model
  routingPrompt?, onRoutingFallback?,
  onResult?: (prompt: string) => void,  // the finished prompt
  onError?: (message: string) => void,
});
```

It sends the media with the instruction for its kind and length
(`MEDIA_ANALYSIS_PROMPTS[kind][length]`) and returns the prompt, which
fills `prompt` as it streams. Call `reset()` when the media changes; a
late reply from an earlier submit is dropped.

**Analyze, then generate** (the usual reason to use it): copy the finished
prompt into a Composer's `value`, and the person edits it and generates.

```tsx
import { useState } from "react";
import {
  Composer, MediaAnalyzer, ResultCard, useComposer, useMediaAnalyzer, MEDIA_ANALYSIS_PROMPT_LENGTHS,
  type ComposerUseCase, type MediaAnalysisPromptLength, type MediaAnalyzerAttachment,
} from "@chai-ui/react";

const IMAGE: ComposerUseCase = { kind: "image", label: "Image" };

// Inside a ChaiProvider (in a parent component).
export function DescribeThenGenerate() {
  const [media, setMedia] = useState<MediaAnalyzerAttachment[]>([]);
  const [analysisModel, setAnalysisModel] = useState<string | null>(null);
  const [autoSelect, setAutoSelect] = useState(false);
  const [length, setLength] = useState<MediaAnalysisPromptLength | null>(null);
  const [value, setValue] = useState("");
  const [modelId, setModelId] = useState<string | null>(null);

  const analyzer = useMediaAnalyzer({ onResult: setValue });
  const { run, runs, submit, cancel } = useComposer();
  const results = runs.flatMap((r) => r.results);

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <MediaAnalyzer
        attachments={media}
        onAttachmentsChange={(next) => { setMedia(next); analyzer.reset(); }}
        modelId={analysisModel}
        onModelChange={setAnalysisModel}
        autoSelectModel={autoSelect}
        onAutoSelectModelChange={setAutoSelect}
        promptLength={length}
        onPromptLengthChange={setLength}
        promptLengthOptions={MEDIA_ANALYSIS_PROMPT_LENGTHS}
        onSubmit={analyzer.submit}
        submitting={analyzer.analyzing}
        submitError={analyzer.error}
        onAbort={analyzer.cancel}
      />
      <Composer
        value={value}
        onChange={setValue}
        defaultUseCase={IMAGE}
        modelId={modelId}
        onModelChange={setModelId}
        onSubmit={submit}
        onAbort={cancel}
      />
      {run && <ResultCard results={results} prompt={run.request.prompt} onAction={() => {}} />}
    </div>
  );
}
```


## `ResultCard`: one prompt's output

```ts
interface ResultCardProps {
  results: Result[];                  // one run's results; paginates when more than one
  prompt: string;                     // shown read-only on the flipped info side
  onAction: (action: string, result: Result) => void;
  // action: "like" | "dislike" | "retry" | "download" | "share" | "copy-prompt" | "copy-code" | one of your moreActions ids
  models?: ModelOption[];             // resolves modelId to a label
  getVote?: (result: Result) => "like" | "dislike" | null;  // votes are app state
  moreActions?: { id: string; label: string; icon?: ReactNode }[]; // omit = no ⋯ menu
  width?: number;                     // px, default 375
  textMaxHeight?: number;             // px, default 400; longer text results scroll inside the card
  disabled?: boolean;
  onEvent?: (event: ChaiEvent) => void; // front-end analytics, see analytics.md
}
```

Renders by `result.status` and `result.output.kind`:

- `queued` or `running`: a spinner.
- `running` with text output: streaming partial text with a caret.
- `done`: the image, video (custom player plus expand), audio or text.
- Text with fenced code (any text result, not only Create code): the
  explanation as text, and each block with a header (language name, Copy)
  and syntax colors from the `--chai-color-semantic-code-*` tokens once
  the block is complete. `parseReply` and `highlightCode` are exported.
- `error`: `error.message` in place.

The flip side shows each result's `evaluations` as chips: green if it
passed, red if it failed. They come from either or both of two places:

- Your backend: your route adds a top-level
  `evaluations: [{ id, label, passed }]` field to the JSON it returns (for
  a stream, as its own `data:` chunk). The built-in engines read it.
  `createChaiHandler` passes responses through unchanged and adds none.
- The opt-in judge: `useComposer({ judgeModel, judgeChecks, judgePrompt? })`.
  A model you name (no default) checks each text or image result on the
  reasoning engine, one tag per check, after your backend's. Video isn't
  judged. `judgeChecks: { id, label, criterion, kind?: "text" | "image" }[]`
  holds the app's own criteria. The default is `DEFAULT_EVALUATION_CHECKS`,
  one general "Matches prompt" check. The prompt is the exported
  `buildJudgePrompt`, which `judgePrompt` replaces. Ask the builder what
  counts as good in their app rather than inventing criteria.

The media fills the card. Like, dislike, retry and ⋯ float over its
bottom in a light pill, with details (ⓘ) on the right; download, share and
expand sit in a dark group at the top. With several results, the page dots
are the card's last row, in a bar with the page's model label on the left
(from `models`); under an image or video the media fades into a dark bar.
Paging slides between results (not for reduced motion).

Download, share and copy-prompt work on their own. Download saves a text
result as a file: a single code block as code in its language
(`code-<id>.py`), several blocks as Markdown, plain text as `.txt`. Retry should re-run
the same model call. There is no "use as input" action, by design.

## `EditCard`: precise image edits with marked regions

```tsx
const editImage = useCase?.edit ? (attachments.find((a) => a.kind === "image") ?? null) : null;
const { run, runs, submit, edit } = useComposer({ engine: createFalEngine({ outputKind: "image" }), editImage });

{edit && <EditCard {...edit} maxRegions={SUGGESTED_EDIT_MODELS[0].maxRegions} />}
<Composer
  useCase={useCase}                                  // set to EDIT_IMAGE_USE_CASE on the attach menu's "edit-image"
  // no models: edit mode offers SUGGESTED_EDIT_MODELS (Flux 3.1 Image first, regions as boxes); any edit model works
  regions={edit?.regions}
  onRegionsChange={edit?.onRegionsChange}
  onSubmit={submit}
  // ...your other Composer props
/>
```

```ts
interface EditCardProps {
  versions: EditVersion[];             // the original, then each edit; paged with dots in the bottom row
  activeVersion: number;
  onActiveVersionChange: (index: number) => void;
  regions: EditRegion[];               // new regions, each checked in with its instruction
  onRegionsChange: (next: EditRegion[]) => void;
  maxRegions?: number;                 // "New region" turns off at this many; default 6
  maxWidth?: number;                   // px, default 630: the card fills maxWidth × maxHeight, keeping the image's shape
  maxHeight?: number;                  // px, default 630
  scale?: number;                      // optional: start from the image's own width (0.3 = 30%), then fit the box
  width?: number;                      // optional: a fixed starting width in px, then fit the box
  alt?: string;
  onAction?: (action: "download" | "share", version: EditVersion) => void;
  disabled?: boolean;
}
interface EditRegion { id: string; number: number; box: { x; y; width; height } /* 0–1 of the image */; prompt: string }
```

- "New region" adds a box with an instruction field; check adds it to the
  Composer as a colored chip, trash removes it, and clicking a region
  reopens it. Drag to move, a corner to resize; arrows move and Shift +
  arrows resize. Zoom keeps the image inside the card; drag to pan.
- `Composer` in edit mode (a use case with `edit: true`) drops aspect
  ratio, shows the region chips, and can submit with regions and no
  prompt. It needs an attached image.
- Each edit's results become new versions; the next edit applies to the
  version showing. `useComposer` builds the prompt with
  `buildRegionEditPrompt` (`@chai-ui/core`): boxes for a model with
  `regionFormat: "flux-3-boxes"`, the regions in words for any other.
  Override with `editPrompt`. Images only.

## `SidePanel`: a composer and its answers beside the page

For quick questions about the page or anything else. Put it beside your
content (push mode takes its own width) and give it a title; answers come
from `ChaiProvider`'s reasoning engine, or `textEngine`.

```tsx
<div style={{ display: "flex" }}>
  <main style={{ flex: 1 }}>{page}</main>
  <SidePanel
    title="Northwind Assistant"
    description="Ask about this page, or anything else."
    pageContext
    promptTips={["Summarize this page", "Draft a polite out-of-office reply"]}
  />
</div>
```

```ts
interface SidePanelProps {
  title: string;                         // the greeting's heading, then the header's
  description?: string;
  logo?: ReactNode;                      // in the launcher, greeting and header, shown as given; default: a sparkle on a green tile
  side?: "right" | "left";               // default "right"
  mode?: "push" | "overlay";             // default "push": a flex sibling of your content; below 600px both are a full-screen sheet
  contained?: boolean;                   // overlay and launcher inside the positioned parent, not the window
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; // Close clears the conversation
  launcher?: boolean;                    // default true: the floating button that opens it
  promptTips?: string[];                 // short examples in the empty state; a tap sends one. Include one that isn't about the page
  promptTipsLabel?: string;              // default "Getting started"
  pageContext?: boolean | (() => PageContext); // off by default; true = readPageContext() each question, shown as a removable "This page" chip
  pageContextLabel?: string;             // default "This page"
  placeholder?: string;                  // default "Ask about this page, or ask something else" with the chip on, else "Ask anything"
  answers?: "simple" | "card";           // default "simple": text with like, dislike, retry, copy; "card": a ResultCard each
  footer?: ReactNode;                    // a note under the Composer, e.g. a disclaimer
  voiceInput?: VoiceInputConfig;
  textEngine?: GenerationEngine; textModel?: string;
  onEvent?: (event: ChaiEvent) => void;
}
```

- No model menu, aspect ratio or Enhance in the panel. The last six
  exchanges go with each follow-up (`buildSidePanelPrompt`). New chat
  starts over.
- `readPageContext({ root?, maxLength?, exclude? })` returns `{ title, url,
  selection, text }`: the text of `<main>`, then `<article>`, then
  `<body>`, capped at 12,000 characters, skipping
  `[data-chai-page-context="skip"]` (the panel marks itself). Sending a
  page's text to a model is the builder's decision; it's never on by
  default.
- A web page can't read other browser tabs. An extension can pass its own
  `pageContext` function.

## `InteractiveResponse`: questions inside an agent's reply

When the agent needs a decision or details before it can act, its reply
carries an element to click or fill in instead of a plain-text question.
The component draws it, locks it once answered, and hands back the answer.
It never calls the agent: the builder connects it.

```tsx
<InteractiveResponse
  text="Here's the plan. It costs about $4 a month. Create the table?"
  element={{ type: "action", label: "Create table", confirm: true, declineLabel: "Cancel" }}
  onAnswer={(answer) => sendToAgent(answer)}
/>
```

```ts
interface InteractiveResponseProps {
  text?: string;                       // the agent's words above the element
  element: InteractiveElement;
  answer?: InteractiveAnswer | null;   // a saved answer: shows it locked after a reload
  onAnswer?: (answer: InteractiveAnswer) => void; // called once; Vue: @answer
  onEvent?: (event: ChaiEvent) => void;
}

type InteractiveElement =
  | { type: "action"; label: string; confirm?: boolean; declineLabel?: string }   // a call-to-action button; confirm adds decline
  | { type: "choice"; options: { id: string; label: string; description?: string; image?: string }[];
      multiple?: boolean; display?: "list" | "cards"; allowOther?: boolean; otherLabel?: string; submitLabel?: string }
  | { type: "form"; fields: { id: string; label: string; kind?: "text" | "textarea" | "email" | "number" | "date" | "select";
      placeholder?: string; required?: boolean; options?: string[] }[]; submitLabel?: string }
  | { type: "media"; accept?: ("image" | "video" | "audio")[]; max?: number; skipLabel?: string; submitLabel?: string };

type InteractiveAnswer =
  | { type: "action"; decision: "accepted" | "declined" }
  | { type: "choice"; selected: string[]; other?: string }   // "Other" is INTERACTIVE_OTHER_ID in selected
  | { type: "form"; values: Record<string, string> }
  | { type: "media"; files: { name: string; file?: File }[] }; // empty = skipped
```

Wiring it to the builder's model (the model decides when to ask):

1. Server: offer the `ask_user` tool with every request.
   `interactiveResponseTool()` from `@chai-ui/core` is the OpenAI Chat
   Completions shape (also OpenRouter and Vercel AI Gateway);
   `interactiveResponseTool("anthropic")` is the Messages API shape. Its
   input is `{ text, element }`; `interactiveResponseToolSchema` is the
   JSON Schema on its own. The tool's description tells the model which
   pattern to use when.
2. When the reply calls `ask_user`, send the call's id and arguments to
   the browser. `parseInteractiveResponse(args)` (object or JSON string)
   returns `{ text, element }`, or `null` if it can't be drawn: then show
   the reply as text. It drops unknown fields, caps lists at 12 and keeps
   only https or `data:image` images.
3. In `onAnswer`, send `interactiveAnswerText(element, answer)` back as the
   tool result and show it as the person's message. Store the answer with
   the message and pass it as `answer` when the thread reloads.

- Locks once answered; there's no undo. The locked element keeps a label
  (`interactiveAnswerLabel`: "You clicked Cancel", "You chose Slack").
- Send stays off until required fields are filled or something is
  picked; a picked "Other" needs its text.
- Use `confirm: true` for anything that costs money, sends something or
  can't be undone. The builder's own code can return an element too, with
  no model, e.g. an approve-or-decline step before a delete.
- Same props in Vue (`@answer`, `@event`) and Svelte (`onAnswer`).

## `ChaiProvider`: the shared reasoning model

Put it in a parent of the components that use it (the root layout is a
good place). In Vue and Svelte the hooks read it while a component
initializes, so a provider in the same component as `useComposer` or
`useMediaAnalyzer` isn't seen.

```tsx
<ChaiProvider
  reasoningModel?: string                  // default DEFAULT_REASONING_MODEL, "anthropic/claude-opus-5.5"
  reasoningModelByKind?: Partial<Record<MediaKind, string>>
                                           // merged per kind over DEFAULT_REASONING_MODEL_BY_KIND:
                                           // video and audio → "google/gemini-3.8-flash"
  reasoningEngine?: GenerationEngine       // default createOpenRouterEngine()
>
  <App />
</ChaiProvider>
```

The reasoning models write text: Enhance, auto-select routing, and text
requests in `useComposer`. They're separate from the media `engine`.
Claude handles text and images; Claude can't read video or audio, so
those kinds default to Gemini. All defaults are suggestions; any model
id the engine can run works. For lower cost on video and audio, pass
`reasoningModelByKind={{ video: "qwen/qwen3.8-omni-flash", audio: "qwen/qwen3.8-omni-flash" }}`.

`useReasoning()` returns `{ engine, model, modelByKind }`, or `undefined`
outside a provider. `reasoningModelFor(reasoning, attachments)` picks
the model for a call: the first attachment kind with its own model,
else `model`. Without a provider there are no real reasoning calls:
Enhance is hidden and text requests use a mock.

## `useComposer`: the wiring hook

```ts
const { run, runs, submit, cancel, enhance, enhancing, routing, edit } = useComposer({
  editImage?: DroppedMedia | null,      // an image to edit: returns `edit` for an EditCard (see EditCard)
  editPrompt?: ({ prompt, regions, model }) => string,
  engine?: GenerationEngine,            // default: mockEngine (no key needed)
  engineByKind?: Partial<Record<MediaKind, GenerationEngine>>, // per use case kind, e.g. image and video Fal engines
  startImageFit?: "crop" | "pad",       // a video's attached start image is fitted to the picked ratio before it's sent; default "crop"
  textEngine?: GenerationEngine,        // text requests; default the reasoning engine, then a mock text engine
  textModel?: string,                   // text model when none is picked; default the reasoning model
  reasoningEngine?: GenerationEngine,   // set both to override ChaiProvider's pair;
  reasoningModel?: string,              // used for every kind; `enhance` is undefined with no pair from either
  enhancePrompt?: (value, mode?, field?) => string, // replaces buildEnhancePrompt; call it to add to the default
  onModelChange?, onModelIdsChange?,   // auto-select: called with the routed pick; wire to Composer's model state
  routingPrompt?: (input) => string,   // replaces buildModelRoutingPrompt
  onRoutingFallback?: (result) => void,
  onRun?, onResult?, onError?,
});
```

**Auto-select.** With `autoSelectModel` on, `submit` first asks the
reasoning model (`ChaiProvider`'s) to pick one model per use case from
that use case's `models`, using the prompt and attached media. `routing`
is true meanwhile. The pick goes to `onModelChange` / `onModelIdsChange`
so Composer's trigger shows it, then the run starts on it. The
instruction is `buildModelRoutingPrompt` in `@chai-ui/core`; `routeModel`
is the same logic without React. Routing never blocks a request: with no
reasoning model, a failed reasoning call (e.g. a bad key) or a reply
naming no listed model, it runs on the first listed model and calls
`onRoutingFallback` with the reason. With no provider it also logs one
console warning. `useMediaAnalyzer` routes the same way, from the media.

**Stop.** `cancel()` stops the current submit: wire it to Composer's
`onAbort`, with `submitting` true while results are queued or running.
Unfinished results turn `"cancelled"` (ResultCard shows "Stopped"; a
streamed text result keeps what arrived), and a new submit cancels the
previous one. Cancellation is best effort at the provider: Fal removes a
queued request and signals a running one, which may still finish;
OpenRouter stops a *streaming* request, and its billing, only for
providers that support it (not Google); a non-streaming request keeps
running. A custom engine receives `signal` in `generate()`: cancel at the
provider if it can, then reject with an `AbortError` (`abortError()`).

- `submit(payload)` creates one `Run` per selection (one per use case)
  synchronously, even while auto-select routes (its results read
  "Choosing model…" until the pick), then updates each `Result` through
  `queued → running → done | error`. `run` is the first; `runs` is all of
  them, for multi-use-case select.
- Text requests go to `textEngine`; other kinds to `engineByKind[kind]`,
  then `engine`.
- Streaming text engines fill `output` while the result is still
  `running`.
- If a newer submit fires, results from the older runs are dropped.
- `enhance` is `undefined` unless both reasoning options are set, so pass
  it straight to `onEnhance`.


## Primitives

- `Toggle`: an MD3 switch, `{ value, onChange, disabled }`.
- `SearchMenu`: the searchable option menu behind every picker. Chai's own, not Material's `<md-menu>`: it opens inline from its trigger, below or above (`placement`: "auto" by default, as for Composer's `menuPlacement`), and supports search, sections, a pinned switch and multi-select (`multiple`, with MD3 checkboxes).
- `Pagination`: `{ count, index, onChange, label, itemLabel, disabled }`.

## Suggested models (`@chai-ui/core`, re-exported from `@chai-ui/react`)

Don't write model lists unless the builder wants their own. Composer and
MediaAnalyzer use these when no `models` is passed; the first in each is
the default pick:

- `SUGGESTED_IMAGE_MODELS`, `SUGGESTED_TEXT_TO_VIDEO_MODELS`,
  `SUGGESTED_IMAGE_TO_VIDEO_MODELS`, `SUGGESTED_EDIT_MODELS` (Fal), and
  `suggestedModels(useCase)` to get the one for a `GenerationUseCase`.
- `SUGGESTED_ANALYSIS_MODELS` (OpenRouter), per media kind.
- `SUGGESTED_CODE_MODELS` (OpenRouter) for Create code, each taking images
  too; `suggestedModels("text-to-code")` returns it.
- Each Fal entry has `aspectRatios` and `falInput: { image?, aspectRatio? }`
  (from its Fal schema), so `createFalEngine` sends each model exactly the
  fields it takes. Create image and Create video entries also name
  `withImages`: the endpoint `createFalEngine` calls instead when images are
  attached (an edit, or image-to-video). Your own models can set it too.
- `checkSuggestedModels()` → `{ ok, checked, problems: [{ provider, modelId, problem }] }`:
  checks the lists against Fal's and OpenRouter's catalogs as they are
  today. No key, no model run, no cost; works in a browser. Run it while
  setting up an engine. The lists themselves change only with releases.


## Data model

```ts
Request { mode?: GenerationUseCase; prompt; attachments; modelIds: string[]; params; presetId? }
Run     { id; request; createdAt; results: Result[] }
Result  { id; runId; modelId; status: "queued" | "running" | "done" | "error";
          output?: { src; kind }; usage?: Usage; evaluations?: Evaluation[];
          error?: { message; reasons? }; durationMs? }
Evaluation { id: string; label: string; passed: boolean }  // a pass or fail tag, from YOUR backend's check or the opt-in judge
```

Pure transitions are exported from `@chai-ui/core` for custom stores: `createRun`,
`startResult`, `streamResult`, `resolveResult`, `failResult` and
`deriveGenerationUseCase`.

## Accessibility

Chai's components are built to support WCAG 2.2 AA and are tested
against it with automated checks: axe (WCAG 2.0, 2.1 and 2.2, levels A
and AA) on every component state in the test suite, plus keyboard and
focus tests in a browser. They haven't been tested by hand with a
screen reader, so this is support, not a certification. Compliance is
judged for a whole app, so test yours, including with a screen reader.
`Composer`'s `promptLabel` is the prompt field's accessible name (default:
`placeholder`). `ResultCard`'s `altText?: (result) => string` sets image
alt text (default: the prompt). `Toggle` takes `ariaLabel`. Interactive
targets are at least 24×24 px.


## Not in Chai

- A `Results` grid or `Compare` component: one `ResultCard` pages through
  a prompt's results (`runs.flatMap((r) => r.results)`); with Image and
  Video together, use one `ResultCard` per run. No `MediaViewer`.
- Separate `ModelPicker`, `ParamControls`, `Presets` or `RunSummary` components
- `createHttpEngine`
- Cost estimates before a run
- Inline citations. There are deliberately no confidence scores: quality
  checks are pass or fail, from your backend or the opt-in judge, in
  `Result.evaluations`.
- Sound effects, or a duration control for music (Create speech and Create
  music exist)

When asked for one of these, say it isn't in Chai yet and build it in the
app. Don't fabricate a Chai component.
