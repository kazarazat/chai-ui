# @chai-ui/react

## 1.8.4

### Patch Changes

- 1910a7e: Menus keep keyboard focus. Pressing Escape in a menu, or picking from it, dropped focus to the page; it now returns to the button that opened the menu. This covers the Composer's attach menu, `ResultCard`'s More menu and `SearchMenu` (every Model and option menu).
  
  - The attach and More menus take the keys their `menu` role promises: focus moves to the first item on open, arrow keys, Home, End and typing a letter move it, and Tab closes the menu.
  - `SearchMenu` moves focus to its first control on open: the auto-select switch, the search field, or the picked option. On a touch screen it leaves the search field alone, so the keyboard doesn't cover the options. Clearing the search keeps focus in the field.
  - A menu closes when focus leaves it.
  - `ResultCard`'s More button is announced as a menu button, not a toggle.
- Updated dependencies [1910a7e]
  - @chai-ui/core@1.8.4
  - @chai-ui/tokens@1.8.4

## 1.8.3

### Patch Changes

- Updated dependencies [3b32129]
  - @chai-ui/core@1.8.3
  - @chai-ui/tokens@1.8.3

## 1.8.2

### Patch Changes

- 2b7b477: The Composer's submit button now looks disabled while it can't send (no prompt yet, or no model picked): the arrow is dimmed to MD3's disabled level (38%), with no hover or press highlight and a not-allowed cursor. Before, the arrow showed at full strength and highlighted on hover, so it read as enabled and broken. Light and dark theme, all three bindings.
- @chai-ui/core@1.8.2
  - @chai-ui/tokens@1.8.2

## 1.8.1

### Patch Changes

- a9022cb: DESIGN.md opens with an Invariants table: the setup rules that fail silently (CSS order, the server route, the mock engine fallback, submit waiting for a model, Enter not submitting, provider placement in Vue and Svelte, `"use client"` in Next.js, the opt-in dark theme), each with what goes wrong. It also states the supported framework versions, points to the agent skill and to `tokenDescriptions`, and corrects rule 6: with no `engine`, `useComposer` uses `mockEngine`, not Fal.ai.
- @chai-ui/core@1.8.1
  - @chai-ui/tokens@1.8.1

## 1.8.0

### Minor Changes

- 44339a5: A shadcn/ui registry, served at chai-ui.com/r: `npx shadcn add https://chai-ui.com/r/composer.json` adds `@chai-ui/react`, `@chai-ui/tokens` and a thin client wrapper in `components/chai/` that loads Chai's styles with the shadcn adapter. Items: `composer`, `result-card`, `media-analyzer`, `edit-card`, `side-panel`, `interactive-response`, `chai-provider`, `chai-theme`, and `image-generation`, a working page with the prompt bar and the result. The wrappers keep a place for your app's defaults; the components and their logic stay in `@chai-ui/react`, so updates come with npm. The registry's JSON ships in `@chai-ui/react` at `dist/r`.

### Patch Changes

- @chai-ui/core@1.8.0
  - @chai-ui/tokens@1.8.0

## 1.7.0

### Minor Changes

- b7d587b: Every corner now comes from a token, so a theme can change it. New radius roles: `--chai-radius-bar` (the Composer and Media Analyzer, 22px), `--chai-radius-card` (the ResultCard and EditCard, 29px), `--chai-radius-inset` (14px), `--chai-radius-tile` (12px), `--chai-radius-logo` (8px), `--chai-radius-bubble` (18px) and `--chai-radius-bubble-tail` (4px). The values are the ones the components already used, so nothing looks different.
  
  `@chai-ui/tokens` also exports `tokenDescriptions`: what each token is for, where `tokens.json` says.
- a060f69: New `themes/shadcn.css` in each binding, for apps built with shadcn/ui, shadcn-vue or shadcn-svelte. Import it after `style-without-fonts.css` and the components take on the app's colors, corners and light/dark mode from its shadcn variables (`--primary`, `--border`, `--input`, `--radius` and the rest). The app's `.dark` class switches it, and it wins over `data-chai-theme`. At shadcn's default `--radius` the corners are Chai's own. Warning colors, the colors over images and video, code colors and motion stay Chai's. Without the import nothing changes.

### Patch Changes

- Updated dependencies [b7d587b]
  - @chai-ui/tokens@1.7.0
  - @chai-ui/core@1.7.0

## 1.6.1

### Patch Changes

- 1d13244: Analytics: Create code is named `text:code` in `chai_composer_submitted` (`use_cases`), `chai_composer_use_case_removed` and `chai_composer_model_picked` (`use_case`), so it can be counted apart from a plain text prompt (`text`). A model pick now reports the same use case id as a submit, so an Edit image pick is `image:edit` and a Create music pick `audio:music`, where both used to report only the kind.
  
  ResultCard: a short text reply fills the card's width instead of sitting narrow and centered, which showed in cards wider than the 375px default.
