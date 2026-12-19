# @chai-ui/tokens

## 1.8.4

No changes in this release.

## 1.8.3

No changes in this release.

## 1.8.2

No changes in this release.

## 1.8.1

No changes in this release.

## 1.8.0

No changes in this release.

## 1.7.0

### Minor Changes

- b7d587b: Every corner now comes from a token, so a theme can change it. New radius roles: `--chai-radius-bar` (the Composer and Media Analyzer, 22px), `--chai-radius-card` (the ResultCard and EditCard, 29px), `--chai-radius-inset` (14px), `--chai-radius-tile` (12px), `--chai-radius-logo` (8px), `--chai-radius-bubble` (18px) and `--chai-radius-bubble-tail` (4px). The values are the ones the components already used, so nothing looks different.
  
  `@chai-ui/tokens` also exports `tokenDescriptions`: what each token is for, where `tokens.json` says.

## 1.6.1

No changes in this release.

## 1.6.0

### Minor Changes

- 735acdc: **Create code.** A new use case, `CREATE_CODE_USE_CASE`, for asking a model to write code. It returns text, so it runs on the text engine (the reasoning engine by default). The attach menu lists `"create-code"` by default, in its own group between visual media and audio. `SUGGESTED_CODE_MODELS` gives it five code models on OpenRouter, each taking images too, for its Model menu and auto-select, and `checkSuggestedModels` checks them. `composerView` adds a Language menu (`codeLanguageOptions`, `codeLanguageTriggerLabel`, `nextCodeLanguage`) from `DEFAULT_CODE_LANGUAGES` or your own `codeLanguages`. It reads "Language (auto)" until a language is picked. On Auto the prompt gets `AUTO_CODE_LANGUAGE_INSTRUCTION`: use the language the request names, or the one that suits the task best. A picked language is written in instead (`promptWithCodeLanguage`). The submit payload's `codeLanguage` is the picked language's name, or `null` for Auto. A code request's `mode` is `"text-to-code"`, and Enhance keeps any language the person named without adding one. Analytics: `optionPicked` takes `"code_language"`.
  
  **Code in text results.** `parseReply` splits a reply into its explanation and fenced code blocks, with each block's language name (`codeLanguageLabel`). `highlightCode` colors a block with highlight.js, loaded only when code first appears, one language at a time. `textDownload` and `downloadText` save a text result as a file: one code block as code in its language (`code-<id>.py`), several as the whole reply in Markdown, plain text as `.txt`.
  
  **Tokens.** New `color.semantic.code-*` roles (keyword, string, number, function, type, attribute, comment) for syntax colors, each meeting WCAG AA in the light and dark themes, plus the root tints `blue-80`, `violet-80` and `cyan-80` they use in the dark theme. The mono font falls back to the system's monospace fonts when IBM Plex Mono isn't loaded.

## 1.5.0

No changes in this release.

## 1.4.1

No changes in this release.

## 1.4.0

No changes in this release.

## 1.3.0

No changes in this release.

## 1.2.0

### Minor Changes

- 19f5e83: **Dark theme.** Set `data-chai-theme="dark"` on `<html>`, or on any element, and every component inside it switches to dark surfaces with near-white text; without the attribute nothing changes. Every text pair meets WCAG 2.2 AA contrast, the brand green moves to `green-60` for legibility, menu and picker rows hover green, and the Material switch, submit button and text field follow the theme. The values live in `tokens.json`'s new `color.dark` group, using two new root grays (`gray-15`, `gray-20`). New semantic roles, the same as before in the light theme: `menu-item-hover`, `control-pill` (the action pills on text and audio results) and `dropzone-surface` / `dropzone-border` (the Media Analyzer's drop zone). A new role without a dark value now fails the token build. Also: the Composer's focus ring is drawn over its border rather than 2px outside it, so focus shows one green edge instead of a ring plus a border.

## 1.1.2

No changes in this release.

## 1.1.1

No changes in this release.

## 1.1.0

