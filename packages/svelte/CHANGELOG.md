# @chai-ui/svelte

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

- 1d1be17: Svelte fixes found by testing the components inside real Svelte parents:
  
  - The prompt and the world's Character field now show the parent's value when the parent keeps less than was typed (a length limit, say). Before, the field kept showing the extra text.
  - `SidePanel` takes `class` and `style`, like the other components, and puts them on the open panel.
  - `EditCard` hands its regions to `onChange` as plain objects, so they can be cloned, stored in IndexedDB or sent to a worker.
  - An image that finishes loading after its card is gone no longer triggers a Svelte warning.
  - Timers and an animation frame are cleared when a component is destroyed.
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