- Updated dependencies [1d13244]
  - @chai-ui/core@1.6.1
  - @chai-ui/tokens@1.6.1

## 1.6.0

### Minor Changes

- 68b4daa: **Create code.** `Composer` shows "Create code" in its `+` menu by default, with the code icon, in its own section. With `CREATE_CODE_USE_CASE` picked it asks for a description of the code and offers the suggested code models and a Language menu: wire `codeLanguage` and `onCodeLanguageChange` (`v-model:code-language` in Vue), and pass `codeLanguages` to replace the 15 defaults. The menu reads "Language (auto)" until a language is picked, and its first row, Auto, clears the pick.
  
  **Code in `ResultCard`.** A text result with fenced code shows the explanation as text and each code block in its own block: a header with the language name and a Copy button (reported as `onAction("copy-code", result)`), then the code, syntax-colored from the new code tokens once the block has finished streaming. Any text result with code gets this, not only Create code.
  
  **Fixed: downloading a text result.** Download used to fetch a text result's text as if it were a URL. It now saves the text as a file, and a reply with one code block as code in its language.

### Patch Changes

- 6293dab: **Fixed: sharing a text result.** Share used to treat a text result's text as a link. It now shares the text itself through the share sheet, or where there's none, copies the text and says "Text copied" (an image, video or audio result still says "Link copied"). `shareMedia` takes the result's kind as an optional second argument.
- Updated dependencies [735acdc]
- Updated dependencies [6293dab]
  - @chai-ui/core@1.6.0
  - @chai-ui/tokens@1.6.0

## 1.5.0

### Minor Changes

- 515da3d: **Interactive response.** `InteractiveResponse` is an agent's reply with something to click or fill in, so a person can answer without typing: a call-to-action button, approve or decline (`confirm`), a form (text, long text, email, number, date or a dropdown), single or multiple choice with an optional "Other" field, choice cards with a description or an image, and a file request with a drop zone. Each element locks once answered and shows what the person did ("You clicked Cancel"); pass a saved `answer` to show it locked after a reload. `onAnswer` gives you the answer, and `interactiveAnswerText` turns it into the person's message. To let your model ask, offer it the `ask_user` tool from `interactiveResponseTool()` (OpenAI or Anthropic shape) and check its call with `parseInteractiveResponse`, which returns `null` for anything it can't draw. `onEvent` reports an element shown and answered, with kinds and counts only. Core adds `interactiveResponseEvents`, and `SearchMenu` takes a `triggerId` so a form label can name it.
  
  **Aspect ratio menu.** The Composer's Aspect ratio menu is 160px wide, down from 280px, since ratios are short.

### Patch Changes

- Updated dependencies [515da3d]
  - @chai-ui/core@1.5.0
  - @chai-ui/tokens@1.5.0

## 1.4.1

### Patch Changes

- 94aa60e: **Submit needs a prompt.** The Composer let a person submit with only an attachment and no prompt, sending the model an empty prompt: an image model then errored or made something unrelated, since media alone doesn't say what to make. Submit now stays off until there's a prompt, for every use case. In edit mode a region still counts on its own, since each region carries its own instruction. The side panel's Composer follows the same rule.
- Updated dependencies [94aa60e]
  - @chai-ui/core@1.4.1
  - @chai-ui/tokens@1.4.1

## 1.4.0

### Minor Changes

- a317db4: **Analytics for every component.** `MediaAnalyzer` and `EditCard` now take `onEvent` (`@event` in Vue), like the Composer, ResultCard and SidePanel, so every Chai component reports what the person does. The media analyzer reports media attached and removed, the model, auto-select and prompt length picks, submit (with retry), Stop, and each analysis finishing, done or with an error. The edit card reports regions added, confirmed and removed, zoom, paging through versions, and download and share; moving and resizing a region aren't reported, since every drag would send one. As before, nothing identifying is sent: no file names, file contents or instruction text, only kinds, counts and lengths. Core adds `mediaAnalyzerEvents` and `editCardEvents`.

### Patch Changes

- Updated dependencies [a317db4]
  - @chai-ui/core@1.4.0
  - @chai-ui/tokens@1.4.0

## 1.3.0

### Minor Changes