### Minor Changes

- 83ac142: **`style-without-fonts.css`**: the same component styles without Roboto, for apps with their own typography. Import `@chai-ui/react/style-without-fonts.css` (or the Vue or Svelte package's) in place of `style.css`, then set `--chai-type-family-material` to your font. `style.css` is unchanged and still loads Roboto, so nothing changes for existing apps.

## 1.0.0

### Major Changes

- cfac12b: **1.0.0: Chai UI for Svelte.** `@chai-ui/svelte` joins React and Vue, with the same four components (`Composer`, `MediaAnalyzer`, `ResultCard`, `EditCard`), `ChaiProvider`, `useComposer`, `useMediaAnalyzer` and the primitives. React's prop names, unchanged: only `class` and a string `style` differ. Svelte 5.20 and later, in SvelteKit or plain Svelte, with no Chai-specific build setup; the components render on the server. It runs the same shared tests as React and Vue, including the axe checks. Nothing breaks for React and Vue: the major version marks the new package.
  
  Also in this release:
  
  - `buildEnhancePrompt`, Enhance's default instruction, is exported from every package, so an `enhancePrompt` can add to it instead of rewriting it.
  - Voice input in Create world adds the transcript to the field the person was last in (Environment or Character), not always to Environment.
  - `import "@chai-ui/tokens/css"` type-checks under TypeScript 6, which checks side-effect imports by default.

## 0.14.1

### Patch Changes

- 2b34fb9: ResultCard: fix the flip in Safari (WebKit). Flipping to the info side showed the front through, mirrored, and on a card with several results the info chips also showed below it. The turned-away face is now faded out when the card is edge-on, in every browser. Focus still moves to the info side's close button and back to Show details.

## 0.14.0

### Minor Changes

- 46d5dfe: Analytics: an `onEvent` prop on `Composer` and `ResultCard` (`@event` in Vue) reports what the person does and sees, one `ChaiEvent` each, for any analytics tool: `onEvent={(e) => posthog.capture(e.name, e.properties)}`.
  
  - **Composer:** `chai_composer_submitted`, `_stopped`, `_use_case_picked`, `_use_case_removed`, `_media_attached`, `_model_picked`, `_auto_select_toggled`, `_option_picked`, `_enhance_clicked`, `_enhance_reverted` and `_voice_started`.
  - **ResultCard:** `chai_result_shown` (once per result, done or failed), `chai_result_action`, `chai_result_paged` and `chai_result_info_opened`.
  - **Front end only, and private by design:** no prompt text, file names, URLs or outputs, only lengths, counts and Chai's own ids. Model calls, latency and cost belong to your back end.
  - **New exports:** the `ChaiEvent` type and its builders, `composerEvents` and `resultCardEvents`.

## 0.13.0

### Minor Changes

- 4ac5df0: Evaluations: an opt-in judge for quality checks. `useComposer({ judgeModel, judgeChecks })` has a model you name check each text or image result against your own criteria on the reasoning engine, adding one pass or fail tag per check to the result's `evaluations`, after any your backend added.
  
  - Off by default, with no default model. Video results aren't judged.
  - `judgeChecks` is a list of `{ id, label, criterion, kind? }`, where `kind` limits a check to text or image results. Without it, one "Matches prompt" check runs (`DEFAULT_EVALUATION_CHECKS`).
  - The judge's prompt is the exported `buildJudgePrompt`. `judgePrompt` replaces it.
  - A reply the judge model gives without readable verdicts, or a failed judge call, adds no tags and logs one console warning.

## 0.12.0

### Minor Changes

- ff43799: Composer: attached images no longer change the model list or hide Aspect ratio, and the picked ratio always wins.
  
  - Create image always offers its five suggested models, and Create video its four, with or without images attached. Before, an attached image swapped in the edit or image-to-video list, and Video's Aspect ratio menu disappeared for most models.
  - New `ModelOption.withImages`: the Fal model to call instead when images are attached. Every suggested Create image and Create video model names its image-taking endpoint (an edit, or image-to-video), and the Fal engine calls it, sending the ratio wherever that endpoint takes one.
  - Flux 3 Klein replaces FLUX.1 schnell in the suggested Create image models: FLUX.1 schnell has no Fal endpoint that takes a prompt and an image together, and Flux 3 Klein (also fast, from Black Forest Labs) has both. Pass `fal-ai/flux/schnell` in your own `models` to keep it.
  - New `startImageFit` on `useComposer` / `createComposerStore`: how a video's start image meets the picked ratio, `"crop"` (the default, around the center) or `"pad"` (black bars). The image is fitted before it's sent, so the video comes out in the picked ratio even on image-to-video models that take the image's own shape.

## 0.11.4

### Patch Changes

- ca123be: Composer: no auto-select with `multiSelectUseCases`. Each use case's Model menu is picked by hand: the "Auto-select model" switch no longer shows in those menus, and a builder's `autoSelectModel` is ignored in that mode (the submit payload's `autoSelectModel` is `false`). Before, every menu showed a switch, but they all controlled one shared setting.

## 0.11.3

### Patch Changes

- d391437: Composer, multi-use-case select: a Model menu per use case, a model required in each, and only Image and Video combine.
  
  - Each picked use case gets its own Model menu ("Image model", "Video model") instead of one sectioned menu summarised as "2 models". Each picks one model unless `multiSelectModels` is also on.
  - Submit waits for a model in every use case, or auto-select. Before, picking only an image model let the video run on the engine's default model, which nobody chose.
  - Only Image and Video combine, since they're the only use cases that can share one prompt and one Enhance rewrite. **Music, Speech, World and Edit image now run alone**: if you combined Music with Image or Video, it now replaces them. New `nextUseCases(current, picked)` applies the rule to a `+` menu pick, and `combinesWithOthers(useCase)` says whether a use case can join others. A `useCases` list that breaks the rule runs only its last pick.

## 0.11.2

### Patch Changes

- 813ddcf: Composer: Create image keeps its Aspect ratio menu when an image is attached. The suggested edit models it switches to (Flux 3 Image, Nano Banana Pro, GPT Image 2) now list the aspect ratios Fal takes for them; the Edit image use case still keeps the image's shape and sends none. Veo 3.1 Fast's image-to-video lists its 16:9 and 9:16 crops; the other image-to-video models follow the image's shape, so Video with an attached image shows the menu only with Veo picked.

## 0.11.1

### Patch Changes

- e4de4cf: New `engineCallInputs(payload, selection)` in `@chai-ui/core`: the model, prompt and aspect ratio (and the voice, for speech) one engine call takes from a submit. The store builds its requests from it, so a builder can show the call the model receives and it matches what's sent. Music's genres are written into the prompt it returns.

## 0.11.0

### Minor Changes

- 789ba97: Create speech and Create music: two opt-in audio use cases in the Composer's attach menu, in their own group under a divider. Add `"create-speech"` / `"create-music"` to `attachMenuActions` and set `CREATE_SPEECH_USE_CASE` / `CREATE_MUSIC_USE_CASE` on the pick. `ComposerUseCase` takes `audio: "speech" | "music"`, and `GenerationUseCase` gains `"text-to-speech"` and `"text-to-music"`. Once a model is picked, Create speech shows a Voice menu from that model's `ModelOption.voices` (`speechVoice` / `onSpeechVoiceChange`, `v-model:speech-voice` in Vue), and Create music a multi-select Genre menu from the picked models' `ModelOption.genres` (`genres` / `onGenresChange`). The engine gets `voice`; genres are written into the prompt (`promptWithGenres`). `createFalEngine` takes `models` so your own models' `falInput` is used, and `falInput.prompt` sends the words as `text` for models whose schema asks for it. The attach menu's items are 40px tall (MD3 density -2), and its `+` button has a hover state. Menu search fields are 44px tall, down from Material's 56px, with a "Search" placeholder. `SearchMenu` rows use the controls' 14px label type and grey (they were 16px near-black), 40px tall, with a 16px multi-select checkbox; the auto-select switch label matches. New `menuPlacement` on `Composer` (`"auto" | "above" | "below"`, `menu-placement` in Vue) sets which way every menu in the bar opens: `"above"` for a bar docked to the bottom of the screen, `"below"` for one docked to the top. The default `"auto"` measures when a menu opens and goes below if it fits, else above if that fits, else toward the side with more room. `SearchMenu` takes the same `placement`, and core exports `menuOpensAbove`. The `+` menu used to always open upward, so it was cut off when the page scrolled. With `multiSelectUseCases`, each menu (Aspect ratio, Frame rate, Voice, Genre) reads only its own use case's models, so Image and Music picked together keep both menus. The tokens bridge sets Material's typeface (`--md-ref-typeface-plain` / `-brand`) to Chai's Material family, so Material text fields keep its fallbacks and never render in serif.
  
  **Breaking:** the attach menu's "Edit image" action is now `"edit-image"` (was `"edit-media"`). Update `attachMenuActions` and any `onAttachMenuSelect` check. `COMPOSER_ATTACH_MENU_ITEMS` items carry a `group` instead of `divider`; `composerAttachMenuItems` still returns `divider`, now worked out from the groups.

## 0.10.1

### Patch Changes

- 41aafd0: Package descriptions and READMEs use the name "Chai UI" throughout, and each README opens with the product name. Adds the `chai-ui` npm keyword. No code changes.

## 0.10.0

No changes in this release.

## 0.9.0

### Minor Changes

- 072f9b9: Composer: voice input. Add `voiceInput` and a mic appears left of submit: the person speaks, and the transcript is added to the prompt to check and edit, never sent on its own. While recording, a live waveform of the mic level stands in for the prompt and the mic becomes a stop button; while transcribing, a spinner (click to cancel). Submit is hidden until the transcript is in. Recordings stop and transcribe on their own at `maxSeconds` (default 60), and Escape discards one.
  
  - **Name a model:** `voiceInput={{ model: "fal-ai/wizper" }}` sends the clip through your existing `/api/chai/fal` route, so the key stays on the server. Any Fal speech-to-text model works (Wizper, ElevenLabs Scribe v2, Cohere Transcribe, Nemotron ASR, Fal Speech-to-Text). With `allowedModels` on the handler, list the model too.
  - **Or bring your own:** `voiceInput={{ transcribe }}`, a function that takes the clip and returns text, for any provider.
  
  There's no default model: no `voiceInput`, no mic. Clear inline messages cover a blocked microphone (in the browser or by the computer), no microphone, nothing heard, and a failed transcription. New in core: `createVoiceInput`, `createFalTranscriber`, `extractFalTranscript`, and the `Transcribe`, `VoiceClip` and `VoiceInputConfig` types.

## 0.8.0

### Minor Changes

- 7677e82: Composer: Create world, a use case for world models. Opt in by adding `"create-world"` to `attachMenuActions`; with the World chip on, the prompt becomes two fields, Environment (required) and Character (optional, `character` / `v-model:character`), each with its own Enhance button. `onEnhance` now gets the field (`"prompt"`, `"environment"` or `"character"`), and `useComposer`'s Enhance words its rewrite for that field. A frame rate menu (`frameRate` / `v-model:frame-rate`) offers the rates the selected models share (`ModelOption.frameRates`). Submits carry `character` and `frameRate`, which reach the engine's `generate()`; route worlds with `engineByKind.world`. No world models are suggested yet: none is hosted on Fal or OpenRouter. New types: `OutputKind`, `ComposerPromptField`.
  
  Tokens: `--chai-color-semantic-control-field`, the fill of the world fields.

## 0.7.1

### Patch Changes

- c353951: Auto-select now belongs to the use case it was turned on for. When the end user owns the switch (`showAutoSelectToggle`), picking another use case turns auto-select off (`onAutoSelectModelChange(false)` in React, `update:autoSelectModel` in Vue), so the new use case's model is picked by hand instead of silently auto-selected. A builder's own `autoSelectModel`, with no switch shown, is left as set. Tokens: new `--chai-color-root-amber-30`, an amber dark enough for text on light surfaces.
- dbdd324: The Composer no longer picks a model for the person. With a Model menu shown, nothing is picked until they choose one: the trigger reads "Select model" and submit waits for a pick, or for auto-select to choose. This holds for every use case, edits included. With no Model menu (no `onModelChange`), a suggested list's first model still runs, since there's nothing to pick from.

## 0.7.0

### Minor Changes

- 1f0219b: New: `@chai-ui/vue`, the same components for Vue 3.5 or later (Nuxt included): `Composer`, `MediaAnalyzer`, `ResultCard`, `EditCard`, `ChaiProvider`, the `useComposer` and `useMediaAnalyzer` composables, and the `Toggle`, `SearchMenu` and `Pagination` building blocks. It uses `v-model` for every controlled value and events for the rest, and runs the same browser test suite as `@chai-ui/react`, including the WCAG 2.2 AA checks. `DESIGN.md` now covers both packages.

## 0.6.1

No changes in this release.

## 0.6.0

No changes in this release.

## 0.5.0

No changes in this release.

## 0.4.0

No changes in this release.

## 0.3.1

### Patch Changes

- 892c9e9: `gradient.media-fade` is now built from `color.semantic.media-backdrop`, so setting `--chai-color-semantic-media-backdrop` on `:root` recolors the fade and the bar under paginated media together, with no seam. It looks the same with the default black. Override `--chai-gradient-media-fade` to replace the fade entirely.
- 5b3d2a9: A softer fade at the bottom of paginated media (`gradient.media-fade`): it stays light most of the way down and turns fully black only where it meets the dark bar, so `ResultCard` and `EditCard` images look less darkened, with no seam.

## 0.3.0

### Minor Changes

- 39432e5: Paginated cards put the page dots in their own bottom row. On `ResultCard` with several results, the row also names the model that made the page showing, and under an image or video the media fades into a dark bar so the label and dots read on any picture. `EditCard`'s version dots move to the same row. `Pagination` is now one slider instead of a button per dot (click picks the nearest dot; arrow keys, Home and End move), so the dots sit 16px apart while still meeting WCAG 2.2's 24px target size. Tests that clicked a dot button by name should click or key the `slider` role instead. New tokens: `gray-80`, `on-media-fade` and the `media-fade` gradient. `ModelOption.label` is documented as a short name with no parentheses. On narrow phones, `SearchMenu`'s panel shifts and shrinks to stay on screen, and the attachment remove buttons in `Composer` and `MediaAnalyzer` always show on touch screens, which can't hover.

## 0.2.1

No changes in this release.

## 0.2.0

### Minor Changes

- f082cfb: Image editing with marked regions. New `EditCard` component: mark regions on an image, give each its own instruction, zoom and pan, and page through each edit as a new version. `Composer` gets an edit mode (`EDIT_IMAGE_USE_CASE`) with colored region chips, and an edit can be submitted with only regions. `useComposer` takes an `editImage` and returns `edit` for the card. `@chai-ui/core` adds `buildRegionEditPrompt` and `PRECISE_EDIT_MODELS` (Flux 3 Image on Fal); the Fal engine sends `image_urls` to models that take a list. `@chai-ui/tokens` adds six region colors.
  
  `ResultCard` is now full bleed: the media fills the card, with like/dislike/retry/more, details and the page dots floating over its bottom, and download/share/expand on a dark backing at the top. The edit card shares the same floating controls. Paging in both cards slides between pages (skipped for reduced motion).
  
  Also: while auto-select chooses a model, the result card now shows progress right away ("Choosing model…") instead of the previous result. `Pagination` takes an optional `itemLabel`.
