---
name: chai-ui
description: Add Chai UI's AI components to a builder's React, Vue or Svelte app and wire them to real models. Use when the task is a prompt bar, image or video generation, showing model results, turning media into a prompt, editing an image by regions, an assistant side panel, or buttons and forms inside an agent's reply, or when the app already uses @chai-ui packages or shadcn/ui and needs AI generation.
---

# Chai UI

Chai UI is a design system for AI model interactions: controlled
components for the prompt and the result, plus the model knowledge behind
them (which models suit each use case, what each accepts, the prompts and
the engine call). You install it from npm and wire it into the builder's
app. Never copy its source into the app.

## Workflow

1. **Read the app.** Find the framework and the meta-framework in
   `package.json`: React 18.3 or 19 (Next.js, Vite, React Router), Vue 3.5
   or later (Nuxt), or Svelte 5.20 or later (SvelteKit). Note whether it
   uses shadcn/ui (a `components.json` file, `--primary` and `--radius`
   in its CSS) and whether it uses Tailwind or its own font.
2. **Install** with the app's package manager. Use the same version for
   every `@chai-ui` package; if you got this skill from a release tag
   (such as `@chai-ui/react@1.8.0`), install that version.
   - React: `@chai-ui/react @chai-ui/core @chai-ui/tokens`
   - Vue: `@chai-ui/vue @chai-ui/core @chai-ui/tokens`
   - Svelte: `@chai-ui/svelte @chai-ui/core @chai-ui/tokens`
3. **Import the styles once**, at the app's entry or root layout
   (`main.tsx` in Vite, `app/layout.tsx` in Next.js, `main.ts` in Vue,
   `src/routes/+layout.svelte` in SvelteKit). Tokens come first:
   ```ts
   import "@chai-ui/tokens/css";
   import "@chai-ui/react/style.css"; // or @chai-ui/vue, @chai-ui/svelte
   ```
   An app with its own font or with shadcn/ui needs different imports:
   see [references/theming.md](references/theming.md).
4. **Place the components** the task needs. See the table below and
   [references/components.md](references/components.md). Every component
   is controlled: the app owns the state.
5. **Wire a real engine** through a server route that holds the API key.
   See [references/engines.md](references/engines.md). Until the builder
   has a key, leave `engine` out: `useComposer` falls back to a mock engine
   that returns placeholder output, which is enough to check the UI.
6. **Verify.** Build the app and open the page. Type a prompt, pick a
   model in the Model menu, and click the arrow button (Enter doesn't
   submit). A result should appear in the ResultCard. Fix any console
   errors before you report back.

## Which component

| The builder wants | Use |
|---|---|
| A prompt bar for text, image, video, speech, music or code | `Composer` + `useComposer` |
| Show what a prompt made (one or several models) | `ResultCard` |
| Turn a dropped image, video or audio clip into a prompt | `MediaAnalyzer` + `useMediaAnalyzer` |
| Edit an image by drawing regions with instructions | `EditCard` with `Composer` in edit mode |
| An assistant panel beside a page | `SidePanel` |
| Buttons, choices or forms inside an agent's reply | `InteractiveResponse` |
| Real text replies, Enhance, auto-select, media analysis | `ChaiProvider` in the root layout (it wraps, it isn't drawn) |

## Smallest working page (React)

For Vue or Svelte, read [references/frameworks.md](references/frameworks.md)
first: the same page with their names.

```tsx
"use client"; // Next.js App Router only: Chai's components are client components
import { useState } from "react";
import { Composer, ResultCard, useComposer, type ComposerAttachment, type ComposerUseCase } from "@chai-ui/react";

const IMAGE: ComposerUseCase = { kind: "image", label: "Image" };

export function Generate() {
  const [value, setValue] = useState("");
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([]);
  const [useCase, setUseCase] = useState<ComposerUseCase | null>(IMAGE); // the chip; the + menu changes it
  const [modelId, setModelId] = useState<string | null>(null);
  // No engine yet: the mock engine. Then: useComposer({ engine: createFalEngine() }).
  const { run, runs, submit, cancel } = useComposer();
  const results = runs.flatMap((r) => r.results);
  const busy = results.some((r) => r.status === "queued" || r.status === "running");

  return (
    <>
      <Composer
        value={value}
        onChange={setValue}
        attachments={attachments}
        onAttachmentsChange={setAttachments}
        useCase={useCase}
        onClearUseCase={() => setUseCase(null)}
        onAttachMenuSelect={(action) => action === "create-image" && setUseCase(IMAGE)}
        defaultUseCase={IMAGE} // clearing the chip still makes an image, not a text request
        modelId={modelId}
        onModelChange={setModelId}
        onSubmit={submit}
        submitting={busy}
        onAbort={cancel}
      />
      {/* onAction: like, dislike, retry and your own actions are the app's to handle (see components.md). */}
      {run && <ResultCard results={results} prompt={run.request.prompt} onAction={() => {}} />}
    </>
  );
}
```

Submit stays off until the person picks a model, because Chai never picks
one for them. To let Chai choose instead, add `autoSelectModel`: the
reasoning model in `ChaiProvider` picks per prompt, and without a provider
the first suggested model runs (see "Auto-select" in
[references/components.md](references/components.md)).
The prompt stays in the bar after a submit; clear `value` in your own
`onSubmit` if the app wants that. Download, share and copy work on their
own.

## Rules

- **Keys stay on the server.** The built-in engines call `/api/chai/...`
  on the app's own server, where `createChaiHandler` adds the key. Never
  put a key in browser code or in a `VITE_` or `NEXT_PUBLIC_` variable,
  and never import `@chai-ui/core/server` in browser code.
- **Don't pick the end user's model.** Leave `models` out and the Model
  menu offers Chai's suggested models for the use case, with nothing
  picked. Don't preselect one unless the builder asks. Only auto-select
  (`autoSelectModel`) picks for the person.
- **Opt-in features need the builder's choice.** Voice input, the
  evaluation judge, Create speech, Create music and Create world have no
  default model. Ask the builder which model to use; never invent one.
- **Colors come from tokens.** Don't hard-code colors in Chai's
  components or override their CSS. Theme through the `--chai-*` tokens
  (see [references/theming.md](references/theming.md)).
- **Model labels are short names**, with no parentheses ("Flux 3 Image",
  not "Flux 3 Image (fast)"), when the builder brings their own `models`.
- **`.env` stays out of git.** Add it to `.gitignore` when you create it.
- **Keep focus rings on.** They're required for WCAG 2.2 AA.
- **Don't invent components.** If the builder asks for something Chai
  doesn't have, say so and build it in the app. See
  [references/components.md](references/components.md#not-in-chai).

## Before going live

Tell the builder to set `authorize` and `allowedModels` on the server
route. Without them, anyone who reaches the site can spend the key (see
[references/engines.md](references/engines.md#before-going-live)).

## More

- [references/components.md](references/components.md): every component's props and wiring
- [references/engines.md](references/engines.md): Fal.ai, OpenRouter, Vercel AI Gateway, custom engines and the server route for each framework
- [references/frameworks.md](references/frameworks.md): Vue and Svelte names, Next.js, Nuxt, SvelteKit
- [references/theming.md](references/theming.md): tokens, brand color, dark theme, own font, shadcn/ui
- [references/opt-in-features.md](references/opt-in-features.md): Create code, speech, music and world, voice input
- [references/analytics.md](references/analytics.md): the `onEvent` stream for product analytics
- Docs with live examples: https://chai-ui.com/docs