- 0d58246: **Side panel.** `SidePanel` is a panel on the left or right of your page with a Composer and its answers, for quick questions about the page or anything else. It opens from a launcher (or your own button with `open`), starts with a greeting, the Composer and optional prompt tips, then docks the Composer under the conversation. Answers stream from your reasoning engine as plain text with like, dislike, retry and copy, or in a full ResultCard (`answers="card"`); follow-ups carry the recent turns. Page context is opt-in (`pageContext`): the page's title, URL, selected text and main text go with each question, shown as a "This page" chip the person can remove. Push or overlay layouts, either side, a full-screen sheet on narrow screens, New chat, and Close clears the conversation. Opening moves focus to the prompt, Esc closes, and closing returns focus to the launcher. Core adds `readPageContext`, `buildSidePanelPrompt` and `sidePanelEvents` (opened, closed, New chat, prompt tips by position, the page chip).
  
  The Composer gains two options any app can use: `extraMenuItems`, your own items at the top of the `+` menu, and `contextChips`, removable chips for context sent with the prompt. A long placeholder now wraps to fit while the prompt is empty instead of being cut off at one line.

### Patch Changes

- Updated dependencies [0d58246]
  - @chai-ui/core@1.3.0
  - @chai-ui/tokens@1.3.0

## 1.2.0

### Minor Changes

- 19f5e83: **Dark theme.** Set `data-chai-theme="dark"` on `<html>`, or on any element, and every component inside it switches to dark surfaces with near-white text; without the attribute nothing changes. Every text pair meets WCAG 2.2 AA contrast, the brand green moves to `green-60` for legibility, menu and picker rows hover green, and the Material switch, submit button and text field follow the theme. The values live in `tokens.json`'s new `color.dark` group, using two new root grays (`gray-15`, `gray-20`). New semantic roles, the same as before in the light theme: `menu-item-hover`, `control-pill` (the action pills on text and audio results) and `dropzone-surface` / `dropzone-border` (the Media Analyzer's drop zone). A new role without a dark value now fails the token build. Also: the Composer's focus ring is drawn over its border rather than 2px outside it, so focus shows one green edge instead of a ring plus a border.

### Patch Changes

- fb11b10: `ResultCard`: the retry icon is drawn slightly larger (about 14px instead of 12px in its 18px box), so its round glyph reads the same size as the like and dislike thumbs beside it.
- Updated dependencies [19f5e83]
  - @chai-ui/tokens@1.2.0
  - @chai-ui/core@1.2.0

## 1.1.2

### Patch Changes

- 5b66e15: READMEs: "Without a server route" for desktop apps (Tauri, Electron). The core README has the full pattern: a custom engine that forwards every run to your app's backend, the same engine as `ChaiProvider`'s `reasoningEngine`, your own `Transcribe` for voice input, and what Stop does. The React, Vue and Svelte READMEs link to it. Based on #79 by @iksnae.
- Updated dependencies [5b66e15]
  - @chai-ui/core@1.1.2
  - @chai-ui/tokens@1.1.2

## 1.1.1

### Patch Changes

- @chai-ui/core@1.1.1
  - @chai-ui/tokens@1.1.1

## 1.1.0

### Minor Changes

