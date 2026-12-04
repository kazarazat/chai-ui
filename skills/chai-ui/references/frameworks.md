# Frameworks

The components, props and behavior are the same in all three packages.
[components.md](components.md) uses React's names; this file says how Vue
and Svelte map them, and where each meta-framework wants the pieces.

## React (`@chai-ui/react`)

React 18.3 or 19. Import the styles once at the entry: `main.tsx` in Vite,
the root layout (`app/layout.tsx`) in Next.js.

**Next.js App Router:** Chai's components and hooks run in the browser,
and the package has no `"use client"` line. Put them in a file that starts
with `"use client"` and import that file from the server page. The page
still renders on the server. In an app built with shadcn/ui, the registry
adds that file for you (see [theming.md](theming.md#shadcnui)).

## Vue (`@chai-ui/vue`)

The same components, props and behavior as React (Vue 3.5 or later; Nuxt
uses this package too). Install `@chai-ui/vue` in place of
`@chai-ui/react`, and import `@chai-ui/vue/style.css`. Everything
in [components.md](components.md) applies, with these name changes:

- `value` / `onChange` is `v-model`.
- Each other `x` / `onXChange` pair is `v-model:x` (kebab-case in
  templates): `v-model:attachments`, `v-model:model-id`,
  `v-model:model-ids`, `v-model:use-cases`, `v-model:aspect-ratio`,
  `v-model:auto-select-model`, `v-model:regions`, `v-model:prompt-length`,
  `v-model:active-version`.
- Other callbacks are events: `onSubmit` is `@submit`, `onAction` is
  `@action`, `onEnhance` is `@enhance`, `onAbort` is `@abort`. As in React,
  some controls show only with a listener: the Enhance button with
  `@enhance`, stop with `@abort`, the Model menu with
  `@update:model-id`, and so on.
- `useComposer` and `useMediaAnalyzer` are composables returning refs
  (`run.value`, `edit.value`). Pass a getter for options that change:
  `useComposer(() => ({ engine, editImage: image.value }))`.
- `ChaiProvider` is a component taking the same props, wrapping the
  components that use it.
- `EditCard` takes `edit`'s fields one by one (`:versions`,
  `:active-version`, `:regions` with their `@update:` events) rather than
  a spread.
- `SidePanel`'s `open` / `onOpenChange` is `v-model:open`; `logo` and
  `footer` are the `#logo` and `#footer` slots (`footer` also takes text);
  a Composer chip's or menu item's `icon` is a component.

```vue
<script setup lang="ts">
import { computed, ref } from "vue";
import { Composer, ResultCard, useComposer, createFalEngine } from "@chai-ui/vue";

const value = ref("");
const { run, runs, submit } = useComposer({ engine: createFalEngine({ outputKind: "image" }) });
const results = computed(() => runs.value.flatMap((r) => r.results));
</script>

<template>
  <Composer v-model="value" :default-use-case="{ kind: 'image', label: 'Image' }" @submit="submit" />
  <ResultCard v-if="run" :results="results" :prompt="run.request.prompt" @action="() => {}" />
</template>
```

## Svelte (`@chai-ui/svelte`)

The same components and behavior as React, with React's prop names
unchanged (Svelte 5.20 or later; SvelteKit included, where the components
also render on the server). Install `@chai-ui/svelte` in place of
`@chai-ui/react`, and import `@chai-ui/svelte/style.css`. Everything
in [components.md](components.md) applies as written, except:

- `className` is `class`, and `style` is a string.
- `useComposer` and `useMediaAnalyzer` return an object whose fields stay
  current: read `composer.run`, `composer.edit`, never destructure them.
  Pass a function for options that change:
  `useComposer(() => ({ engine, editImage }))`. Call them while a
  component initializes, like Svelte's `getContext`.
- `ChaiProvider` takes the same props and renders its children snippet.
- `<EditCard {...composer.edit} />` works as in React, inside
  `{#if composer.edit}`.
- `SidePanel`'s `logo` and `footer`, and a Composer chip's or menu item's
  `icon`, are snippets (`footer` also takes text).
- In SvelteKit, the server route needs the keys passed in (see
  [SvelteKit](#sveltekit) below).

```svelte
<script lang="ts">
  import { Composer, ResultCard, useComposer, createFalEngine } from "@chai-ui/svelte";

  let value = $state("");
  const composer = useComposer({ engine: createFalEngine({ outputKind: "image" }) });
  const results = $derived(composer.runs.flatMap((r) => r.results));
</script>

<Composer {value} onChange={(next) => (value = next)} defaultUseCase={{ kind: "image", label: "Image" }} onSubmit={composer.submit} />
{#if composer.run}
  <ResultCard {results} prompt={composer.run.request.prompt} onAction={() => {}} />
{/if}
```

## SvelteKit

SvelteKit's dev server doesn't put `.env` in `process.env`, so pass the
keys to `createChaiHandler`. In SvelteKit 3, declare them, then add the
route:

```ts
// src/env.ts: the keys the route reads. Each is optional: set the ones you use.
import { defineEnvVars } from "@sveltejs/kit/env";

// A pass-through schema: each key may be unset (the route reports a missing key clearly).
const optional = (value: string | undefined) => value;
export const variables = defineEnvVars({
  FAL_KEY: { schema: optional },
  OPENROUTER_API_KEY: { schema: optional },
  AI_GATEWAY_API_KEY: { schema: optional },
});
```

```ts
// src/routes/api/chai/[...path]/+server.ts
import { AI_GATEWAY_API_KEY, FAL_KEY, OPENROUTER_API_KEY } from "$app/env/private";
import { createChaiHandler } from "@chai-ui/core/server";
import type { RequestHandler } from "./$types";

const chai = createChaiHandler({ falKey: FAL_KEY, openRouterKey: OPENROUTER_API_KEY, aiGatewayKey: AI_GATEWAY_API_KEY });
export const fallback: RequestHandler = ({ request }) => chai.handle(request);
```

On SvelteKit 2, skip `src/env.ts` and read the keys with
`import { env } from "$env/dynamic/private"` (`env.FAL_KEY`, and so on).
The components render on the server, so browser-only code of the app's
own belongs in effects or event handlers.

## Nuxt

Nuxt uses `@chai-ui/vue`. Import the styles in a plugin or in `app.vue`,
and add the server route:

```ts
// server/api/chai/[...path].ts
import { createChaiHandler } from "@chai-ui/core/server";

const chai = createChaiHandler();
export default defineEventHandler((event) => chai.handle(toWebRequest(event)));
```