- 83ac142: **`style-without-fonts.css`**: the same component styles without Roboto, for apps with their own typography. Import `@chai-ui/react/style-without-fonts.css` (or the Vue or Svelte package's) in place of `style.css`, then set `--chai-type-family-material` to your font. `style.css` is unchanged and still loads Roboto, so nothing changes for existing apps.

### Patch Changes

- Updated dependencies [83ac142]
  - @chai-ui/tokens@1.1.0
  - @chai-ui/core@1.1.0

## 1.0.0

### Major Changes

- cfac12b: **1.0.0: Chai UI for Svelte.** `@chai-ui/svelte` joins React and Vue, with the same four components (`Composer`, `MediaAnalyzer`, `ResultCard`, `EditCard`), `ChaiProvider`, `useComposer`, `useMediaAnalyzer` and the primitives. React's prop names, unchanged: only `class` and a string `style` differ. Svelte 5.20 and later, in SvelteKit or plain Svelte, with no Chai-specific build setup; the components render on the server. It runs the same shared tests as React and Vue, including the axe checks. Nothing breaks for React and Vue: the major version marks the new package.
  
  Also in this release:
  
  - `buildEnhancePrompt`, Enhance's default instruction, is exported from every package, so an `enhancePrompt` can add to it instead of rewriting it.
  - Voice input in Create world adds the transcript to the field the person was last in (Environment or Character), not always to Environment.
  - `import "@chai-ui/tokens/css"` type-checks under TypeScript 6, which checks side-effect imports by default.

### Patch Changes

- Updated dependencies [cfac12b]
  - @chai-ui/tokens@1.0.0
  - @chai-ui/core@1.0.0

## 0.14.1

### Patch Changes

- 2b34fb9: ResultCard: fix the flip in Safari (WebKit). Flipping to the info side showed the front through, mirrored, and on a card with several results the info chips also showed below it. The turned-away face is now faded out when the card is edge-on, in every browser. Focus still moves to the info side's close button and back to Show details.
- Updated dependencies [2b34fb9]
  - @chai-ui/core@0.14.1
  - @chai-ui/tokens@0.14.1

## 0.14.0

### Minor Changes

- 46d5dfe: Analytics: an `onEvent` prop on `Composer` and `ResultCard` (`@event` in Vue) reports what the person does and sees, one `ChaiEvent` each, for any analytics tool: `onEvent={(e) => posthog.capture(e.name, e.properties)}`.
  
  - **Composer:** `chai_composer_submitted`, `_stopped`, `_use_case_picked`, `_use_case_removed`, `_media_attached`, `_model_picked`, `_auto_select_toggled`, `_option_picked`, `_enhance_clicked`, `_enhance_reverted` and `_voice_started`.
  - **ResultCard:** `chai_result_shown` (once per result, done or failed), `chai_result_action`, `chai_result_paged` and `chai_result_info_opened`.
  - **Front end only, and private by design:** no prompt text, file names, URLs or outputs, only lengths, counts and Chai's own ids. Model calls, latency and cost belong to your back end.
  - **New exports:** the `ChaiEvent` type and its builders, `composerEvents` and `resultCardEvents`.

### Patch Changes

- Updated dependencies [46d5dfe]
  - @chai-ui/core@0.14.0
  - @chai-ui/tokens@0.14.0

## 0.13.0

### Minor Changes

- 4ac5df0: Evaluations: an opt-in judge for quality checks. `useComposer({ judgeModel, judgeChecks })` has a model you name check each text or image result against your own criteria on the reasoning engine, adding one pass or fail tag per check to the result's `evaluations`, after any your backend added.
  
  - Off by default, with no default model. Video results aren't judged.
  - `judgeChecks` is a list of `{ id, label, criterion, kind? }`, where `kind` limits a check to text or image results. Without it, one "Matches prompt" check runs (`DEFAULT_EVALUATION_CHECKS`).
  - The judge's prompt is the exported `buildJudgePrompt`. `judgePrompt` replaces it.
  - A reply the judge model gives without readable verdicts, or a failed judge call, adds no tags and logs one console warning.

### Patch Changes

- Updated dependencies [4ac5df0]
  - @chai-ui/core@0.13.0
  - @chai-ui/tokens@0.13.0

## 0.12.0

### Minor Changes

- ff43799: Composer: attached images no longer change the model list or hide Aspect ratio, and the picked ratio always wins.
  
  - Create image always offers its five suggested models, and Create video its four, with or without images attached. Before, an attached image swapped in the edit or image-to-video list, and Video's Aspect ratio menu disappeared for most models.
  - New `ModelOption.withImages`: the Fal model to call instead when images are attached. Every suggested Create image and Create video model names its image-taking endpoint (an edit, or image-to-video), and the Fal engine calls it, sending the ratio wherever that endpoint takes one.
  - Flux 3 Klein replaces FLUX.1 schnell in the suggested Create image models: FLUX.1 schnell has no Fal endpoint that takes a prompt and an image together, and Flux 3 Klein (also fast, from Black Forest Labs) has both. Pass `fal-ai/flux/schnell` in your own `models` to keep it.
  - New `startImageFit` on `useComposer` / `createComposerStore`: how a video's start image meets the picked ratio, `"crop"` (the default, around the center) or `"pad"` (black bars). The image is fitted before it's sent, so the video comes out in the picked ratio even on image-to-video models that take the image's own shape.

### Patch Changes

- Updated dependencies [ff43799]
  - @chai-ui/core@0.12.0
  - @chai-ui/tokens@0.12.0

## 0.11.4

### Patch Changes

- ca123be: Composer: no auto-select with `multiSelectUseCases`. Each use case's Model menu is picked by hand: the "Auto-select model" switch no longer shows in those menus, and a builder's `autoSelectModel` is ignored in that mode (the submit payload's `autoSelectModel` is `false`). Before, every menu showed a switch, but they all controlled one shared setting.
- Updated dependencies [ca123be]
  - @chai-ui/core@0.11.4
  - @chai-ui/tokens@0.11.4

## 0.11.3

### Patch Changes

- d391437: Composer, multi-use-case select: a Model menu per use case, a model required in each, and only Image and Video combine.
  
  - Each picked use case gets its own Model menu ("Image model", "Video model") instead of one sectioned menu summarised as "2 models". Each picks one model unless `multiSelectModels` is also on.
  - Submit waits for a model in every use case, or auto-select. Before, picking only an image model let the video run on the engine's default model, which nobody chose.
  - Only Image and Video combine, since they're the only use cases that can share one prompt and one Enhance rewrite. **Music, Speech, World and Edit image now run alone**: if you combined Music with Image or Video, it now replaces them. New `nextUseCases(current, picked)` applies the rule to a `+` menu pick, and `combinesWithOthers(useCase)` says whether a use case can join others. A `useCases` list that breaks the rule runs only its last pick.
- Updated dependencies [d391437]
  - @chai-ui/core@0.11.3
  - @chai-ui/tokens@0.11.3

## 0.11.2

### Patch Changes

- 813ddcf: Composer: Create image keeps its Aspect ratio menu when an image is attached. The suggested edit models it switches to (Flux 3 Image, Nano Banana Pro, GPT Image 2) now list the aspect ratios Fal takes for them; the Edit image use case still keeps the image's shape and sends none. Veo 3.1 Fast's image-to-video lists its 16:9 and 9:16 crops; the other image-to-video models follow the image's shape, so Video with an attached image shows the menu only with Veo picked.
- Updated dependencies [813ddcf]
  - @chai-ui/core@0.11.2
  - @chai-ui/tokens@0.11.2

## 0.11.1

### Patch Changes

- e4de4cf: New `engineCallInputs(payload, selection)` in `@chai-ui/core`: the model, prompt and aspect ratio (and the voice, for speech) one engine call takes from a submit. The store builds its requests from it, so a builder can show the call the model receives and it matches what's sent. Music's genres are written into the prompt it returns.
- Updated dependencies [e4de4cf]
  - @chai-ui/core@0.11.1
  - @chai-ui/tokens@0.11.1

## 0.11.0

### Minor Changes

- 789ba97: Create speech and Create music: two opt-in audio use cases in the Composer's attach menu, in their own group under a divider. Add `"create-speech"` / `"create-music"` to `attachMenuActions` and set `CREATE_SPEECH_USE_CASE` / `CREATE_MUSIC_USE_CASE` on the pick. `ComposerUseCase` takes `audio: "speech" | "music"`, and `GenerationUseCase` gains `"text-to-speech"` and `"text-to-music"`. Once a model is picked, Create speech shows a Voice menu from that model's `ModelOption.voices` (`speechVoice` / `onSpeechVoiceChange`, `v-model:speech-voice` in Vue), and Create music a multi-select Genre menu from the picked models' `ModelOption.genres` (`genres` / `onGenresChange`). The engine gets `voice`; genres are written into the prompt (`promptWithGenres`). `createFalEngine` takes `models` so your own models' `falInput` is used, and `falInput.prompt` sends the words as `text` for models whose schema asks for it. The attach menu's items are 40px tall (MD3 density -2), and its `+` button has a hover state. Menu search fields are 44px tall, down from Material's 56px, with a "Search" placeholder. `SearchMenu` rows use the controls' 14px label type and grey (they were 16px near-black), 40px tall, with a 16px multi-select checkbox; the auto-select switch label matches. New `menuPlacement` on `Composer` (`"auto" | "above" | "below"`, `menu-placement` in Vue) sets which way every menu in the bar opens: `"above"` for a bar docked to the bottom of the screen, `"below"` for one docked to the top. The default `"auto"` measures when a menu opens and goes below if it fits, else above if that fits, else toward the side with more room. `SearchMenu` takes the same `placement`, and core exports `menuOpensAbove`. The `+` menu used to always open upward, so it was cut off when the page scrolled. With `multiSelectUseCases`, each menu (Aspect ratio, Frame rate, Voice, Genre) reads only its own use case's models, so Image and Music picked together keep both menus. The tokens bridge sets Material's typeface (`--md-ref-typeface-plain` / `-brand`) to Chai's Material family, so Material text fields keep its fallbacks and never render in serif.
  
  **Breaking:** the attach menu's "Edit image" action is now `"edit-image"` (was `"edit-media"`). Update `attachMenuActions` and any `onAttachMenuSelect` check. `COMPOSER_ATTACH_MENU_ITEMS` items carry a `group` instead of `divider`; `composerAttachMenuItems` still returns `divider`, now worked out from the groups.

### Patch Changes

- Updated dependencies [789ba97]
  - @chai-ui/core@0.11.0
  - @chai-ui/tokens@0.11.0

## 0.10.1

### Patch Changes

- 41aafd0: Package descriptions and READMEs use the name "Chai UI" throughout, and each README opens with the product name. Adds the `chai-ui` npm keyword. No code changes.
- 43267d9: Bug fix: React's `Composer` had no way to size the bar. It now takes `className` and `style` and applies them to its root element. Vue already passed both through to the root.
- Updated dependencies [41aafd0]
  - @chai-ui/core@0.10.1
  - @chai-ui/tokens@0.10.1

## 0.10.0

### Patch Changes

- Updated dependencies [7b7180b]
  - @chai-ui/core@0.10.0
  - @chai-ui/tokens@0.10.0

## 0.9.0

### Minor Changes

- 072f9b9: Composer: voice input. Add `voiceInput` and a mic appears left of submit: the person speaks, and the transcript is added to the prompt to check and edit, never sent on its own. While recording, a live waveform of the mic level stands in for the prompt and the mic becomes a stop button; while transcribing, a spinner (click to cancel). Submit is hidden until the transcript is in. Recordings stop and transcribe on their own at `maxSeconds` (default 60), and Escape discards one.
  
  - **Name a model:** `voiceInput={{ model: "fal-ai/wizper" }}` sends the clip through your existing `/api/chai/fal` route, so the key stays on the server. Any Fal speech-to-text model works (Wizper, ElevenLabs Scribe v2, Cohere Transcribe, Nemotron ASR, Fal Speech-to-Text). With `allowedModels` on the handler, list the model too.
  - **Or bring your own:** `voiceInput={{ transcribe }}`, a function that takes the clip and returns text, for any provider.
  
  There's no default model: no `voiceInput`, no mic. Clear inline messages cover a blocked microphone (in the browser or by the computer), no microphone, nothing heard, and a failed transcription. New in core: `createVoiceInput`, `createFalTranscriber`, `extractFalTranscript`, and the `Transcribe`, `VoiceClip` and `VoiceInputConfig` types.

### Patch Changes

- 072f9b9: Fix: Enhance now rewrites for the use case on screen. It used to guess from the last run, so on a fresh page, or right after switching use cases, a text request (no use case picked) was rewritten as an image prompt, adding things like "cinematic lighting, 8k". `onEnhance` now gets a third argument, `mode`: the active use case, derived the same way as a submit's (`"text-to-text"` with no use case picked, `"vision"` with media attached, `"image-edit"` while editing). `useComposer`'s `enhance` takes it, so `onEnhance={enhance}` rewrites correctly with no change on your side. A custom `onEnhance` can read `mode` to choose its own rewrite instruction.
- Updated dependencies [072f9b9]
- Updated dependencies [072f9b9]
  - @chai-ui/core@0.9.0
  - @chai-ui/tokens@0.9.0

## 0.8.0

### Minor Changes

- 7677e82: Composer: Create world, a use case for world models. Opt in by adding `"create-world"` to `attachMenuActions`; with the World chip on, the prompt becomes two fields, Environment (required) and Character (optional, `character` / `v-model:character`), each with its own Enhance button. `onEnhance` now gets the field (`"prompt"`, `"environment"` or `"character"`), and `useComposer`'s Enhance words its rewrite for that field. A frame rate menu (`frameRate` / `v-model:frame-rate`) offers the rates the selected models share (`ModelOption.frameRates`). Submits carry `character` and `frameRate`, which reach the engine's `generate()`; route worlds with `engineByKind.world`. No world models are suggested yet: none is hosted on Fal or OpenRouter. New types: `OutputKind`, `ComposerPromptField`.
  
  Tokens: `--chai-color-semantic-control-field`, the fill of the world fields.

### Patch Changes

- Updated dependencies [7677e82]
  - @chai-ui/core@0.8.0
  - @chai-ui/tokens@0.8.0

## 0.7.1

### Patch Changes

- c353951: Auto-select now belongs to the use case it was turned on for. When the end user owns the switch (`showAutoSelectToggle`), picking another use case turns auto-select off (`onAutoSelectModelChange(false)` in React, `update:autoSelectModel` in Vue), so the new use case's model is picked by hand instead of silently auto-selected. A builder's own `autoSelectModel`, with no switch shown, is left as set. Tokens: new `--chai-color-root-amber-30`, an amber dark enough for text on light surfaces.
- dbdd324: The Composer no longer picks a model for the person. With a Model menu shown, nothing is picked until they choose one: the trigger reads "Select model" and submit waits for a pick, or for auto-select to choose. This holds for every use case, edits included. With no Model menu (no `onModelChange`), a suggested list's first model still runs, since there's nothing to pick from.
- Updated dependencies [c353951]
- Updated dependencies [dbdd324]
  - @chai-ui/core@0.7.1
  - @chai-ui/tokens@0.7.1

## 0.7.0

### Minor Changes

- 1f0219b: New: `@chai-ui/vue`, the same components for Vue 3.5 or later (Nuxt included): `Composer`, `MediaAnalyzer`, `ResultCard`, `EditCard`, `ChaiProvider`, the `useComposer` and `useMediaAnalyzer` composables, and the `Toggle`, `SearchMenu` and `Pagination` building blocks. It uses `v-model` for every controlled value and events for the rest, and runs the same browser test suite as `@chai-ui/react`, including the WCAG 2.2 AA checks. `DESIGN.md` now covers both packages.

### Patch Changes

- 338dc24: The Composer's derived state (active use cases, model sections and picks, offered aspect ratios, submit rules, placeholder and submit payload) is now `composerView()` in `@chai-ui/core`, with `composerAttachMenuItems`, `composerAttachmentsFromFiles`, `regionColor` and the Enhance reveal timing alongside it. React's `Composer` uses them and behaves as before; picked files are now added in the order picked rather than the order they finish reading.
- f785993: EditCard's geometry (fitting, moving and resizing region boxes, zoom and pan, the instruction field's placement and the card's width) now lives in `@chai-ui/core`, with `regionColor` alongside the other region helpers. React's `EditCard` uses it and behaves as before.
- 0dc5c92: MediaAnalyzer's attachment rules and file reading (`nextMediaAnalyzerAttachments`, `isMediaAnalyzerAtCap`, `DEFAULT_MAX_ATTACHMENTS_BY_KIND`, `readMediaFiles`, `replacedNote`, `mediaAnalyzerModelSections`) now live in `@chai-ui/core`; `@chai-ui/react` still exports the first three. No change to how the React component behaves.
- ead952e: ResultCard's download, share and formatting helpers (`downloadMedia`, `shareMedia`, `downloadFilename`, `formatDuration`, `formatCost`, `formatTokens`, `formatAspectRatio`, `resultModelLabel`) now live in `@chai-ui/core`, so every framework binding shows results the same way. No change to how the React components behave.
- Updated dependencies [338dc24]
- Updated dependencies [f785993]
- Updated dependencies [0dc5c92]
- Updated dependencies [ead952e]
- Updated dependencies [1f0219b]
  - @chai-ui/core@0.7.0
  - @chai-ui/tokens@0.7.0

## 0.6.1

### Patch Changes

- eecad9a: The Composer's and Media Analyzer's behavior now lives in `@chai-ui/core` as framework-free stores (`createComposerStore`, `createMediaAnalyzerStore`), along with the reasoning helpers and the shared Composer types. `useComposer`, `useMediaAnalyzer` and `ChaiProvider` wrap them and work exactly as before. This is groundwork for the Vue package.
- Updated dependencies [eecad9a]
  - @chai-ui/core@0.6.1
  - @chai-ui/tokens@0.6.1

## 0.6.0

### Minor Changes

- a8a5273: `MediaAnalyzer` gets a stop button: new `onAbort` (wire it to `useMediaAnalyzer`'s `cancel`) turns submit into stop while analyzing, like `Composer`. When an attach replaces what's there (one kind per analysis, or video and audio's single slot), it now says so: "Replaced 2 images with clip.wav." `ResultCard` and `EditCard` confirm Share with a check and "Link copied" when there's no share sheet and the link was copied instead. `shareMedia` now reports `"shared"`, `"copied"` or `"none"`.
- a770467: Suggested model lists, so builders don't have to write any. New in core: `SUGGESTED_IMAGE_MODELS`, `SUGGESTED_TEXT_TO_VIDEO_MODELS`, `SUGGESTED_IMAGE_TO_VIDEO_MODELS`, `SUGGESTED_EDIT_MODELS` (Fal) and `SUGGESTED_ANALYSIS_MODELS` (OpenRouter, per media kind), plus `suggestedModels(useCase)`, each model checked against its provider's catalog with its aspect ratios. `Composer` uses them when no `models` is passed, with the first model picked until the person picks another; `MediaAnalyzer`'s `models` and `modelsByKind` are now optional, defaulting to the analysis lists. Passing your own list still replaces them. Following 0.5.0's "no control that does nothing" rule, the Model menu now shows only with `onModelChange` (or `onModelIdsChange` for multi-select) and the Aspect ratio menu only with `onAspectRatioChange`; without them the default pick still runs. New `ModelOption.falInput` says how a Fal model takes its image and aspect ratio, and the Fal engine now sends each suggested model exactly that, which fixes image-to-video on Kling (`start_image_url`) and the Nano Banana Pro and GPT Image 2 edits (`image_urls`). New `checkSuggestedModels()` checks the lists against Fal and OpenRouter as they are today, with no key and no model run, for builders to run while setting up their engine.

### Patch Changes

- Updated dependencies [a770467]
  - @chai-ui/core@0.6.0
  - @chai-ui/tokens@0.6.0

## 0.5.0

### Minor Changes

- 7232185: No more controls that silently do nothing, and no stale picks. `Composer` hides the thumbnail × and "Add media" without `onAttachmentsChange`, hides the `+` menu's use-case items without `onAttachMenuSelect` (and the `+` button when nothing in it would work), and hides a chip's × with nothing to clear it. New `attachMenuActions` shows only the `+` items you list. A picked model that isn't in the current `models` list shows as unpicked and is never submitted. In edit mode, attaching an image replaces the one being edited (the picker takes one image), and `useComposer` gives each new image's original version its own id, so `EditCard` starts it clean with no half-drawn region from the last image.
- a3e45ec: `EditCard` sizing for real photos. By default the card now fills a 630 × 630 box, keeping the image's shape (a landscape photo is 630 wide, a portrait one 630 tall), instead of a fixed 421px width. New `maxWidth` and `maxHeight` set the box. New `scale` starts from the image's own width instead (`0.3` = 30%, so a 5000px photo starts at 1500px), and `width` is now an optional fixed starting width; both are then fitted inside the box. A tall image narrows to fit instead of running past the screen. Each version is measured on its own.

### Patch Changes

- @chai-ui/core@0.5.0
  - @chai-ui/tokens@0.5.0

## 0.4.0

### Minor Changes

- 603e2a6: Aspect ratios now come from the models and reach them. `ModelOption` gains `aspectRatios` (e.g. `["1:1", "16:9", "9:16"]`), and `Composer`'s Aspect ratio menu offers only ratios the selected models share (with none picked, or auto-select on, ratios every listed model takes), so a person can't pick one the model will reject. A model without `aspectRatios` sets its own shape and shows no menu, and a ratio the models don't take is never submitted. The `aspectRatios` prop is now optional, for your own labels or a shorter list. Before this release the picked ratio never reached the model: `useComposer` now passes it to the engine (`aspectRatio` in `generate`'s arguments), and the Fal engine sends it as each model expects (`aspect_ratio`; `image_size` for FLUX and GPT Image). If you passed `aspectRatios` to `Composer`, add `aspectRatios` to your models, or the menu stays hidden.

### Patch Changes

- Updated dependencies [603e2a6]
  - @chai-ui/core@0.4.0
  - @chai-ui/tokens@0.4.0

## 0.3.1

### Patch Changes

- Updated dependencies [892c9e9]
- Updated dependencies [5b3d2a9]
  - @chai-ui/tokens@0.3.1
  - @chai-ui/core@0.3.1

## 0.3.0

### Minor Changes

- 39432e5: Paginated cards put the page dots in their own bottom row. On `ResultCard` with several results, the row also names the model that made the page showing, and under an image or video the media fades into a dark bar so the label and dots read on any picture. `EditCard`'s version dots move to the same row. `Pagination` is now one slider instead of a button per dot (click picks the nearest dot; arrow keys, Home and End move), so the dots sit 16px apart while still meeting WCAG 2.2's 24px target size. Tests that clicked a dot button by name should click or key the `slider` role instead. New tokens: `gray-80`, `on-media-fade` and the `media-fade` gradient. `ModelOption.label` is documented as a short name with no parentheses. On narrow phones, `SearchMenu`'s panel shifts and shrinks to stay on screen, and the attachment remove buttons in `Composer` and `MediaAnalyzer` always show on touch screens, which can't hover.

### Patch Changes

- Updated dependencies [39432e5]
  - @chai-ui/tokens@0.3.0
  - @chai-ui/core@0.3.0

## 0.2.1

### Patch Changes

- fd3250f: Fix the edit card's region instruction field, which lost its styles in 0.2.0 (it showed as plain text along the bottom of the card instead of floating by its region). A broken stylesheet comment hid the rule; the token lint now fails on unbalanced CSS comments.
- @chai-ui/core@0.2.1
  - @chai-ui/tokens@0.2.1

## 0.2.0

### Minor Changes

- f082cfb: Image editing with marked regions. New `EditCard` component: mark regions on an image, give each its own instruction, zoom and pan, and page through each edit as a new version. `Composer` gets an edit mode (`EDIT_IMAGE_USE_CASE`) with colored region chips, and an edit can be submitted with only regions. `useComposer` takes an `editImage` and returns `edit` for the card. `@chai-ui/core` adds `buildRegionEditPrompt` and `PRECISE_EDIT_MODELS` (Flux 3 Image on Fal); the Fal engine sends `image_urls` to models that take a list. `@chai-ui/tokens` adds six region colors.
  
  `ResultCard` is now full bleed: the media fills the card, with like/dislike/retry/more, details and the page dots floating over its bottom, and download/share/expand on a dark backing at the top. The edit card shares the same floating controls. Paging in both cards slides between pages (skipped for reduced motion).
  
  Also: while auto-select chooses a model, the result card now shows progress right away ("Choosing model…") instead of the previous result. `Pagination` takes an optional `itemLabel`.

### Patch Changes

- 235ca6e: `ResultCard`'s loading spinner has `role="img"`, so its "Queued"/"Running" label is announced and passes axe.
- Updated dependencies [f082cfb]
  - @chai-ui/core@0.2.0
  - @chai-ui/tokens@0.2.0
